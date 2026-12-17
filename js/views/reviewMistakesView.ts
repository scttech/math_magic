// Review Mistakes: drills just the problems a student has gotten wrong
// before. A reviewable mistake comes in one of two shapes (js/core/
// mistakeReview.ts decides which): a registry generatorId + difficulty +
// seed, regenerated into the exact original problem (full fidelity —
// free-text/visual input, real checkAnswer(), a help link) the same way the
// Quiz view and Worksheet answer-key lookup already do; or a grade-agnostic
// skill/game's own stored promptText/answerDisplay/choices snapshot, shown as
// a multiple-choice question the same way the skill drills already do.
import type { Problem } from '../core/problemGenerator.ts';
import type { Mistake } from '../core/mistakeReview.ts';
import type { ProblemResult } from '../core/types.ts';
import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { createRng } from '../core/rng.ts';
import { getById } from '../core/registry.ts';
import { requireActiveProfileId } from '../core/profileStore.ts';
import { getProgress, recordQuizAttempt } from '../core/progressStore.ts';
import { collectMistakes, groupMistakesByTopic, markMistakeResolved } from '../core/mistakeReview.ts';
import { hasHelp, buildHelpUrl } from '../core/helpRegistry.ts';
import { renderVisual } from '../charts/renderVisual.ts';
import { linkifyGlossaryTerms } from '../app/glossary.ts';
import { renderShape } from '../skills/shapeRenderer.ts';
import { topicLabel } from '../app/topicLabels.ts';
import { playCorrectSound, playIncorrectSound, animateFeedback } from '../app/feedbackFx.ts';
import { pickCelebrationForAccuracy, showCelebration } from '../app/celebrations.ts';

const ANSWER_PAUSE_MS = 900;
const GRID_SIZE = 320;
const KEY_TO_INDEX: Record<string, number> = { 1: 0, 2: 1, 3: 2, 4: 3 };

interface ViewEls {
  activeSection: HTMLElement;
  againBtn: HTMLButtonElement;
  answerFieldRow: HTMLElement;
  answerForm: HTMLFormElement;
  answerInput: HTMLInputElement;
  celebrationImage: HTMLImageElement;
  choices: HTMLElement;
  countText: HTMLElement;
  emptyState: HTMLElement;
  feedback: HTMLElement;
  gridContainer: HTMLElement;
  helpLink: HTMLAnchorElement;
  nextBtn: HTMLButtonElement;
  progressText: HTMLElement;
  promptText: HTMLElement;
  resultsSection: HTMLElement;
  scoreSummary: HTMLElement;
  setupSection: HTMLElement;
  shapeDisplay: HTMLElement;
  startBtn: HTMLButtonElement;
  submitBtn: HTMLButtonElement;
  summary: HTMLElement;
  topicChips: HTMLElement;
}

const els = {} as ViewEls;
type RegistryProblem = Problem & { seed: number };
type ActiveProblem = { mode: 'registry'; problem: RegistryProblem } | { mode: 'snapshot'; problem: Mistake };

interface ReviewState {
  mistakes: Mistake[];
  currentIndex: number;
  results: ProblemResult[];
  startedAt: string;
  questionStartedAt: number;
  placedMarker: { x: number; y: number } | null;
  locked: boolean;
  current: ActiveProblem;
}

let state: ReviewState | null = null;

/** The active session. Only called while one is running. */
function st(): ReviewState {
  if (!state) throw new Error('No active session');
  return state;
}

function cacheElements() {
  els.setupSection = document.getElementById('review-setup') as HTMLElement;
  els.activeSection = document.getElementById('review-active') as HTMLElement;
  els.resultsSection = document.getElementById('review-results') as HTMLElement;
  els.emptyState = document.getElementById('review-empty') as HTMLElement;
  els.summary = document.getElementById('review-summary') as HTMLElement;
  els.countText = document.getElementById('review-count-text') as HTMLElement;
  els.topicChips = document.getElementById('review-topic-chips') as HTMLElement;
  els.startBtn = document.getElementById('review-start-btn') as HTMLButtonElement;

  els.progressText = document.getElementById('review-progress-text') as HTMLElement;
  els.helpLink = document.getElementById('review-help-link') as HTMLAnchorElement;
  els.promptText = document.getElementById('review-prompt-text') as HTMLElement;
  els.shapeDisplay = document.getElementById('review-shape-display') as HTMLElement;
  els.gridContainer = document.getElementById('review-grid-container') as HTMLElement;
  els.answerForm = document.getElementById('review-answer-form') as HTMLFormElement;
  els.answerFieldRow = document.getElementById('review-answer-field-row') as HTMLElement;
  els.answerInput = document.getElementById('review-answer-input') as HTMLInputElement;
  els.submitBtn = document.getElementById('review-submit-btn') as HTMLButtonElement;
  els.nextBtn = document.getElementById('review-next-btn') as HTMLButtonElement;
  els.choices = document.getElementById('review-choices') as HTMLElement;
  els.feedback = document.getElementById('review-feedback') as HTMLElement;

  els.celebrationImage = document.getElementById('review-celebration-image') as HTMLImageElement;
  els.scoreSummary = document.getElementById('review-score-summary') as HTMLElement;
  els.againBtn = document.getElementById('review-again-btn') as HTMLButtonElement;
}

