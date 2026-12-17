import type { ProblemResult, ChoiceProblem } from '../core/types.ts';
import type { Problem } from '../core/problemGenerator.ts';
import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { topicLabel } from '../app/topicLabels.ts';
import { populateGradeSelect, populateTopicCheckboxes, getSelectedTopics, syncSelectAllCheckbox, wireSelectAllToggle } from '../app/topicPicker.ts';
import { buildProblemSet } from '../core/problemSet.ts';
import { randomSeed } from '../core/rng.ts';
import { getActiveProfileId } from '../core/profileStore.ts';
import { recordQuizAttempt } from '../core/progressStore.ts';
import { hasHelp, buildHelpUrl } from '../core/helpRegistry.ts';
import { formatLabeledPoints } from '../core/problemGenerator.ts';
import { renderVisual } from '../charts/renderVisual.ts';
import { linkifyGlossaryTerms } from '../app/glossary.ts';
import { playCorrectSound, playIncorrectSound, animateFeedback } from '../app/feedbackFx.ts';
import { pickCelebrationForAccuracy, showCelebration } from '../app/celebrations.ts';

interface ViewEls {
  activeSection: HTMLElement;
  answerFieldRow: HTMLElement;
  answerInput: HTMLInputElement;
  backToSetupBtn: HTMLButtonElement;
  celebrationImage: HTMLImageElement;
  countSelect: HTMLSelectElement;
  difficultySelect: HTMLSelectElement;
  feedback: HTMLElement;
  gradeSelect: HTMLSelectElement;
  gridContainer: HTMLElement;
  helpLink: HTMLAnchorElement;
  multiPointStatus: HTMLElement;
  nextBtn: HTMLButtonElement;
  progressText: HTMLElement;
  promptText: HTMLElement;
  quizForm: HTMLFormElement;
  resultsSection: HTMLElement;
  retryBtn: HTMLButtonElement;
  scoreSummary: HTMLElement;
  selectAllTopics: HTMLInputElement;
  setupSection: HTMLElement;
  startBtn: HTMLButtonElement;
  submitBtn: HTMLButtonElement;
  topicBreakdown: HTMLElement;
  topicList: HTMLElement;
}

const els = {} as ViewEls;
type QuizProblem = Problem & { topic: string; seed: number };

interface QuizState {
  grade: string;
  topics: string[];
  difficulty: string;
  problems: QuizProblem[];
  currentIndex: number;
  results: ProblemResult[];
  startedAt: string;
  questionStartedAt: number;
  placedMarker: { x: number; y: number } | null;
  placedMarkers: Record<string, { x: number; y: number }>;
}

// Reset to null between sessions; every reader runs only while a session is active.
let state: QuizState = null as unknown as QuizState;

// Bigger than the renderer's own default (280px) since the quiz page has more
// room to spare than a printed worksheet column does.
const QUIZ_GRID_SIZE = 340;

function cacheElements() {
  els.setupSection = document.getElementById('quiz-setup') as HTMLElement;
  els.activeSection = document.getElementById('quiz-active') as HTMLElement;
  els.resultsSection = document.getElementById('quiz-results') as HTMLElement;
  els.gradeSelect = document.getElementById('grade-select') as HTMLSelectElement;
  els.selectAllTopics = document.getElementById('select-all-topics') as HTMLInputElement;
  els.topicList = document.getElementById('topic-checkboxes') as HTMLElement;
  els.difficultySelect = document.getElementById('difficulty-select') as HTMLSelectElement;
  els.countSelect = document.getElementById('count-select') as HTMLSelectElement;
  els.startBtn = document.getElementById('start-quiz-btn') as HTMLButtonElement;
  els.progressText = document.getElementById('progress-text') as HTMLElement;
  els.promptText = document.getElementById('prompt-text') as HTMLElement;
  els.multiPointStatus = document.getElementById('multi-point-status') as HTMLElement;
  els.helpLink = document.getElementById('help-link') as HTMLAnchorElement;
  els.gridContainer = document.getElementById('quiz-grid-container') as HTMLElement;
  els.answerFieldRow = document.getElementById('answer-field-row') as HTMLElement;
  els.answerInput = document.getElementById('answer-input') as HTMLInputElement;
  els.submitBtn = document.getElementById('submit-answer-btn') as HTMLButtonElement;
  els.nextBtn = document.getElementById('next-question-btn') as HTMLButtonElement;
  els.feedback = document.getElementById('feedback') as HTMLElement;
  els.scoreSummary = document.getElementById('score-summary') as HTMLElement;
  els.celebrationImage = document.getElementById('quiz-celebration-image') as HTMLImageElement;
  els.topicBreakdown = document.getElementById('topic-breakdown') as HTMLElement;
  els.retryBtn = document.getElementById('retry-btn') as HTMLButtonElement;
  els.backToSetupBtn = document.getElementById('back-to-setup-btn') as HTMLButtonElement;
  els.quizForm = document.getElementById('quiz-answer-form') as HTMLFormElement;
}

