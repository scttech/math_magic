// Pure deck-building logic for Memory Match, kept separate from
// memoryMatchView.ts (which is DOM-heavy) so it's directly unit-testable.
import { createRng } from '../core/rng.ts';
import type { Rng } from '../core/rng.ts';

/** What a deck problem has to carry: its prompt and its unique answer. Generators add more fields. */
export interface DeckProblem {
  promptText: string;
  answerDisplay: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [field: string]: any;
}

/** A Memory Match topic: a generator plus the arguments it is always called with. */
export interface DeckTopic {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  generate: (rng: Rng, ...args: any[]) => DeckProblem;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  args: any[];
}

const MAX_ATTEMPTS_PER_PAIR = 50;

/**
 * Generates `pairCount` problems from `topic.generate(rng, ...topic.args)`
 * whose prompts AND answers are all unique, so no two pairs can be confused
 * for each other (e.g. two different fraction problems that both simplify to
 * the same value). Returns fewer than `pairCount` problems if the topic's
 * value space is too small to find that many within the attempt budget.
 */
export function buildDeck(topic: DeckTopic, pairCount: number, baseSeed: number) {
  const problems: DeckProblem[] = [];
  const seenPrompts = new Set<string>();
  const seenAnswers = new Set<string>();
  const maxAttempts = pairCount * MAX_ATTEMPTS_PER_PAIR;
  for (let seedOffset = 0; problems.length < pairCount && seedOffset < maxAttempts; seedOffset++) {
    const problem = topic.generate(createRng(baseSeed + seedOffset), ...topic.args);
    if (seenPrompts.has(problem.promptText) || seenAnswers.has(problem.answerDisplay)) continue;
    seenPrompts.add(problem.promptText);
    seenAnswers.add(problem.answerDisplay);
    problems.push(problem);
  }
  return problems;
}
