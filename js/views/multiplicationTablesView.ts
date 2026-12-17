import type { ProblemResult, ChoiceProblem } from '../core/types.ts';
import type { SkillProblem } from '../app/skillRunner.ts';
import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { createRng, randomSeed } from '../core/rng.ts';
import { getActiveProfileId } from '../core/profileStore.ts';
import { recordQuizAttempt } from '../core/progressStore.ts';
import { pickCelebrationForAccuracy, showCelebration } from '../app/celebrations.ts';
import { parseFactorSpec, generateProblem, GENERATOR_ID } from '../skills/multiplicationTables.ts';

const ANSWER_PAUSE_MS = 800;

interface ViewEls {
  activeSection: HTMLElement;
  backBtn: HTMLButtonElement;
  celebrationImage: HTMLImageElement;
  choices: HTMLElement;
  countSelect: HTMLSelectElement;
  equation: HTMLElement;
  factorAInput: HTMLInputElement;
  factorBInput: HTMLInputElement;
  feedback: HTMLElement;
  progressText: HTMLElement;
  resultsSection: HTMLElement;
  retryBtn: HTMLButtonElement;
  scoreSummary: HTMLElement;
  setupError: HTMLElement;
  setupSection: HTMLElement;
  startBtn: HTMLButtonElement;
}

const els = {} as ViewEls;
interface TablesState {
  factorsLabel: string;
  problems: SkillProblem[];
  currentIndex: number;
  results: ProblemResult[];
  startedAt: string;
  questionStartedAt: number;
  locked: boolean;
}

// Reset to null between sessions; every reader runs only while a session is active.
let state: TablesState = null as unknown as TablesState;

function cacheElements() {
  els.setupSection = document.getElementById('skill-setup') as HTMLElement;
  els.activeSection = document.getElementById('skill-active') as HTMLElement;
  els.resultsSection = document.getElementById('skill-results') as HTMLElement;
  els.factorAInput = document.getElementById('factor-a-input') as HTMLInputElement;
  els.factorBInput = document.getElementById('factor-b-input') as HTMLInputElement;
  els.countSelect = document.getElementById('skill-count-select') as HTMLSelectElement;
  els.setupError = document.getElementById('skill-setup-error') as HTMLElement;
  els.startBtn = document.getElementById('skill-start-btn') as HTMLButtonElement;
  els.progressText = document.getElementById('skill-progress-text') as HTMLElement;
  els.equation = document.getElementById('skill-equation') as HTMLElement;
  els.choices = document.getElementById('skill-choices') as HTMLElement;
  els.feedback = document.getElementById('skill-feedback') as HTMLElement;
  els.scoreSummary = document.getElementById('skill-score-summary') as HTMLElement;
  els.celebrationImage = document.getElementById('skill-celebration-image') as HTMLImageElement;
  els.retryBtn = document.getElementById('skill-retry-btn') as HTMLButtonElement;
  els.backBtn = document.getElementById('skill-back-btn') as HTMLButtonElement;
}

function startPractice() {
  const factorsA = parseFactorSpec(els.factorAInput.value);
  const factorsB = parseFactorSpec(els.factorBInput.value);

  if (!factorsA || !factorsB) {
    els.setupError.textContent = 'Enter a valid factor or range for both boxes, e.g. "2" or "1-12" or "2,5-7" (0-20 only).';
    els.setupError.hidden = false;
    return;
  }
  els.setupError.hidden = true;

  const count = Number(els.countSelect.value);
  const baseSeed = randomSeed();
  const problems = [];
  for (let i = 0; i < count; i++) {
    const seed = baseSeed + i;
    const rng = createRng(seed);
    problems.push({ ...generateProblem(rng, factorsA, factorsB), seed });
  }

  state = {
    factorsLabel: `${els.factorAInput.value.trim()} × ${els.factorBInput.value.trim()}`,
    problems,
    currentIndex: 0,
    results: [],
    startedAt: new Date().toISOString(),
    questionStartedAt: 0,
    locked: false,
  };

  els.setupSection.hidden = true;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = false;
  renderQuestion();
}

