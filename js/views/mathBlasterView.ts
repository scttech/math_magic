// Math Blaster: a canvas arcade game reusing the exact same generator
// contract the skill drills use. Each topic's own choices array (already
// shuffled, already exactly one correct answer) becomes the falling
// asteroids; if the Settings bubble-count is set above 4, blasterEngine.ts's
// buildBubbleChoices() tops it up with more distractors harvested from
// further calls to the same generator, rather than a second "plausible wrong
// answer" scheme living here. Each topic's renderPrompt draws into the
// prompt container however suits it — plain text for the numeric/fraction
// topics, or the existing SVG shape renderer for shapeIdentification ("Shape
// Catch": name the falling asteroid that matches the shape shown, reusing
// shapeIdentification's own choices array of names).
import type { Rng } from '../core/rng.ts';
import type { SkillProblem } from '../app/skillRunner.ts';
import type { ProblemResult } from '../core/types.ts';
import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { createRng, randomSeed } from '../core/rng.ts';
import { getActiveProfileId } from '../core/profileStore.ts';
import { recordQuizAttempt } from '../core/progressStore.ts';
import { playCorrectSound, playIncorrectSound, animateFeedback } from '../app/feedbackFx.ts';
import { pickCelebrationForAccuracy, showCelebration } from '../app/celebrations.ts';
import { createBlasterGame, buildBubbleChoices } from '../game/blasterEngine.ts';
import { getBubbleCount } from '../app/blasterSettings.ts';
import { makeDiscreteGameTopics } from '../game/discreteTopics.ts';
import { parseNumberSpec } from '../skills/numberSpec.ts';
import { renderShape } from '../skills/shapeRenderer.ts';
import { generateProblem as generateAddition, GENERATOR_ID as ADD_ID, MIN_VALUE as ADD_MIN, MAX_VALUE as ADD_MAX } from '../skills/additionFacts.ts';
import { generateProblem as generateSubtraction, GENERATOR_ID as SUB_ID, MIN_VALUE as SUB_MIN, MAX_VALUE as SUB_MAX } from '../skills/subtractionFacts.ts';
import { generateProblem as generateDivision, GENERATOR_ID as DIV_ID, MIN_DIVISOR, MAX_DIVISOR, MIN_QUOTIENT, MAX_QUOTIENT } from '../skills/divisionFacts.ts';
import { generateProblem as generateMultiplication, GENERATOR_ID as MULT_ID, parseFactorSpec } from '../skills/multiplicationTables.ts';
import { generateProblem as generateFractionSimplification, GENERATOR_ID as FRAC_ID, isReducible, MIN_DENOMINATOR as FRAC_MIN, MAX_DENOMINATOR as FRAC_MAX } from '../skills/fractionSimplification.ts';
import { generateProblem as generateMixedNumbers, GENERATOR_ID as MIXED_ID, MIN_DENOMINATOR as MIXED_MIN, MAX_DENOMINATOR as MIXED_MAX } from '../skills/mixedNumbers.ts';
import { generateProblem as generateShapeIdentification, GENERATOR_ID as SHAPE_ID } from '../skills/shapeIdentification.ts';

function textPrompt(suffix?: string) {
  return (container: HTMLElement, p: { promptText: string }) => {
    container.className = 'equation-display';
    container.textContent = suffix ? `${p.promptText} ${suffix}` : p.promptText;
  };
}

interface GameTopic {
  key: string;
  label: string;
  generatorId: string;
  args: (number[] | string[] | null)[];
  // Each generator takes its own number-spec lists, so the rest parameters stay loose.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  generate: (rng: Rng, ...args: any[]) => SkillProblem;
  renderPrompt: (container: HTMLElement, p: SkillProblem) => void;
}

