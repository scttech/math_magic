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
import { requireActiveProfileId } from '../core/profileStore.ts';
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

let state: TreasureState | null = null;

/** The active session. Only called while one is running. */
function st(): TreasureState {
  if (!state) throw new Error('No active session');
  return state;
}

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
    range: st().currentProblem.visual!.range as number,
    quadrant1: st().currentProblem.visual!.quadrant1 as boolean,
    interactive,
    marker,
    revealIcon,
    onPlace: interactive ? handlePlace : null,
  });
}

function startRound() {
  const seed = st().baseSeed + st().roundIndex;
  const rng = createRng(seed);
  const problem = getById(st().generatorId)!.generate({ difficulty: st().difficulty, rng });
  // Drawn from a separate, whole-game sequence (not the per-round rng above)
  // so landmarks don't repeat until every one has shown up once.
  const landmark = st().landmarkSequence.next();
  st().currentProblem = { ...problem, seed };
  st().currentLandmark = landmark;

  els.roundText.textContent = `Treasure ${st().roundIndex + 1} of ${st().totalRounds}`;
  els.prompt.textContent = `🏴‍☠️ Find the ${landmark.name} at ${problem.answerDisplay}!`;
  els.scoreText.textContent = `Found: ${st().score}`;
  els.livesText.textContent = '❤️'.repeat(st().lives);

  renderGrid({ interactive: true });
}

function finishGame() {
  recordQuizAttempt(requireActiveProfileId(), {
    type: 'game',
    grade: st().grade,
    topics: ['coordinatePlane'],
    difficulty: st().difficulty,
    startedAt: st().startedAt,
    completedAt: new Date().toISOString(),
    problems: st().results,
  });

  els.activeSection.hidden = true;
  els.resultsSection.hidden = false;

  const total = st().results.length;
  const correct = st().results.filter((r: ProblemResult) => r.correct).length;
  const accuracy = total === 0 ? 0 : Math.round((correct / total) * 100);
  els.finalScoreText.textContent = `Treasures found: ${st().score} of ${st().totalRounds}`;
  els.finalAccuracyText.textContent = `${correct} of ${total} guess${total === 1 ? '' : 'es'} correct (${accuracy}%).`;
  showCelebration(els.celebrationImage, pickCelebrationForAccuracy(total === 0 ? 0 : correct / total));
}

function nextRoundOrFinish() {
  st().roundIndex += 1;
  if (st().roundIndex >= st().totalRounds) finishGame();
  else startRound();
}

function handlePlace(x: number, y: number) {
  const problem = st().currentProblem;
  const isCorrect = problem.checkAnswer(`(${x}, ${y})`);
  st().results.push({ generatorId: st().generatorId, difficulty: st().difficulty, seed: problem.seed, correct: isCorrect, userAnswer: `(${x}, ${y})`, timeMs: 0 });

  const foundIcon = { x: problem.meta.x as number, y: problem.meta.y as number, icon: st().currentLandmark.icon };

  if (isCorrect) {
    st().score += 1;
    playCorrectSound();
    renderGrid({ revealIcon: foundIcon, interactive: false });
    animateFeedback(els.gridContainer, true);
    els.scoreText.textContent = `Found: ${st().score}`;
    setTimeout(nextRoundOrFinish, ROUND_PAUSE_MS);
    return;
  }

  st().lives -= 1;
  playIncorrectSound();
  animateFeedback(els.gridContainer, false);
  els.livesText.textContent = '❤️'.repeat(Math.max(0, st().lives));

  if (st().lives <= 0) {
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
  state = null;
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
