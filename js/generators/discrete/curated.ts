// A helper for questions that come from a hand-written list of cases, such as "Is this language regular?".
// Every case has a tier (the difficulty it appears at), the thing being asked about, the answer and a reason.
import { randomChoice } from '../../core/rng.ts';
import type { CheckAnswer, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, keywordCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

export interface CuratedCase {
  tier: 'easy' | 'medium' | 'hard';
  text: string;
  /** 'Yes' or 'No' for yes/no questions, or the display form of a keyword answer. */
  answer: string;
  why: string;
}

interface CuratedMeta extends Record<string, unknown> {
  idx: number;
}

/** Words accepted for each keyword answer, keyed by the answer's display form. */
export type Accepted = Record<string, readonly string[]>;

export function makeCuratedGenerator(options: {
  topic: string;
  id: string;
  label: string;
  description: string;
  cases: readonly CuratedCase[];
  prompt: (text: string) => string;
  strategy: string[];
  /** Omit for Yes/No questions. */
  accepted?: Accepted;
  /** What to say after the reason, given the answer. */
  conclusion?: (answer: string) => string;
}): ProblemGeneratorModule {
  const checkFor = (answer: string): CheckAnswer => {
    if (options.accepted) return keywordCheckAnswer(options.accepted[answer]);
    return booleanCheckAnswer(answer === 'Yes');
  };
  return makeGenerator<CuratedMeta>({
    topic: options.topic,
    id: options.id,
    label: options.label,
    description: options.description,
    makeMeta(level, rng) {
      const pool = options.cases.map((c, i) => ({ c, i })).filter(({ c }) => c.tier === level);
      return { idx: randomChoice(rng, pool.length ? pool : options.cases.map((c, i) => ({ c, i }))).i };
    },
    build({ idx }) {
      const item = options.cases[idx];
      return {
        prompt: options.prompt(item.text),
        answerDisplay: item.answer,
        check: checkFor(item.answer),
        strategy: options.strategy,
        steps: [item.why, options.conclusion ? options.conclusion(item.answer) : `So the answer is ${item.answer}.`],
      };
    },
  });
}
