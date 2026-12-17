// Coordinate Treasure Hunt: a timed-feeling (lives-based) game built almost
// entirely from existing pieces — the real "Plotting Points" curriculum
// generators (grade5/6 coordinatePlane.ts), via the registry, drawn with
// their own treasure-map-themed renderer (js/charts/treasureMapPlane.ts,
// independent of the shared js/charts/coordinatePlane.ts so this game's
// pirate styling can't regress the Quiz view/Worksheet Builder/Lessons).
// Prompts name a random landmark (js/app/treasureLandmarks.ts) instead of a
// plain "X marks the spot", and a skippable two-slide intro (dialogue drawn
// from js/core/treasureDialogueStore.ts) plays before setup.
import type { Problem } from '../core/problemGenerator.ts';
import type { ProblemResult } from '../core/types.ts';
import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { createRng, randomSeed } from '../core/rng.ts';
import { getById } from '../core/registry.ts';
import { getActiveProfileId } from '../core/profileStore.ts';
import { recordQuizAttempt } from '../core/progressStore.ts';
import { renderTreasureMap } from '../charts/treasureMapPlane.ts';
import { createLandmarkSequence } from '../app/treasureLandmarks.ts';
import { getDialogueLines } from '../core/treasureDialogueStore.ts';
import { playCorrectSound, playIncorrectSound, animateFeedback, isSoundEnabled } from '../app/feedbackFx.ts';
import { pickCelebrationForAccuracy, showCelebration } from '../app/celebrations.ts';

const GRID_SIZE = 320;
const ROUND_PAUSE_MS = 1200;
const INTRO_SLIDES = ['ship', 'map'];

interface ViewEls {
  activeSection: HTMLElement;
  backBtn: HTMLButtonElement;
  celebrationImage: HTMLImageElement;
  difficultySelect: HTMLSelectElement;
  finalAccuracyText: HTMLElement;
  finalScoreText: HTMLElement;
  gradeSelect: HTMLSelectElement;
  gridContainer: HTMLElement;
  introMusic: HTMLAudioElement;
  introNextBtn: HTMLButtonElement;
  introSection: HTMLElement;
  introSkipBtns: HTMLElement[];
  introSlides: HTMLElement[];
  introSpeechBubbles: HTMLElement[];
  introStartBtn: HTMLButtonElement;
  livesSelect: HTMLSelectElement;
  livesText: HTMLElement;
  prompt: HTMLElement;
  resultsSection: HTMLElement;
  retryBtn: HTMLButtonElement;
  roundText: HTMLElement;
  roundsSelect: HTMLSelectElement;
  scoreText: HTMLElement;
  setupSection: HTMLElement;
  startBtn: HTMLButtonElement;
}

const els = {} as ViewEls;
interface TreasureState {
  generatorId: string;
  grade: string | number;
  difficulty: string;
  totalRounds: number;
  lives: number;
  roundIndex: number;
  score: number;
  results: ProblemResult[];
  baseSeed: number;
  currentProblem: Problem & { seed: number };
  landmarkSequence: ReturnType<typeof createLandmarkSequence>;
  startedAt: string;
  currentLandmark: { icon: string; [field: string]: unknown };
}

// Reset to null between sessions; every reader runs only while a session is active.
let state: TreasureState = null as unknown as TreasureState;