function populateTopics() {
  populateTopicCheckboxes(els.topicList, els.gradeSelect.value);
  syncSelectAllCheckbox(els.selectAllTopics, els.topicList);
  updateStartEnabled();
}

function updateStartEnabled() {
  els.startBtn.disabled = getSelectedTopics(els.topicList).length === 0;
}

/** Pre-selects a grade/topic from ?grade=&topic= (e.g. the "Practice This Topic" link at the end of a lesson). */
function applyUrlPreselection() {
  const params = new URLSearchParams(window.location.search);
  const grade = params.get('grade');
  const topic = params.get('topic');
  if (!grade && !topic) return;

  if (grade && Array.from(els.gradeSelect.options).some((opt: HTMLOptionElement) => opt.value === grade)) {
    els.gradeSelect.value = grade;
    populateTopics();
  }
  if (topic) {
    const boxes = Array.from(els.topicList.querySelectorAll<HTMLInputElement>('input[name="topic"]'));
    if (boxes.some((box: HTMLInputElement) => box.value === topic)) {
      for (const box of ((boxes) as any[]) as any[]) box.checked = box.value === topic;
      syncSelectAllCheckbox(els.selectAllTopics, els.topicList);
      updateStartEnabled();
    }
  }
}

function startQuiz() {
  const grade = els.gradeSelect.value;
  const topics = getSelectedTopics(els.topicList);
  const difficulty = els.difficultySelect.value;
  const count = Number(els.countSelect.value);

  state = {
    grade,
    topics,
    difficulty,
    problems: buildProblemSet({ grade, topics, difficulty, count, seed: randomSeed() }),
    currentIndex: 0,
    results: [],
    startedAt: new Date().toISOString(),
    questionStartedAt: 0,
    placedMarker: null,
    placedMarkers: {},
  };

  els.setupSection.hidden = true;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = false;
  renderQuestion();
}

function renderInteractiveGrid() {
  const problem = state.problems[state.currentIndex];
  const pointLabels = problem.visual!.pointLabels as string[] | undefined;

  if (pointLabels) {
    // Plot-and-label several points: placements are sequential (click
    // assigns whichever label hasn't been placed yet) so there's never any
    // ambiguity about which click was meant for which point.
    const placedPoints = pointLabels.filter((label: string) => state.placedMarkers[label]).map((label: string) => ({ ...state.placedMarkers[label], label }));
    const nextLabel = pointLabels.find((label: string) => !state.placedMarkers[label]);
    renderVisual(els.gridContainer, {
      size: QUIZ_GRID_SIZE,
      ...problem.visual!,
      interactive: Boolean(nextLabel),
      points: placedPoints,
      onPlace: nextLabel
        ? (x: number, y: number) => {
            state.placedMarkers[nextLabel] = { x, y };
            els.submitBtn.disabled = Object.keys(state.placedMarkers).length < pointLabels.length;
            renderInteractiveGrid();
          }
        : null,
    });
    els.multiPointStatus.hidden = false;
    els.multiPointStatus.textContent = nextLabel ? `Click the grid to place point ${nextLabel}.` : 'All points placed — ready to submit!';
    return;
  }

  renderVisual(els.gridContainer, {
    size: QUIZ_GRID_SIZE,
    ...problem.visual!,
    interactive: true,
    marker: state.placedMarker,
    onPlace: (x: number, y: number) => {
      state.placedMarker = { x, y };
      els.submitBtn.disabled = false;
      renderInteractiveGrid();
    },
  });
}

function renderQuestion() {
  const problem = state.problems[state.currentIndex];
  els.progressText.textContent = `Question ${state.currentIndex + 1} of ${state.problems.length}`;
  els.promptText.innerHTML = linkifyGlossaryTerms(problem.promptText);
  if (hasHelp(problem.meta.generatorId)) {
    els.helpLink.href = buildHelpUrl(problem)!;
    els.helpLink.hidden = false;
  } else {
    els.helpLink.hidden = true;
  }

  state.placedMarker = null;
  state.placedMarkers = {};
  els.multiPointStatus.hidden = true;
  if (problem.visual) {
    els.gridContainer.hidden = false;
    if (problem.visual.interactive) {
      els.answerFieldRow.hidden = true;
      els.submitBtn.disabled = true;
      renderInteractiveGrid();
    } else {
      els.answerFieldRow.hidden = false;
      els.submitBtn.disabled = false;
      renderVisual(els.gridContainer, { size: QUIZ_GRID_SIZE, ...problem.visual });
    }
  } else {
    els.gridContainer.hidden = true;
    els.answerFieldRow.hidden = false;
    els.submitBtn.disabled = false;
  }

  els.answerInput.value = '';
  els.answerInput.disabled = false;
  els.submitBtn.hidden = false;
  els.nextBtn.hidden = true;
  els.feedback.hidden = true;
  els.feedback.className = 'feedback';
  if (!problem.visual || !problem.visual.interactive) els.answerInput.focus();
  state.questionStartedAt = Date.now();
}