function loadSetup() {
  const progress = getProgress(requireActiveProfileId());
  const mistakes = collectMistakes(progress);

  els.emptyState.hidden = mistakes.length > 0;
  els.summary.hidden = mistakes.length === 0;
  els.startBtn.hidden = mistakes.length === 0;

  if (mistakes.length > 0) {
    els.countText.textContent = `${mistakes.length} problem${mistakes.length === 1 ? '' : 's'} to review.`;
    els.topicChips.innerHTML = groupMistakesByTopic(mistakes)
      .map(({ topic, count }) => `<span class="badge-chip">${topicLabel(topic)}: ${count}</span>`)
      .join('');
  }

  return mistakes;
}

/** Regenerates a registry-based mistake into its exact original problem, or falls back to the stored display snapshot. */
function buildActiveProblem(mistake: Mistake): ActiveProblem {
  const mod = getById(mistake.generatorId);
  if (mod) {
    const problem = { ...mod.generate({ difficulty: mistake.difficulty!, rng: createRng(mistake.seed) }), seed: mistake.seed };
    return { mode: 'registry', problem };
  }
  return { mode: 'snapshot', problem: mistake };
}

function startReview() {
  const mistakes = loadSetup();
  els.setupSection.hidden = false;
  if (mistakes.length === 0) {
    els.activeSection.hidden = true;
    els.resultsSection.hidden = true;
    return;
  }

  state = {
    mistakes,
    currentIndex: 0,
    results: [],
    startedAt: new Date().toISOString(),
    questionStartedAt: 0,
    placedMarker: null,
    locked: false,
    current: null!,
  };

  els.setupSection.hidden = true;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = false;
  renderQuestion();
}

function renderRegistryGrid(interactive: boolean) {
  const { problem } = st().current as Extract<ActiveProblem, { mode: 'registry' }>;
  renderVisual(els.gridContainer, {
    size: GRID_SIZE,
    ...problem.visual!,
    interactive,
    marker: st().placedMarker,
    onPlace: interactive
      ? (x: number, y: number) => {
          st().placedMarker = { x, y };
          els.submitBtn.disabled = false;
          renderRegistryGrid(true);
        }
      : null,
  });
}

function renderRegistryQuestion(problem: RegistryProblem) {
  els.choices.hidden = true;
  els.shapeDisplay.hidden = true;
  els.answerForm.hidden = false;
  els.promptText.innerHTML = linkifyGlossaryTerms(problem.promptText);

  if (hasHelp(problem.meta.generatorId)) {
    els.helpLink.href = buildHelpUrl(problem)!;
    els.helpLink.hidden = false;
  } else {
    els.helpLink.hidden = true;
  }

  if (problem.visual) {
    els.gridContainer.hidden = false;
    if (problem.visual.interactive) {
      els.answerFieldRow.hidden = true;
      els.submitBtn.disabled = true;
      renderRegistryGrid(true);
    } else {
      els.answerFieldRow.hidden = false;
      els.submitBtn.disabled = false;
      renderRegistryGrid(false);
    }
  } else {
    els.gridContainer.hidden = true;
    els.answerFieldRow.hidden = false;
    els.submitBtn.disabled = false;
  }

  els.answerInput.value = '';
  els.answerInput.disabled = false;
  if (!problem.visual || !problem.visual.interactive) els.answerInput.focus();
}

