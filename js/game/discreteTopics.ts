// Adapts the Discrete Mathematics registry generators to the multiple-choice
// "topic" contract the arcade games (Duel, Maze, Math Blaster) already share:
//   generate(rng) -> { promptText, answerDisplay, choices[4], generatorId, seed? }
//
// Discrete generators take typed answers, so only problems with a short,
// single-line answer can become choices. A generator qualifies for a given
// roll when it yields such an answer AND enough distinct wrong answers can be
// found (true/false style generators with two outcomes are skipped).
// Everything draws from the supplied seeded rng, so a seed reproduces a round.
import type { Rng } from '../core/rng.ts';
import { randomChoice, randomInt, shuffle } from '../core/rng.ts';
import { getByTopic } from '../core/registry.ts';
import type { Problem, ProblemGeneratorModule } from '../core/problemGenerator.ts';
import '../generators/discrete/index.ts';

export interface DiscreteChoiceProblem {
  promptText: string;
  answerDisplay: string;
  choices: string[];
  generatorId: string;
  difficulty: string;
}

/** One entry of a game's topic menu; `renderPrompt` is whatever shape the host game draws prompts with. */
export interface DiscreteGameTopic<Render> {
  key: string;
  label: string;
  generatorId: string;
  args: never[];
  generate: (rng: Rng) => DiscreteChoiceProblem;
  renderPrompt: Render;
}

const MAX_ANSWER_LENGTH = 14;
const MAX_PROMPT_LENGTH = 220;
const CHOICE_COUNT = 4;
const MAX_ATTEMPTS = 60;

/** Registry topics that produce usable choices, with the label shown in the game menus. */
export const DISCRETE_GAME_TOPICS = [
  ['numberTheory', 'Number Theory'],
  ['counting', 'Counting'],
  ['probability', 'Probability'],
  ['recurrences', 'Recurrences'],
  ['sequences', 'Sequences & Sums'],
  ['matrices', 'Matrices'],
  ['algorithms', 'Algorithms & Growth'],
  ['booleanAlgebra', 'Boolean Algebra'],
  ['graphs', 'Graph Theory'],
  ['trees', 'Trees'],
  ['sets', 'Sets'],
  ['functions', 'Functions'],
  ['induction', 'Induction'],
];

function isUsable(problem: Problem) {
  const a = problem.answerDisplay;
  return (
    typeof a === 'string' &&
    a.length > 0 &&
    a.length <= MAX_ANSWER_LENGTH &&
    !/\n/.test(a) &&
    problem.promptText.length <= MAX_PROMPT_LENGTH &&
    !/\n/.test(problem.promptText)
  );
}

/** Integer near-misses make better wrong answers than unrelated answers from other seeds. */
function nearMisses(rng: Rng, answer: string) {
  if (!/^-?\d+$/.test(answer)) return [];
  const n = Number(answer);
  const offsets = shuffle(rng, [-2, -1, 1, 2, 10, -10]);
  return offsets.map((o) => String(n + o)).filter((s) => !(n >= 0 && s.startsWith('-')));
}

/**
 * Builds one four-choice problem from a discrete generator, or null when this
 * generator can't supply four distinct short answers.
 */
function tryBuild(rng: Rng, gen: ProblemGeneratorModule, difficulty: string): DiscreteChoiceProblem | null {
  const problem = gen.generate({ difficulty, rng });
  if (!isUsable(problem)) return null;
  const answer = problem.answerDisplay;
  const wrong = new Set<string>();
  // Alternate near-misses with answers harvested from sibling problems so the
  // distractors are both plausible and varied.
  const pool = nearMisses(rng, answer);
  for (const w of pool.slice(0, 2)) wrong.add(w);
  for (let i = 0; i < 12 && wrong.size < CHOICE_COUNT - 1; i++) {
    const other = gen.generate({ difficulty, rng });
    if (isUsable(other) && other.answerDisplay !== answer) wrong.add(other.answerDisplay);
  }
  for (const w of pool) {
    if (wrong.size >= CHOICE_COUNT - 1) break;
    wrong.add(w);
  }
  if (wrong.size < CHOICE_COUNT - 1) return null;
  const choices = shuffle(rng, [answer, ...Array.from(wrong).slice(0, CHOICE_COUNT - 1)]);
  return {
    promptText: problem.promptText,
    answerDisplay: answer,
    choices,
    generatorId: gen.id,
    difficulty,
  };
}

/** Generates one multiple-choice problem from the generators of `topics` (registry topic names). */
export function generateDiscreteChoiceProblem(rng: Rng, topics: string[]): DiscreteChoiceProblem {
  const gens = topics.flatMap((t) => getByTopic('discrete', t));
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const gen = randomChoice(rng, gens);
    const difficulty = gen.difficulties[randomInt(rng, 0, gen.difficulties.length - 1)];
    const built = tryBuild(rng, gen, difficulty);
    if (built) return built;
  }
  throw new Error(`No usable discrete problem for topics: ${topics.join(', ')}`);
}

function makeTopic(key: string, label: string, topics: string[]) {
  return {
    key,
    label,
    generatorId: `discrete.${key}`,
    args: [] as never[],
    generate: (rng: Rng) => generateDiscreteChoiceProblem(rng, topics),
    // Each game supplies its own renderPrompt wrapper: see withPromptRenderer.
  };
}

/** Topic entries for the game menus: one per discrete area, plus a mixed one. */
export function makeDiscreteGameTopics<Render>(renderPrompt: Render): Array<DiscreteGameTopic<Render>> {
  const topics = DISCRETE_GAME_TOPICS.map(([t, label]) =>
    makeTopic(`discrete.${t}`, `Discrete: ${label}`, [t]),
  );
  topics.push(
    makeTopic('discrete.mixed', 'Discrete: Mixed review', DISCRETE_GAME_TOPICS.map(([t]) => t)),
  );
  return topics.map((t) => ({ ...t, renderPrompt }));
}