function submitAnswer() {
  const problem = state.problems[state.currentIndex];
  const pointLabels = problem.visual && problem.visual!.pointLabels as string[] | undefined;
  let userInput;
  if (pointLabels) {
    const allPlaced = pointLabels.every((label: string) => state.placedMarkers[label]);
    userInput = allPlaced ? formatLabeledPoints(pointLabels.map((label: string) => ({ label, ...state.placedMarkers[label] }))) : '';
  } else if (problem.visual && problem.visual.interactive) {
    userInput = state.placedMarker ? `(${state.placedMarker.x}, ${state.placedMarker.y})` : '';
  } else {
    userInput = els.answerInput.value.trim();
  }
  const isCorrect = userInput.length > 0 && problem.checkAnswer(userInput);
  const timeMs = Date.now() - state.questionStartedAt;

  state.results.push({
    topic: problem.topic,
    generatorId: problem.meta.generatorId,
    difficulty: problem.meta.difficulty,
    seed: problem.seed,
    correct: isCorrect,
    userAnswer: userInput,
    timeMs,
  });

  els.feedback.hidden = false;
  els.feedback.classList.add(isCorrect ? 'correct' : 'incorrect');
  els.feedback.textContent = isCorrect ? 'Correct! Great job.' : `Not quite. The correct answer was: ${problem.answerDisplay}`;

  if (isCorrect) playCorrectSound();
  else playIncorrectSound();
  animateFeedback(els.feedback, isCorrect);

  if (pointLabels) {
    // Freeze the grid: on a correct answer, their own labeled placements already match;
    // on a wrong one, reveal where every point actually belonged instead.
    const correctPoints = ((problem.visual!.answerVisual as any) && (problem.visual!.answerVisual as any).points) || [];
    renderVisual(els.gridContainer, {
      size: QUIZ_GRID_SIZE,
      ...problem.visual!,
      interactive: false,
      points: isCorrect ? pointLabels.map((label: string) => ({ ...state.placedMarkers[label], label })) : correctPoints,
    });
  } else if (problem.visual && problem.visual.interactive) {
    // Freeze the grid and, if wrong, show the correct point alongside the student's own marker.
    renderVisual(els.gridContainer, {
      size: QUIZ_GRID_SIZE,
      ...problem.visual!,
      interactive: false,
      marker: state.placedMarker,
      points: isCorrect ? [] : [{ x: problem.meta.x, y: problem.meta.y, label: 'Correct' }],
    });
  }

  els.answerInput.disabled = true;
  els.submitBtn.hidden = true;
  els.nextBtn.hidden = false;
  els.nextBtn.textContent = state.currentIndex + 1 < state.problems.length ? 'Next Question' : 'See Results';
  els.nextBtn.focus();
}

function nextQuestion() {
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
    grade: state.grade,
    topics: state.topics,
    difficulty: state.difficulty,
    startedAt: state.startedAt,
    completedAt: new Date().toISOString(),
    problems: state.results.map(({ generatorId, difficulty, seed, correct, userAnswer, timeMs }: any) => ({
      generatorId,
      difficulty,
      seed,
      correct,
      userAnswer,
      timeMs,
    })),
  });

  const total = state.results.length;
  const correct = state.results.filter((r: ProblemResult) => r.correct).length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  els.scoreSummary.textContent = `You got ${correct} out of ${total} correct (${percent}%).`;
  showCelebration(els.celebrationImage, pickCelebrationForAccuracy(total === 0 ? 0 : correct / total));

  const byTopic = new Map();
  for (const result of state.results) {
    const entry = byTopic.get(result.topic) || { correct: 0, total: 0 };
    entry.total += 1;
    if (result.correct) entry.correct += 1;
    byTopic.set(result.topic, entry);
  }

  const rows = Array.from(byTopic.entries())
    .map(([topic, { correct: c, total: t }]) => `<tr><td>${topicLabel(topic)}</td><td>${c} / ${t}</td></tr>`)
    .join('');
  els.topicBreakdown.innerHTML = `
    <table class="results-table">
      <thead><tr><th>Topic</th><th>Score</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function backToSetup() {
  state = null as unknown as QuizState;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = true;
  els.setupSection.hidden = false;
}

export function init() {
  cacheElements();
  renderNav('quiz.html');
  populateGradeSelect(els.gradeSelect);
  populateTopics();
  applyUrlPreselection();

  wireSelectAllToggle(els.selectAllTopics, els.topicList);
  els.gradeSelect.addEventListener('change', populateTopics);
  els.topicList.addEventListener('change', updateStartEnabled);
  els.startBtn.addEventListener('click', startQuiz);
  els.quizForm.addEventListener('submit', (event: Event) => {
    event.preventDefault();
    submitAnswer();
  });
  els.nextBtn.addEventListener('click', nextQuestion);
  els.retryBtn.addEventListener('click', startQuiz);
  els.backToSetupBtn.addEventListener('click', backToSetup);
}