function renderSnapshotQuestion(problem: Mistake) {
  els.answerForm.hidden = true;
  els.gridContainer.hidden = true;
  els.helpLink.hidden = true;

  if (problem.shapeId) {
    els.promptText.textContent = 'What shape is this?';
    els.shapeDisplay.hidden = false;
    renderShape(els.shapeDisplay, problem.shapeId, 180);
  } else {
    els.promptText.textContent = problem.promptText ?? '';
    els.shapeDisplay.hidden = true;
  }

  els.choices.hidden = false;
  els.choices.innerHTML = '';
  problem.choices!.forEach((choice: string, index: number) => {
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
}

function renderQuestion() {
  const mistake = st().mistakes[st().currentIndex];
  st().current = buildActiveProblem(mistake);
  st().placedMarker = null;
  st().locked = false;

  els.progressText.textContent = `Review ${st().currentIndex + 1} of ${st().mistakes.length}`;
  els.feedback.hidden = true;
  els.feedback.className = 'feedback';
  els.submitBtn.hidden = false;
  els.nextBtn.hidden = true;

  const { current } = st();
  if (current.mode === 'registry') renderRegistryQuestion(current.problem);
  else renderSnapshotQuestion(current.problem);

  st().questionStartedAt = Date.now();
}

function recordResult(isCorrect: boolean, userAnswer: unknown) {
  const mistake = st().mistakes[st().currentIndex];
  const timeMs = Date.now() - st().questionStartedAt;
  st().results.push({ generatorId: mistake.generatorId, difficulty: mistake.difficulty, seed: mistake.seed, correct: isCorrect, userAnswer, timeMs });
  if (isCorrect) {
    markMistakeResolved(requireActiveProfileId(), mistake.key);
    playCorrectSound();
  } else {
    playIncorrectSound();
  }
}

function submitRegistryAnswer(event: Event) {
  event.preventDefault();
  if (!state) return;
  const { current } = st();
  if (current.mode !== 'registry') return;
  const { problem } = current;
  const marker = st().placedMarker;
  const userInput =
    problem.visual && problem.visual.interactive
      ? marker
        ? `(${marker.x}, ${marker.y})`
        : ''
      : els.answerInput.value.trim();
  const isCorrect = userInput.length > 0 && problem.checkAnswer(userInput);

  recordResult(isCorrect, userInput);

  els.feedback.hidden = false;
  els.feedback.classList.add(isCorrect ? 'correct' : 'incorrect');
  els.feedback.textContent = isCorrect ? 'Correct! Great job.' : `Not quite. The correct answer was: ${problem.answerDisplay}`;
  animateFeedback(els.feedback, isCorrect);

  if (problem.visual && problem.visual.interactive) {
    renderVisual(els.gridContainer, {
      size: GRID_SIZE,
      ...problem.visual!,
      interactive: false,
      marker: st().placedMarker,
      points: isCorrect ? [] : [{ x: problem.meta.x, y: problem.meta.y, label: 'Correct' }],
    });
  }

  els.answerInput.disabled = true;
  els.submitBtn.hidden = true;
  els.nextBtn.hidden = false;
  els.nextBtn.textContent = st().currentIndex + 1 < st().mistakes.length ? 'Next Question' : 'See Results';
  els.nextBtn.focus();
}

function selectSnapshotAnswer(index: number) {
  if (!state || st().locked || st().current.mode !== 'snapshot') return;
  const { problem } = st().current;
  if (index < 0 || index >= problem.choices!.length) return;
  st().locked = true;

  const chosen = problem.choices![index];
  const isCorrect = chosen === problem.answerDisplay;
  recordResult(isCorrect, chosen);

  const buttons = Array.from(els.choices.querySelectorAll<HTMLButtonElement>('.choice-btn'));
  let chosenBtn = null;
  for (const btn of buttons) {
    btn.disabled = true;
    if (btn.dataset.index === String(index)) {
      chosenBtn = btn;
      btn.classList.add(isCorrect ? 'correct' : 'incorrect');
    } else if (!isCorrect && problem.choices![Number(btn.dataset.index)] === problem.answerDisplay) {
      btn.classList.add('reveal-correct');
    }
  }

  els.feedback.hidden = false;
  els.feedback.classList.add(isCorrect ? 'correct' : 'incorrect');
  els.feedback.textContent = isCorrect ? 'Correct!' : `Not quite. The correct answer was: ${problem.answerDisplay}`;
  animateFeedback(chosenBtn!, isCorrect);

  setTimeout(advance, ANSWER_PAUSE_MS);
}

function advance() {
  if (!state || !els.resultsSection.hidden) return;
  st().currentIndex += 1;
  if (st().currentIndex < st().mistakes.length) renderQuestion();
  else showResults();
}

function showResults() {
  els.activeSection.hidden = true;
  els.resultsSection.hidden = false;

  const topics: string[] = Array.from<string>(new Set<string>(st().mistakes.flatMap((m) => m.topics)));
  recordQuizAttempt(requireActiveProfileId(), {
    type: 'review',
    grade: null,
    topics,
    difficulty: null,
    startedAt: st().startedAt,
    completedAt: new Date().toISOString(),
    problems: st().results,
  });

  const total = st().results.length;
  const correct = st().results.filter((r: ProblemResult) => r.correct).length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  els.scoreSummary.textContent = `You got ${correct} out of ${total} correct (${percent}%).`;
  showCelebration(els.celebrationImage, pickCelebrationForAccuracy(total === 0 ? 0 : correct / total));
}

function handleChoiceClick(event: Event) {
  const btn = (event.target as HTMLElement).closest('.choice-btn');
  if (!btn) return;
  selectSnapshotAnswer(Number((btn as HTMLElement).dataset.index));
}

function handleKeydown(event: KeyboardEvent) {
  if (!state || els.activeSection.hidden || st().current.mode !== 'snapshot') return;
  const index = KEY_TO_INDEX[event.key];
  if (index === undefined) return;
  event.preventDefault();
  selectSnapshotAnswer(index);
}

export function init() {
  cacheElements();
  renderNav('dashboard.html');
  loadSetup();

  els.startBtn.addEventListener('click', startReview);
  els.againBtn.addEventListener('click', startReview);
  els.answerForm.addEventListener('submit', submitRegistryAnswer);
  els.nextBtn.addEventListener('click', advance);
  els.choices.addEventListener('click', handleChoiceClick);
  document.addEventListener('keydown', handleKeydown);
}
