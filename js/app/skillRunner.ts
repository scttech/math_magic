// Shared wiring for the "setup -> multiple-choice questions -> results" flow
// every grade-agnostic skill drill uses. multiplicationTables and
// shapeIdentification each hand-rolled this flow; this factors it out for the
// fact-fluency drills (addition/subtraction/division) so adding one doesn't
// mean copying ~150 lines of event wiring again. Only setup validation,
// problem generation, and how a question is displayed differ between skills.
import type { ElementCache, ProblemResult } from '../core/types.ts';
import type { Rng } from '../core/rng.ts';
import { renderNav } from './nav.ts';
import { createRng, randomSeed } from '../core/rng.ts';
import { getActiveProfileId } from '../core/profileStore.ts';
import { recordQuizAttempt } from '../core/progressStore.ts';
import { playCorrectSound, playIncorrectSound, animateFeedback } from './feedbackFx.ts';
import { pickCelebrationForAccuracy, showCelebration } from './celebrations.ts';

const KEY_TO_INDEX: Record<string, number> = { 1: 0, 2: 1, 3: 2, 4: 3 };

const BLITZ_SECONDS = 60;
// A large pre-generated pool rather than true lazy generation — simpler, and
// 300 questions is far more than anyone answers in 60 seconds, so it never
// runs out before the clock does.
const BLITZ_PROBLEM_BUFFER = 300;

/**
 * @param {Object} config
 * @param {Object<string,string>} config.elementIds - DOM id for every element the flow touches, both the
 *   generic ones (setupSection, activeSection, resultsSection, countSelect, setupError, startBtn,
 *   progressText, promptContainer, choices, feedback, scoreSummary, retryBtn, backBtn) and any
 *   skill-specific setup inputs a skill's own validateSetup() needs to read. A few more are optional:
 *   blitzToggle/timerText enable Blitz Mode (a setup checkbox, shown/updated during a blitz run), and
 *   celebrationImage (an <img class="celebration-image">) shows a celebration picture on the results screen.
 * @param {string} config.navPage - page passed to renderNav().
 * @param {string} config.generatorId - recorded on each attempt for the dashboard.
 * @param {string[]} config.topics - recorded on each attempt for the dashboard.
 * @param {(els: Object) => ({error: string}|{label: string, args: any[]})} config.validateSetup
 * @param {(rng: Function, ...args: any[]) => Object} config.generateProblem - same contract as a skill module's generateProblem.
 * @param {(container: Element, problem: Object) => void} config.renderPrompt
 * @param {(problem: Object) => string} config.notCorrectText - feedback shown on a wrong answer.
 * @param {number} [config.answerPauseMs]
 */
/** A multiple-choice problem from a skill module's generateProblem(); skills attach their own fields (a, b, shapeId, ...). */
export interface SkillProblem {
  promptText: string;
  answerDisplay: string;
  choices: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [field: string]: any;
}

export interface SkillRunnerConfig<E = object> {
  elementIds: Record<string, string>;
  navPage: string;
  generatorId: string;
  topics: string[];
  validateSetup: (els: E) => { error?: string; label?: string; args?: unknown[] };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  generateProblem: (rng: Rng, ...args: any[]) => SkillProblem;
  renderPrompt: (container: HTMLElement, problem: SkillProblem) => void;
  notCorrectText: (problem: SkillProblem) => string;
  answerPauseMs?: number;
}

interface SkillRunState {
  label: string;
  problems: Array<SkillProblem & { seed: number }>;
  currentIndex: number;
  results: ProblemResult[];
  startedAt: string;
  questionStartedAt: number;
  locked: boolean;
  /** Seconds left in a Blitz run; unused (0) otherwise. */
  timeRemaining: number;
}