function cacheElements() {
  els.introSection = document.getElementById('treasure-intro') as HTMLElement;
  els.introSlides = Array.from(document.querySelectorAll<HTMLElement>('.treasure-intro-slide'));
  els.introSpeechBubbles = Array.from(document.querySelectorAll<HTMLElement>('.treasure-speech-bubble'));
  els.introNextBtn = document.getElementById('treasure-intro-next-btn') as HTMLButtonElement;
  els.introStartBtn = document.getElementById('treasure-intro-start-btn') as HTMLButtonElement;
  els.introSkipBtns = Array.from(document.querySelectorAll<HTMLElement>('.treasure-intro-skip-btn'));
  els.introMusic = document.getElementById('treasure-intro-music') as HTMLAudioElement;

  els.setupSection = document.getElementById('treasure-setup') as HTMLElement;
  els.activeSection = document.getElementById('treasure-active') as HTMLElement;
  els.resultsSection = document.getElementById('treasure-results') as HTMLElement;
  els.gradeSelect = document.getElementById('treasure-grade-select') as HTMLSelectElement;
  els.difficultySelect = document.getElementById('treasure-difficulty-select') as HTMLSelectElement;
  els.roundsSelect = document.getElementById('treasure-rounds-select') as HTMLSelectElement;
  els.livesSelect = document.getElementById('treasure-lives-select') as HTMLSelectElement;
  els.startBtn = document.getElementById('treasure-start-btn') as HTMLButtonElement;
  els.roundText = document.getElementById('treasure-round-text') as HTMLElement;
  els.prompt = document.getElementById('treasure-prompt') as HTMLElement;
  els.scoreText = document.getElementById('treasure-score') as HTMLElement;
  els.livesText = document.getElementById('treasure-lives') as HTMLElement;
  els.gridContainer = document.getElementById('treasure-grid-container') as HTMLElement;
  els.celebrationImage = document.getElementById('treasure-celebration-image') as HTMLImageElement;
  els.finalScoreText = document.getElementById('treasure-final-score') as HTMLElement;
  els.finalAccuracyText = document.getElementById('treasure-final-accuracy') as HTMLElement;
  els.retryBtn = document.getElementById('treasure-retry-btn') as HTMLButtonElement;
  els.backBtn = document.getElementById('treasure-back-btn') as HTMLButtonElement;
}

// --- Skippable intro ----------------------------------------------------

function randomFrom(pool: string[]) {
  return pool[Math.floor(Math.random() * pool.length)];
}

function tryPlayIntroMusic() {
  if (!els.introMusic || !isSoundEnabled()) return;
  // Autoplay is commonly blocked before any user gesture — this call is also
  // made again from the Next/Skip click handlers, which are real gestures,
  // so it reliably starts there even when this first attempt is silently
  // rejected by the browser.
  els.introMusic.play().catch(() => {});
}

function stopIntroMusic() {
  if (!els.introMusic) return;
  els.introMusic.pause();
  els.introMusic.currentTime = 0;
}

function showIntroSlide(index: number) {
  const category = INTRO_SLIDES[index];
  const lines = getDialogueLines();
  els.introSlides.forEach((slide: HTMLElement, i: number) => {
    slide.hidden = i !== index;
  });
  if (els.introSpeechBubbles[index]) els.introSpeechBubbles[index].textContent = randomFrom(lines[category]);
}

// The intro now runs *after* setup (picking grade/difficulty/rounds/lives
// comes first), so finishing or skipping it drops the player straight into
// the game those choices already describe, rather than back to the setup
// form.
function finishIntro() {
  stopIntroMusic();
  els.introSection.hidden = true;
  startGame();
}

function startIntro() {
  els.introSection.hidden = false;
  els.setupSection.hidden = true;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = true;
  showIntroSlide(0);
  tryPlayIntroMusic();
}

function renderGrid({ marker = null, revealIcon = null, interactive = false }: { marker?: { x: number; y: number } | null; revealIcon?: { x: number; y: number; icon: string } | null; interactive?: boolean } = {}) {
  renderTreasureMap(els.gridContainer, {
    size: GRID_SIZE,
    range: state.currentProblem.visual!.range as number,
    quadrant1: state.currentProblem.visual!.quadrant1 as boolean,
    interactive,
    marker,
    revealIcon,
    onPlace: interactive ? handlePlace : null,
  });
}

function startRound() {
  const seed = state.baseSeed + state.roundIndex;
  const rng = createRng(seed);
  const problem = getById(state.generatorId)!.generate({ difficulty: state.difficulty, rng });
  // Drawn from a separate, whole-game sequence (not the per-round rng above)
  // so landmarks don't repeat until every one has shown up once.
  const landmark = state.landmarkSequence.next();
  state.currentProblem = { ...problem, seed };
  state.currentLandmark = landmark;

  els.roundText.textContent = `Treasure ${state.roundIndex + 1} of ${state.totalRounds}`;
  els.prompt.textContent = `🏴‍☠️ Find the ${landmark.name} at ${problem.answerDisplay}!`;
  els.scoreText.textContent = `Found: ${state.score}`;
  els.livesText.textContent = '❤️'.repeat(state.lives);

  renderGrid({ interactive: true });
}