const TOPICS: GameTopic[] = [
  {
    key: 'multiplicationTables',
    label: 'Multiplication Tables (1–12)',
    generatorId: MULT_ID,
    args: [parseFactorSpec('1-12'), parseFactorSpec('1-12')],
    generate: generateMultiplication,
    renderPrompt: textPrompt('= ?'),
  },
  {
    key: 'additionFacts',
    label: 'Addition Facts (0–12)',
    generatorId: ADD_ID,
    args: [parseNumberSpec('0-12', ADD_MIN, ADD_MAX), parseNumberSpec('0-12', ADD_MIN, ADD_MAX)],
    generate: generateAddition,
    renderPrompt: textPrompt('= ?'),
  },
  {
    key: 'subtractionFacts',
    label: 'Subtraction Facts (0–12)',
    generatorId: SUB_ID,
    args: [parseNumberSpec('0-12', SUB_MIN, SUB_MAX), parseNumberSpec('0-12', SUB_MIN, SUB_MAX)],
    generate: generateSubtraction,
    renderPrompt: textPrompt('= ?'),
  },
  {
    key: 'divisionFacts',
    label: 'Division Facts (1–12)',
    generatorId: DIV_ID,
    args: [parseNumberSpec('1-12', MIN_DIVISOR, MAX_DIVISOR), parseNumberSpec('1-12', MIN_QUOTIENT, MAX_QUOTIENT)],
    generate: generateDivision,
    renderPrompt: textPrompt('= ?'),
  },
  {
    key: 'fractionSimplification',
    label: 'Fraction Simplification (4–24)',
    generatorId: FRAC_ID,
    args: [parseNumberSpec('4-24', FRAC_MIN, FRAC_MAX)!.filter(isReducible)],
    generate: generateFractionSimplification,
    renderPrompt: textPrompt('= ?'),
  },
  {
    key: 'mixedNumbers',
    label: 'Mixed Numbers & Improper Fractions (2–12)',
    generatorId: MIXED_ID,
    args: [parseNumberSpec('2-12', MIXED_MIN, MIXED_MAX)],
    generate: generateMixedNumbers,
    renderPrompt: textPrompt(),
  },
  {
    key: 'shapeIdentification',
    label: 'Identify Shapes (Shape Catch)',
    generatorId: SHAPE_ID,
    args: [['2D', '3D']],
    generate: generateShapeIdentification,
    renderPrompt: (container: HTMLElement, p: SkillProblem) => {
      container.className = 'equation-display shape-display';
      renderShape(container, p.shapeId, 140);
    },
  },
];

TOPICS.push(...makeDiscreteGameTopics(textPrompt()));

interface ViewEls {
  activeSection: HTMLElement;
  backBtn: HTMLButtonElement;
  canvas: HTMLCanvasElement;
  canvasContainer: HTMLElement;
  celebrationImage: HTMLImageElement;
  finalAccuracyText: HTMLElement;
  finalScoreText: HTMLElement;
  launchBtn: HTMLButtonElement;
  livesSelect: HTMLSelectElement;
  livesText: HTMLElement;
  prompt: HTMLElement;
  resultsSection: HTMLElement;
  retryBtn: HTMLButtonElement;
  scoreText: HTMLElement;
  setupSection: HTMLElement;
  topicSelect: HTMLSelectElement;
}

const els = {} as ViewEls;
let game: ReturnType<typeof createBlasterGame> | null = null;

function cacheElements() {
  els.setupSection = document.getElementById('blaster-setup') as HTMLElement;
  els.activeSection = document.getElementById('blaster-active') as HTMLElement;
  els.resultsSection = document.getElementById('blaster-results') as HTMLElement;
  els.topicSelect = document.getElementById('blaster-topic-select') as HTMLSelectElement;
  els.livesSelect = document.getElementById('blaster-lives-select') as HTMLSelectElement;
  els.launchBtn = document.getElementById('blaster-launch-btn') as HTMLButtonElement;
  els.canvasContainer = document.getElementById('blaster-canvas-container') as HTMLElement;
  els.canvas = document.getElementById('blaster-canvas') as HTMLCanvasElement;
  els.prompt = document.getElementById('blaster-prompt') as HTMLElement;
  els.scoreText = document.getElementById('blaster-score') as HTMLElement;
  els.livesText = document.getElementById('blaster-lives') as HTMLElement;
  els.celebrationImage = document.getElementById('blaster-celebration-image') as HTMLImageElement;
  els.finalScoreText = document.getElementById('blaster-final-score') as HTMLElement;
  els.finalAccuracyText = document.getElementById('blaster-final-accuracy') as HTMLElement;
  els.retryBtn = document.getElementById('blaster-retry-btn') as HTMLButtonElement;
  els.backBtn = document.getElementById('blaster-back-btn') as HTMLButtonElement;
}