function renderQuestion() {
  const problem = state.problems[state.currentIndex];
  els.progressText.textContent = `Question ${state.currentIndex + 1} of ${state.problems.length}`;
  els.equation.textContent = `${problem.promptText} = ?`;
  els.feedback.hidden = true;
  els.feedback.className = 'feedback';
  state.locked = false;

  els.choices.innerHTML = '';
  problem.choices.forEach((choice: string, index: number) => {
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

  state.questionStartedAt = Date.now();
}

function selectAnswer(index: number) {
  if (!state || state.locked || els.activeSection.hidden) return;
  const problem = state.problems[state.currentIndex];
  if (index < 0 || index >= problem.choices.length) return;

  state.locked = true;
  const chosen = problem.choices[index];
  const isCorrect = chosen === problem.answerDisplay;
  const timeMs = Date.now() - state.questionStartedAt;

  state.results.push({
    generatorId: GENERATOR_ID,
    difficulty: null,
    seed: problem.seed,
    correct: isCorrect,
    userAnswer: chosen,
    timeMs,
    promptText: problem.promptText,
    answerDisplay: problem.answerDisplay,
    choices: problem.choices,
  });

  const buttons = Array.from(els.choices.querySelectorAll<HTMLButtonElement>('.choice-btn'));
  for (const btn of buttons) {
    btn.disabled = true;
    if (btn.dataset.index === String(index)) {
      btn.classList.add(isCorrect ? 'correct' : 'incorrect');
    } else if (!isCorrect && problem.choices[Number(btn.dataset.index)] === problem.answerDisplay) {
      btn.classList.add('reveal-correct');
    }
  }

  els.feedback.hidden = false;
  els.feedback.classList.add(isCorrect ? 'correct' : 'incorrect');
  els.feedback.textContent = isCorrect ? 'Correct!' : `Not quite — ${problem.promptText} = ${problem.answerDisplay}`;

  setTimeout(advance, ANSWER_PAUSE_MS);
}

function advance() {
  state.currentIndex += 1;
  if (state.currentIndex < state.problems.length) {
    renderQuestion();
  } else {
    showResults();
  }
}

function showResults() {
  els.activeSection.hidden = true;
  els.resultsSection.hidden = false;

  recordQuizAttempt(getActiveProfileId()!, {
    type: 'skill',
    grade: null,
    topics: ['multiplicationTables'],
    difficulty: state.factorsLabel,
    startedAt: state.startedAt,
    completedAt: new Date().toISOString(),
    problems: state.results,
  });

  const total = state.results.length;
  const correct = state.results.filter((r: ProblemResult) => r.correct).length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  els.scoreSummary.textContent = `You got ${correct} out of ${total} correct (${percent}%).`;
  showCelebration(els.celebrationImage, pickCelebrationForAccuracy(total === 0 ? 0 : correct / total));
}

function backToSetup() {
  state = null as unknown as TablesState;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = true;
  els.setupSection.hidden = false;
}

function handleChoiceClick(event: Event) {
  const btn = (event.target as HTMLElement).closest('.choice-btn');
  if (!btn) return;
  selectAnswer(Number((btn as HTMLElement).dataset.index));
}

const KEY_TO_INDEX: Record<string, number> = { 1: 0, 2: 1, 3: 2, 4: 3 };

function handleKeydown(event: KeyboardEvent) {
  if (els.activeSection.hidden) return;
  const index = KEY_TO_INDEX[event.key];
  if (index === undefined) return;
  event.preventDefault();
  selectAnswer(index);
}

export function init() {
  cacheElements();
  renderNav('skills.html');

  els.startBtn.addEventListener('click', startPractice);
  els.choices.addEventListener('click', handleChoiceClick);
  document.addEventListener('keydown', handleKeydown);
  els.retryBtn.addEventListener('click', startPractice);
  els.backBtn.addEventListener('click', backToSetup);
}