function finishGame() {
  recordQuizAttempt(getActiveProfileId()!, {
    type: 'game',
    grade: state.grade,
    topics: ['coordinatePlane'],
    difficulty: state.difficulty,
    startedAt: state.startedAt,
    completedAt: new Date().toISOString(),
    problems: state.results,
  });

  els.activeSection.hidden = true;
  els.resultsSection.hidden = false;

  const total = state.results.length;
  const correct = state.results.filter((r: ProblemResult) => r.correct).length;
  const accuracy = total === 0 ? 0 : Math.round((correct / total) * 100);
  els.finalScoreText.textContent = `Treasures found: ${state.score} of ${state.totalRounds}`;
  els.finalAccuracyText.textContent = `${correct} of ${total} guess${total === 1 ? '' : 'es'} correct (${accuracy}%).`;
  showCelebration(els.celebrationImage, pickCelebrationForAccuracy(total === 0 ? 0 : correct / total));
}

function nextRoundOrFinish() {
  state.roundIndex += 1;
  if (state.roundIndex >= state.totalRounds) finishGame();
  else startRound();
}

function handlePlace(x: number, y: number) {
  const problem = state.currentProblem;
  const isCorrect = problem.checkAnswer(`(${x}, ${y})`);
  state.results.push({ generatorId: state.generatorId, difficulty: state.difficulty, seed: problem.seed, correct: isCorrect, userAnswer: `(${x}, ${y})`, timeMs: 0 });

  const foundIcon = { x: problem.meta.x as number, y: problem.meta.y as number, icon: state.currentLandmark.icon };

  if (isCorrect) {
    state.score += 1;
    playCorrectSound();
    renderGrid({ revealIcon: foundIcon, interactive: false });
    animateFeedback(els.gridContainer, true);
    els.scoreText.textContent = `Found: ${state.score}`;
    setTimeout(nextRoundOrFinish, ROUND_PAUSE_MS);
    return;
  }

  state.lives -= 1;
  playIncorrectSound();
  animateFeedback(els.gridContainer, false);
  els.livesText.textContent = '❤️'.repeat(Math.max(0, state.lives));

  if (state.lives <= 0) {
    renderGrid({ revealIcon: foundIcon, interactive: false });
    setTimeout(finishGame, ROUND_PAUSE_MS);
  } else {
    // Show their wrong guess as an X and let them try again at the same treasure.
    renderGrid({ marker: { x, y }, interactive: true });
  }
}

function startGame() {
  const grade = els.gradeSelect.value;
  const baseSeed = randomSeed();
  state = {
    generatorId: `grade${grade}.coordinatePlane.plotPoint`,
    grade,
    difficulty: els.difficultySelect.value,
    totalRounds: Number(els.roundsSelect.value),
    lives: Number(els.livesSelect.value),
    roundIndex: 0,
    score: 0,
    results: [],
    baseSeed,
    currentProblem: null!,
    // A separate rng stream from the per-round problem seeds above (same
    // "+1_000_000 offset" convention used for Math Blaster's/Maze's own
    // layout-jitter streams), so landmarks don't repeat until every one has
    // shown up once (see createLandmarkSequence).
    landmarkSequence: createLandmarkSequence(createRng(baseSeed + 1_000_000)),
    currentLandmark: null!,
    startedAt: new Date().toISOString(),
  };

  els.setupSection.hidden = true;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = false;
  startRound();
}

function backToSetup() {
  state = null as unknown as TreasureState;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = true;
  els.setupSection.hidden = false;
}

export function init() {
  cacheElements();
  renderNav('games.html');

  els.introNextBtn.addEventListener('click', () => {
    tryPlayIntroMusic();
    showIntroSlide(1);
  });
  els.introStartBtn.addEventListener('click', () => {
    tryPlayIntroMusic();
    finishIntro();
  });
  for (const btn of els.introSkipBtns) {
    btn.addEventListener('click', finishIntro);
  }

  // Setup is the first screen; "Start Hunting" plays the intro with those
  // choices already locked in, instead of starting the game immediately.
  els.startBtn.addEventListener('click', startIntro);
  els.retryBtn.addEventListener('click', startGame);
  els.backBtn.addEventListener('click', backToSetup);
}