export function initSkillRunner<E>(config: SkillRunnerConfig<E>) {
  const { elementIds, navPage, generatorId, topics, validateSetup, generateProblem, renderPrompt, notCorrectText, answerPauseMs = 800 } = config;

  const els: ElementCache = {};
  let state: SkillRunState | null = null;
  /** The run in progress; only called from handlers that exist while a run is active. */
  const st = () => state as SkillRunState;
  let blitzIntervalId: ReturnType<typeof setInterval> | null = null;

  function cacheElements() {
    for (const [key, id] of Object.entries(elementIds)) {
      els[key] = document.getElementById(id);
    }
  }

  function clearBlitzTimer() {
    if (blitzIntervalId !== null) {
      clearInterval(blitzIntervalId);
      blitzIntervalId = null;
    }
  }

  function updateTimerText() {
    if (els.timerText) els.timerText.textContent = `⏱ ${st().timeRemaining}s left`;
  }

  function startBlitzTimer() {
    updateTimerText();
    blitzIntervalId = setInterval(() => {
      st().timeRemaining -= 1;
      updateTimerText();
      if (st().timeRemaining <= 0) showResults();
    }, 1000);
  }

  function startPractice() {
    const setup = validateSetup(els as E);
    if (setup.error) {
      els.setupError.textContent = setup.error;
      els.setupError.hidden = false;
      return;
    }
    els.setupError.hidden = true;

    const isBlitz = Boolean(els.blitzToggle && els.blitzToggle.checked);
    const count = isBlitz ? BLITZ_PROBLEM_BUFFER : Number(els.countSelect.value);
    const baseSeed = randomSeed();
    const problems = [];
    for (let i = 0; i < count; i++) {
      const seed = baseSeed + i;
      const rng = createRng(seed);
      problems.push({ ...generateProblem(rng, ...(setup.args as unknown[])), seed });
    }

    clearBlitzTimer();
    state = {
      label: setup.label as string,
      problems,
      currentIndex: 0,
      results: [],
      startedAt: new Date().toISOString(),
      questionStartedAt: 0,
      locked: false,
      timeRemaining: isBlitz ? BLITZ_SECONDS : 0,
    };

    if (els.timerText) els.timerText.hidden = !isBlitz;

    els.setupSection.hidden = true;
    els.resultsSection.hidden = true;
    els.activeSection.hidden = false;
    if (isBlitz) startBlitzTimer();
    renderQuestion();
  }

  function renderQuestion() {
    const problem = st().problems[st().currentIndex];
    els.progressText.textContent = `Question ${st().currentIndex + 1} of ${st().problems.length}`;
    renderPrompt(els.promptContainer, problem);
    els.feedback.hidden = true;
    els.feedback.className = 'feedback';
    st().locked = false;

    els.choices.innerHTML = '';
    problem.choices.forEach((choice, index: number) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.index = String(index);
      const key = document.createElement('span');
      key.className = 'choice-key';
      key.textContent = String(index + 1);
      const value = document.createElement('span');
      value.className = 'choice-value';
      value.textContent = choice;
      btn.append(key, value);
      els.choices.appendChild(btn);
    });

    st().questionStartedAt = Date.now();
  }

  function selectAnswer(index: number) {
    if (!state || st().locked || els.activeSection.hidden) return;
    const problem = st().problems[st().currentIndex];
    if (index < 0 || index >= problem.choices.length) return;

    st().locked = true;
    const chosen = problem.choices[index];
    const isCorrect = chosen === problem.answerDisplay;
    const timeMs = Date.now() - st().questionStartedAt;

    st().results.push({
      generatorId,
      difficulty: null,
      seed: problem.seed,
      correct: isCorrect,
      userAnswer: chosen,
      timeMs,
      promptText: problem.promptText,
      answerDisplay: problem.answerDisplay,
      choices: problem.choices,
    });

    const buttons = Array.from((els.choices as HTMLElement).querySelectorAll<HTMLButtonElement>('.choice-btn'));
    let chosenBtn: HTMLElement | null = null;
    for (const btn of buttons) {
      btn.disabled = true;
      if (btn.dataset.index === String(index)) {
        chosenBtn = btn;
        btn.classList.add(isCorrect ? 'correct' : 'incorrect');
      } else if (!isCorrect && problem.choices[Number(btn.dataset.index)] === problem.answerDisplay) {
        btn.classList.add('reveal-correct');
      }
    }

    els.feedback.hidden = false;
    els.feedback.classList.add(isCorrect ? 'correct' : 'incorrect');
    els.feedback.textContent = isCorrect ? 'Correct!' : notCorrectText(problem);

    if (isCorrect) playCorrectSound();
    else playIncorrectSound();
    animateFeedback(chosenBtn as HTMLElement, isCorrect);
    animateFeedback(els.feedback, isCorrect);

    setTimeout(advance, answerPauseMs);
  }

  function advance() {
    // In Blitz Mode, the timer can end the run (via showResults) while an
    // answer-pause setTimeout from the just-answered question is still
    // pending — when that stray call lands, results are already showing, so
    // just ignore it rather than resurrecting a new question behind the scenes.
    if (!state || !els.resultsSection.hidden) return;
    st().currentIndex += 1;
    if (st().currentIndex < st().problems.length) {
      renderQuestion();
    } else {
      showResults();
    }
  }

  function showResults() {
    clearBlitzTimer();
    els.activeSection.hidden = true;
    els.resultsSection.hidden = false;

    recordQuizAttempt(getActiveProfileId() as string, {
      type: 'skill',
      grade: null,
      topics,
      difficulty: st().label,
      startedAt: st().startedAt,
      completedAt: new Date().toISOString(),
      problems: st().results,
    });

    const total = st().results.length;
    const correct = st().results.filter((r) => r.correct).length;
    const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
    els.scoreSummary.textContent = `You got ${correct} out of ${total} correct (${percent}%).`;
    showCelebration(els.celebrationImage, pickCelebrationForAccuracy(total === 0 ? 0 : correct / total));
  }

  function backToSetup() {
    clearBlitzTimer();
    state = null;
    els.resultsSection.hidden = true;
    els.activeSection.hidden = true;
    els.setupSection.hidden = false;
  }

  function handleChoiceClick(event: Event) {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('.choice-btn');
    if (!btn) return;
    selectAnswer(Number(btn.dataset.index));
  }

  function handleKeydown(event: KeyboardEvent) {
    if (els.activeSection.hidden) return;
    const index = KEY_TO_INDEX[event.key];
    if (index === undefined) return;
    event.preventDefault();
    selectAnswer(index);
  }

  cacheElements();
  renderNav(navPage);

  els.startBtn.addEventListener('click', startPractice);
  els.choices.addEventListener('click', handleChoiceClick);
  document.addEventListener('keydown', handleKeydown);
  els.retryBtn.addEventListener('click', startPractice);
  els.backBtn.addEventListener('click', backToSetup);
  if (els.blitzToggle && els.countSelect) {
    els.blitzToggle.addEventListener('change', () => {
      els.countSelect.disabled = els.blitzToggle.checked;
    });
  }
}