function populateTopicSelect() {
  els.topicSelect.innerHTML = TOPICS.map((t) => `<option value="${t.key}">${t.label}</option>`).join('');
}

function showResults(score: number, results: ProblemResult[]) {
  els.activeSection.hidden = true;
  els.resultsSection.hidden = false;

  const total = results.length;
  const correct = results.filter((r: ProblemResult) => r.correct).length;
  const accuracy = total === 0 ? 0 : Math.round((correct / total) * 100);
  els.finalScoreText.textContent = `Score: ${score}`;
  els.finalAccuracyText.textContent = `${correct} of ${total} shots on target (${accuracy}%).`;
  showCelebration(els.celebrationImage, pickCelebrationForAccuracy(total === 0 ? 0 : correct / total));
}

function launchGame() {
  if (game) game.stop();

  const topic = TOPICS.find((t) => t.key === els.topicSelect.value) || TOPICS[0];
  const lives = Number(els.livesSelect.value);
  const bubbleCount = getBubbleCount();
  const baseSeed = randomSeed();
  const layoutRng = createRng(baseSeed + 1_000_000); // separate stream from problem seeds, used only for visual jitter
  const startedAt = new Date().toISOString();
  const results: ProblemResult[] = [];
  let roundIndex = 0;

  function getNextProblem() {
    const seed = baseSeed + roundIndex;
    roundIndex += 1;
    const rng = createRng(seed);
    const problem = topic.generate(rng, ...topic.args);
    problem.seed = seed;
    // Extra bubbles beyond the generator's own 4 choices are harvested from
    // further calls to the same generator (same rng stream, so still fully
    // deterministic for a given seed) rather than inventing a second
    // "plausible wrong answer" scheme here.
    problem.choices = buildBubbleChoices(rng, problem, bubbleCount, () => topic.generate(rng, ...topic.args));
    topic.renderPrompt(els.prompt, problem);
    return problem;
  }

  els.scoreText.textContent = 'Score: 0';
  els.livesText.textContent = '❤️'.repeat(lives);

  game = createBlasterGame({
    canvas: els.canvas,
    rng: layoutRng,
    lives,
    getNextProblem,
    onScoreChange: (score) => {
      els.scoreText.textContent = `Score: ${score}`;
    },
    onLivesChange: (remaining) => {
      els.livesText.textContent = '❤️'.repeat(Math.max(0, remaining));
    },
    onHit: ({ problem, isCorrect, label }) => {
      results.push({
        generatorId: problem.generatorId || topic.generatorId,
        difficulty: null,
        seed: problem.seed,
        correct: isCorrect,
        userAnswer: label,
        timeMs: 0,
        promptText: problem.promptText,
        answerDisplay: problem.answerDisplay,
        choices: problem.choices,
        shapeId: problem.shapeId,
      });
      if (isCorrect) playCorrectSound();
      else playIncorrectSound();
      animateFeedback(els.canvasContainer, isCorrect);
    },
    onGameOver: ({ score }) => {
      recordQuizAttempt(getActiveProfileId()!, {
        type: 'game',
        grade: null,
        topics: [topic.key],
        difficulty: topic.label,
        startedAt,
        completedAt: new Date().toISOString(),
        problems: results,
      });
      showResults(score, results);
    },
  });

  els.setupSection.hidden = true;
  els.resultsSection.hidden = true;
  els.activeSection.hidden = false;
  game.start();
}

function backToSetup() {
  if (game) {
    game.stop();
    game = null;
  }
  els.resultsSection.hidden = true;
  els.activeSection.hidden = true;
  els.setupSection.hidden = false;
}

export function init() {
  cacheElements();
  renderNav('games.html');
  populateTopicSelect();

  els.launchBtn.addEventListener('click', launchGame);
  els.retryBtn.addEventListener('click', launchGame);
  els.backBtn.addEventListener('click', backToSetup);
}
