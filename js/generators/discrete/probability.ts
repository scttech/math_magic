// Discrete Mathematics, chapter 7: discrete probability (equally likely outcomes, conditional
// probability and Bayes' theorem, independence, expected value, variance, binomial probabilities).
// Answers are exact fractions; the checker also accepts decimals and, for probabilities, percentages.
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, rationalCheckAnswer } from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES } from './common.ts';
import { combinations } from './counting.ts';

const TOPIC = 'probability';

type Level = 'easy' | 'medium' | 'hard';

// --- Exact fractions ---------------------------------------------------------------------------------------

/** A fraction as [numerator, denominator]; keep denominators small so every product stays exact. */
export type Frac = [number, number];

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export function reduce([n, d]: Frac): Frac {
  const g = gcd(n, d) || 1;
  return d < 0 ? [-n / g, -d / g] : [n / g, d / g];
}

export const add = ([a, b]: Frac, [c, d]: Frac): Frac => reduce([a * d + c * b, b * d]);
export const sub = ([a, b]: Frac, [c, d]: Frac): Frac => reduce([a * d - c * b, b * d]);
export const mul = ([a, b]: Frac, [c, d]: Frac): Frac => reduce([a * c, b * d]);

/** "3/8", or "2" when the denominator is 1. */
export function showFrac(f: Frac): string {
  const [n, d] = reduce(f);
  return d === 1 ? String(n) : `${n}/${d}`;
}

/** The decimal value, to three places. */
const approx = (f: Frac): string => (f[0] / f[1]).toFixed(3).replace(/\.?0+$/, '');

interface Built {
  prompt: string;
  answer: Frac;
  strategy: string[];
  steps: string[];
  /** Probabilities may also be typed as percentages. */
  isProbability: boolean;
}

function rationalGenerator<Meta extends Record<string, unknown>>(options: {
  id: string;
  label: string;
  description: string;
  makeMeta: (level: Level, rng: Rng) => Meta;
  build: (meta: Meta) => Built;
}): ProblemGeneratorModule {
  const module: ProblemGeneratorModule = {
    id: `discrete.probability.${options.id}`,
    grade: COURSE,
    topic: TOPIC,
    label: options.label,
    description: options.description,
    difficulties: DIFFICULTIES,
    generate({ difficulty, rng }) {
      const meta = options.makeMeta(difficulty as Level, rng);
      const built = options.build(meta);
      const [n, d] = reduce(built.answer);
      return {
        promptText: built.prompt,
        answer: showFrac(built.answer),
        answerDisplay: showFrac(built.answer),
        checkAnswer: rationalCheckAnswer(n, d, { percent: built.isProbability }),
        meta: { generatorId: module.id, difficulty, ...meta },
      };
    },
    explain(raw): Explanation {
      const built = options.build(raw as unknown as Meta);
      const decimal = built.isProbability || built.answer[1] !== 1 ? [`As a decimal this is about ${approx(built.answer)}.`] : [];
      return { strategy: built.strategy, workedSteps: tidy([...built.steps, ...decimal]), finalAnswerDisplay: showFrac(built.answer) };
    },
  };
  return module;
}

/** Drops the redundant "= same" when a fraction was already in lowest terms, such as "5/11 = 5/11". */
const tidy = (steps: string[]): string[] => steps.map((step) => step.replace(/(\d+\/\d+) = \1(?!\d)/g, '$1'));

const ANSWER_HINT = 'Give your answer as a fraction such as 3/8 (a decimal is also fine).';

// --- Equally likely outcomes ------------------------------------------------------------------------------------

type BasicKind = 'diceSum' | 'coinHeads' | 'oneCard' | 'bothRed' | 'oneEach' | 'atLeastOneRed' | 'aces' | 'noHearts' | 'atLeastOneSix';

interface BasicMeta extends Record<string, unknown> {
  kind: BasicKind;
  a: number;
  b: number;
}

const CARD_EVENTS = [
  { text: 'a heart', count: 13 },
  { text: 'a face card (jack, queen or king)', count: 12 },
  { text: 'an ace or a king', count: 8 },
  { text: 'a red card that is not a face card', count: 20 },
];

const BASIC_STRATEGY = [
  'When all outcomes are equally likely, P(event) = (number of outcomes in the event) ÷ (number of outcomes in all).',
  'Use the counting rules to find both numbers: products for stages, C(n, r) for unordered selections.',
  'For "at least one", it is usually easier to count the complement: P(at least one) = 1 − P(none).',
];

const basicProbability = rationalGenerator<BasicMeta>({
  id: 'basicProbability',
  label: 'Equally Likely Outcomes',
  description: 'Find the probability of events with dice, coins, cards and drawn balls by counting favorable outcomes.',
  makeMeta(level, rng) {
    const kind = randomChoice<BasicKind>(rng, level === 'easy' ? ['diceSum', 'coinHeads', 'oneCard'] : level === 'medium' ? ['bothRed', 'oneEach', 'atLeastOneRed'] : ['aces', 'noHearts', 'atLeastOneSix']);
    switch (kind) {
      case 'diceSum':
        return { kind, a: randomInt(rng, 2, 12), b: 0 };
      case 'coinHeads': {
        const n = randomInt(rng, 3, 5);
        return { kind, a: n, b: randomInt(rng, 1, n - 1) };
      }
      case 'oneCard':
        return { kind, a: randomInt(rng, 0, CARD_EVENTS.length - 1), b: 0 };
      case 'bothRed':
      case 'oneEach':
      case 'atLeastOneRed':
        return { kind, a: randomInt(rng, 2, 6), b: randomInt(rng, 2, 6) };
      case 'aces':
        return { kind, a: randomInt(rng, 1, 2), b: 0 };
      case 'noHearts':
        return { kind, a: 0, b: 0 };
      case 'atLeastOneSix':
        return { kind, a: randomInt(rng, 3, 4), b: 0 };
    }
  },
  build({ kind, a, b }) {
    const base = { strategy: BASIC_STRATEGY, isProbability: true };
    switch (kind) {
      case 'diceSum': {
        const pairs = Array.from({ length: 6 }, (_, i) => [i + 1, a - i - 1]).filter(([, y]) => y >= 1 && y <= 6);
        return {
          ...base,
          prompt: `Two fair six-sided dice are rolled. What is the probability that the sum is ${a}? ${ANSWER_HINT}`,
          answer: [pairs.length, 36],
          steps: [`There are 6 · 6 = 36 equally likely outcomes.`, `Outcomes with sum ${a}: ${pairs.map(([x, y]) => `(${x}, ${y})`).join(', ')}, which is ${pairs.length}.`, `P = ${pairs.length}/36 = ${showFrac([pairs.length, 36])}.`],
        };
      }
      case 'coinHeads':
        return {
          ...base,
          prompt: `A fair coin is tossed ${a} times. What is the probability of getting exactly ${b} ${b === 1 ? 'head' : 'heads'}? ${ANSWER_HINT}`,
          answer: [combinations(a, b), 2 ** a],
          steps: [`There are 2^${a} = ${2 ** a} equally likely sequences.`, `Sequences with exactly ${b} heads: choose which tosses are heads, C(${a}, ${b}) = ${combinations(a, b)}.`, `P = ${combinations(a, b)}/${2 ** a} = ${showFrac([combinations(a, b), 2 ** a])}.`],
        };
      case 'oneCard': {
        const event = CARD_EVENTS[a];
        return {
          ...base,
          prompt: `One card is drawn from a standard 52-card deck. What is the probability that it is ${event.text}? ${ANSWER_HINT}`,
          answer: [event.count, 52],
          steps: [`There are 52 equally likely cards, and ${event.count} of them are ${event.text}.`, `P = ${event.count}/52 = ${showFrac([event.count, 52])}.`],
        };
      }
      case 'bothRed':
      case 'oneEach':
      case 'atLeastOneRed': {
        const total = a + b;
        const all = combinations(total, 2);
        const favorable = kind === 'bothRed' ? combinations(a, 2) : kind === 'oneEach' ? a * b : all - combinations(b, 2);
        const what = { bothRed: 'both are red', oneEach: 'one is red and one is blue', atLeastOneRed: 'at least one is red' }[kind];
        const why = {
          bothRed: `Both red: C(${a}, 2) = ${combinations(a, 2)}.`,
          oneEach: `One of each: ${a} red choices times ${b} blue choices = ${a * b}.`,
          atLeastOneRed: `No red means both blue: C(${b}, 2) = ${combinations(b, 2)}, so at least one red is ${all} − ${combinations(b, 2)} = ${favorable}.`,
        }[kind];
        return {
          ...base,
          prompt: `A bag holds ${a} red and ${b} blue balls. Two balls are drawn at once, without replacement. What is the probability that ${what}? ${ANSWER_HINT}`,
          answer: [favorable, all],
          steps: [`All pairs of balls: C(${total}, 2) = ${all}.`, why, `P = ${favorable}/${all} = ${showFrac([favorable, all])}.`],
        };
      }
      case 'aces': {
        const favorable = combinations(4, a) * combinations(48, 5 - a);
        return {
          ...base,
          prompt: `A 5-card hand is dealt from a standard deck. What is the probability that it contains exactly ${a} ${a === 1 ? 'ace' : 'aces'}? ${ANSWER_HINT}`,
          answer: [favorable, combinations(52, 5)],
          steps: [`All hands: C(52, 5) = ${combinations(52, 5)}.`, `Favorable: C(4, ${a}) · C(48, ${5 - a}) = ${combinations(4, a)} · ${combinations(48, 5 - a)} = ${favorable}.`, `P = ${favorable}/${combinations(52, 5)} = ${showFrac([favorable, combinations(52, 5)])}.`],
        };
      }
      case 'noHearts':
        return {
          ...base,
          prompt: `A 5-card hand is dealt from a standard deck. What is the probability that it contains no hearts? ${ANSWER_HINT}`,
          answer: [combinations(39, 5), combinations(52, 5)],
          steps: [`All hands: C(52, 5) = ${combinations(52, 5)}.`, `No hearts means all 5 cards come from the other 39: C(39, 5) = ${combinations(39, 5)}.`, `P = ${combinations(39, 5)}/${combinations(52, 5)} = ${showFrac([combinations(39, 5), combinations(52, 5)])}.`],
        };
      case 'atLeastOneSix':
        return {
          ...base,
          prompt: `A fair die is rolled ${a} times. What is the probability of getting at least one six? ${ANSWER_HINT}`,
          answer: [6 ** a - 5 ** a, 6 ** a],
          steps: [`Use the complement. P(no six on one roll) = 5/6, so P(no six in ${a} rolls) = 5^${a}/6^${a} = ${5 ** a}/${6 ** a}.`, `P(at least one six) = 1 − ${5 ** a}/${6 ** a} = ${6 ** a - 5 ** a}/${6 ** a}.`],
        };
    }
  },
});

// --- Conditional probability and Bayes' theorem ---------------------------------------------------------------------------

type ConditionalKind = 'table' | 'natural' | 'machines';

interface ConditionalMeta extends Record<string, unknown> {
  kind: ConditionalKind;
  a: number;
  b: number;
  c: number;
  d: number;
}

const CONDITIONAL_STRATEGY = [
  'Conditional probability: P(A | B) = P(A ∩ B) / P(B). Once you know B happened, only the outcomes in B count.',
  "Bayes' theorem: P(A | B) = P(B | A)·P(A) / P(B), where P(B) is found by adding up every way B can happen (the law of total probability).",
  'With counts, it is easiest to think about a concrete population: how many people are in each group?',
];

const conditionalProbability = rationalGenerator<ConditionalMeta>({
  id: 'conditionalProbability',
  label: "Conditional Probability and Bayes' Theorem",
  description: 'Find P(A | B) from counts, from test results (false positives), and from a mixture of sources.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const piano = randomInt(rng, 10, 36);
      return { kind: 'table', a: randomInt(rng, 40, 80), b: piano, c: randomInt(rng, 3, piano - 3), d: 0 };
    }
    if (level === 'medium') {
      const sick = randomChoice(rng, [10, 20, 30, 40, 50]);
      return { kind: 'natural', a: sick, b: sick - randomInt(rng, 1, Math.floor(sick / 4)), c: randomInt(rng, 20, 90), d: 0 };
    }
    const share = randomChoice(rng, [20, 30, 40, 60, 70, 80]);
    const first = randomInt(rng, 1, 9);
    let second = randomInt(rng, 1, 9);
    if (second === first) second = (second % 9) + 1;
    return { kind: 'machines', a: share, b: first, c: second, d: 0 };
  },
  build({ kind, a, b, c }) {
    const base = { strategy: CONDITIONAL_STRATEGY, isProbability: true };
    switch (kind) {
      case 'table':
        return {
          ...base,
          prompt: `In a group of ${a} students, ${b} play piano and ${c} of those piano players also play violin. A student is chosen at random from the piano players. What is the probability that they also play violin? ${ANSWER_HINT}`,
          answer: [c, b],
          steps: [`Given that the student plays piano, only the ${b} piano players matter. The total of ${a} is a distraction.`, `${c} of them also play violin, so P(violin | piano) = ${c}/${b} = ${showFrac([c, b])}.`],
        };
      case 'natural':
        return {
          ...base,
          prompt: `A condition affects ${a} of every 1000 people. A test is positive for ${b} of the ${a} who have it, and also positive for ${c} of the ${1000 - a} who do not. A person tests positive. What is the probability that they have the condition? ${ANSWER_HINT}`,
          answer: [b, b + c],
          steps: [`Out of 1000 people: ${b} positives have the condition (true positives) and ${c} positives do not (false positives).`, `Everyone who tests positive: ${b} + ${c} = ${b + c}.`, `P(condition | positive) = ${b}/${b + c} = ${showFrac([b, b + c])}.`],
        };
      case 'machines': {
        const fromFirst = a * b;
        const fromSecond = (100 - a) * c;
        return {
          ...base,
          prompt: `Machine A makes ${a}% of a factory's items and machine B makes the other ${100 - a}%. ${b}% of A's items are defective and ${c}% of B's are defective. An item is chosen at random and found to be defective. What is the probability that it came from machine A? ${ANSWER_HINT}`,
          answer: [fromFirst, fromFirst + fromSecond],
          steps: [
            `Imagine 10,000 items. A makes ${a * 100} of them and ${b}% of those, ${a * b}, are defective. B makes ${(100 - a) * 100} and ${c}% of those, ${(100 - a) * c}, are defective.`,
            `All defective items: ${fromFirst} + ${fromSecond} = ${fromFirst + fromSecond}.`,
            `P(A | defective) = ${fromFirst}/${fromFirst + fromSecond} = ${showFrac([fromFirst, fromFirst + fromSecond])}.`,
          ],
        };
      }
    }
  },
});

// --- Independent events ------------------------------------------------------------------------------------------------------------

type IndependentKind = 'both' | 'either' | 'none' | 'exactlyOne';

interface IndependentMeta extends Record<string, unknown> {
  kind: IndependentKind;
  an: number;
  ad: number;
  bn: number;
  bd: number;
}

const SIMPLE_PROBABILITIES: Frac[] = [[1, 2], [1, 3], [1, 4], [2, 3], [3, 4], [1, 5], [2, 5], [1, 6], [5, 6], [3, 5]];

const INDEPENDENT_STRATEGY = [
  'Events A and B are independent when P(A ∩ B) = P(A)·P(B). Knowing one happened tells you nothing about the other.',
  'Union: P(A ∪ B) = P(A) + P(B) − P(A ∩ B).',
  'Complements of independent events are independent too, so P(neither) = (1 − P(A))(1 − P(B)).',
];

const independentEvents = rationalGenerator<IndependentMeta>({
  id: 'independentEvents',
  label: 'Independent Events',
  description: 'Combine the probabilities of two independent events: both, either, neither, or exactly one.',
  makeMeta(level, rng) {
    const [an, ad] = randomChoice(rng, SIMPLE_PROBABILITIES);
    let [bn, bd] = randomChoice(rng, SIMPLE_PROBABILITIES);
    if (bn === an && bd === ad) [bn, bd] = [1, 2 * ad > 12 ? 2 : 2 * ad];
    const kind = randomChoice<IndependentKind>(rng, level === 'easy' ? ['both'] : level === 'medium' ? ['either', 'none'] : ['exactlyOne', 'either']);
    return { kind, an, ad, bn, bd };
  },
  build({ kind, an, ad, bn, bd }) {
    const pa: Frac = [an, ad];
    const pb: Frac = [bn, bd];
    const both = mul(pa, pb);
    const base = { strategy: INDEPENDENT_STRATEGY, isProbability: true };
    const setup = `Events A and B are independent, with P(A) = ${showFrac(pa)} and P(B) = ${showFrac(pb)}.`;
    switch (kind) {
      case 'both':
        return { ...base, prompt: `${setup} Find P(A and B). ${ANSWER_HINT}`, answer: both, steps: [`Independent events multiply: P(A ∩ B) = ${showFrac(pa)} · ${showFrac(pb)} = ${showFrac(both)}.`] };
      case 'either': {
        const answer = sub(add(pa, pb), both);
        return { ...base, prompt: `${setup} Find P(A or B), the probability that at least one of them happens. ${ANSWER_HINT}`, answer, steps: [`P(A ∩ B) = ${showFrac(pa)} · ${showFrac(pb)} = ${showFrac(both)}.`, `P(A ∪ B) = ${showFrac(pa)} + ${showFrac(pb)} − ${showFrac(both)} = ${showFrac(answer)}.`] };
      }
      case 'none': {
        const na = sub([1, 1], pa);
        const nb = sub([1, 1], pb);
        const answer = mul(na, nb);
        return { ...base, prompt: `${setup} Find the probability that neither A nor B happens. ${ANSWER_HINT}`, answer, steps: [`P(not A) = 1 − ${showFrac(pa)} = ${showFrac(na)} and P(not B) = 1 − ${showFrac(pb)} = ${showFrac(nb)}.`, `The complements are independent, so multiply: ${showFrac(na)} · ${showFrac(nb)} = ${showFrac(answer)}.`] };
      }
      case 'exactlyOne': {
        const answer = sub(add(pa, pb), mul([2, 1], both));
        return {
          ...base,
          prompt: `${setup} Find the probability that exactly one of A and B happens. ${ANSWER_HINT}`,
          answer,
          steps: [`P(A ∩ B) = ${showFrac(both)}.`, `A only: ${showFrac(pa)} − ${showFrac(both)} = ${showFrac(sub(pa, both))}. B only: ${showFrac(pb)} − ${showFrac(both)} = ${showFrac(sub(pb, both))}.`, `Add them: ${showFrac(sub(pa, both))} + ${showFrac(sub(pb, both))} = ${showFrac(answer)}.`],
        };
      }
    }
  },
});

interface IndependenceMeta extends Record<string, unknown> {
  n: number;
  a: number;
  b: number;
  c: number;
}

const independenceCheck: ProblemGeneratorModule = {
  id: 'discrete.probability.independenceCheck',
  grade: COURSE,
  topic: TOPIC,
  label: 'Are the Events Independent?',
  description: 'Test whether P(A ∩ B) equals P(A)·P(B) using counts.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const wantYes = rng() < 0.5;
    const sizes = difficulty === 'easy' ? [20, 24, 30] : difficulty === 'medium' ? [36, 40, 48] : [60, 72, 80, 100];
    let meta: IndependenceMeta = wantYes ? { n: 20, a: 10, b: 4, c: 2 } : { n: 20, a: 10, b: 4, c: 3 };
    for (let tries = 0; tries < 400; tries++) {
      const n = randomChoice(rng, sizes);
      const a = randomInt(rng, 3, n - 3);
      const b = randomInt(rng, 3, n - 3);
      if ((a * b) % n !== 0) continue;
      const independent = (a * b) / n;
      if (independent < 1 || independent > Math.min(a, b) || a + b - independent > n) continue;
      const c = wantYes ? independent : independent + (rng() < 0.5 && independent > Math.max(1, a + b - n) ? -1 : 1);
      if (c < Math.max(0, a + b - n) || c > Math.min(a, b)) continue;
      meta = { n, a, b, c };
      break;
    }
    const independent = meta.c * meta.n === meta.a * meta.b;
    return {
      promptText: `Of ${meta.n} students, ${meta.a} take French, ${meta.b} take Spanish and ${meta.c} take both. If a student is chosen at random, are "takes French" and "takes Spanish" independent events? Answer Yes or No.`,
      answer: independent,
      answerDisplay: independent ? 'Yes' : 'No',
      checkAnswer: booleanCheckAnswer(independent),
      meta: { generatorId: independenceCheck.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const { n, a, b, c } = raw as unknown as IndependenceMeta;
    const independent = c * n === a * b;
    return {
      strategy: INDEPENDENT_STRATEGY,
      workedSteps: tidy([
        `P(French) = ${a}/${n} = ${showFrac([a, n])} and P(Spanish) = ${b}/${n} = ${showFrac([b, n])}.`,
        `If independent, P(both) would be ${showFrac([a, n])} · ${showFrac([b, n])} = ${showFrac([a * b, n * n])}.`,
        `The actual P(both) = ${c}/${n} = ${showFrac([c, n])}.`,
        independent ? 'They are equal, so the events are independent.' : 'They are different, so the events are not independent.',
      ]),
      finalAnswerDisplay: independent ? 'Yes' : 'No',
    };
  },
};

// --- Expected value -----------------------------------------------------------------------------------------------------------------------

type ExpectedKind = 'table' | 'game' | 'linearity' | 'geometric' | 'maxOfTwo';

interface ExpectedMeta extends Record<string, unknown> {
  kind: ExpectedKind;
  values: number[];
  counts: number[];
  a: number;
  b: number;
}

const EXPECTED_STRATEGY = [
  'The expected value of X is E[X] = Σ x·P(X = x): each value weighted by its probability.',
  'Linearity of expectation: E[X + Y] = E[X] + E[Y] always, even when X and Y are not independent.',
  'A game is fair when its expected net winnings are 0. Net winnings are the prize minus the cost to play.',
];

function randomDistribution(rng: Rng): { values: number[]; counts: number[]; total: number } {
  const total = randomChoice(rng, [4, 5, 6, 8, 10]);
  const size = 3;
  const values: number[] = [];
  while (values.length < size) {
    const v = randomInt(rng, 1, 12);
    if (!values.includes(v)) values.push(v);
  }
  values.sort((x, y) => x - y);
  const counts = [1, 1, 1];
  for (let rest = total - size; rest > 0; rest--) counts[randomInt(rng, 0, size - 1)]++;
  return { values, counts, total };
}

const distributionText = (values: number[], counts: number[], total: number): string => values.map((v, i) => `${v} with probability ${showFrac([counts[i], total])}`).join(', ');

function expectedOfMax(sides: number): Frac {
  let numerator = 0;
  for (let m = 1; m <= sides; m++) numerator += m * (2 * m - 1);
  return reduce([numerator, sides * sides]);
}

const expectedValue = rationalGenerator<ExpectedMeta>({
  id: 'expectedValue',
  label: 'Expected Value',
  description: 'Compute the average outcome of a random variable: from a table, a game, or using linearity of expectation.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const { values, counts } = randomDistribution(rng);
      return { kind: 'table', values, counts, a: 0, b: 0 };
    }
    if (level === 'medium') return { kind: 'game', values: [randomInt(rng, 1, 6)], counts: [], a: randomInt(rng, 1, 3), b: randomInt(rng, 6, 30) };
    const kind = randomChoice<ExpectedKind>(rng, ['linearity', 'geometric', 'maxOfTwo']);
    if (kind === 'linearity') return { kind, values: [], counts: [], a: randomInt(rng, 2, 9), b: 0 };
    if (kind === 'geometric') {
      const p = randomChoice(rng, SIMPLE_PROBABILITIES.filter(([n]) => n <= 3));
      return { kind, values: [], counts: [], a: p[0], b: p[1] };
    }
    return { kind, values: [], counts: [], a: randomChoice(rng, [4, 6, 8]), b: 0 };
  },
  build({ kind, values, counts, a, b }) {
    const base = { strategy: EXPECTED_STRATEGY, isProbability: false };
    switch (kind) {
      case 'table': {
        const total = counts.reduce((s, c) => s + c, 0);
        const terms = values.map((v, i) => `${v}·${showFrac([counts[i], total])}`);
        const answer = reduce([values.reduce((s, v, i) => s + v * counts[i], 0), total]);
        return {
          ...base,
          prompt: `A spinner shows the value ${distributionText(values, counts, total)}. What is the expected value of one spin? ${ANSWER_HINT}`,
          answer,
          steps: [`E = ${terms.join(' + ')}.`, `= ${values.reduce((s, v, i) => s + v * counts[i], 0)}/${total} = ${showFrac(answer)}.`],
        };
      }
      case 'game': {
        // Win $b·... : roll a fair die; faces 1..a pay $prize, all others pay nothing; it costs $cost to play.
        const prize = b;
        const cost = values[0];
        const winProbability: Frac = [a, 6];
        const answer = sub(mul(winProbability, [prize, 1]), [cost, 1]);
        return {
          ...base,
          prompt: `You pay $${cost} to roll a fair die. If the roll is ${a === 1 ? '1' : `at most ${a}`}, you win $${prize}; otherwise you win nothing. What is your expected net gain, in dollars? Use a negative number for an expected loss. ${ANSWER_HINT}`,
          answer,
          steps: [`P(win) = ${a}/6 = ${showFrac(winProbability)}.`, `Expected winnings = ${showFrac(winProbability)} · ${prize} = ${showFrac(mul(winProbability, [prize, 1]))}.`, `Net = ${showFrac(mul(winProbability, [prize, 1]))} − ${cost} = ${showFrac(answer)}.`],
        };
      }
      case 'linearity': {
        const answer = reduce([7 * a, 2]);
        return {
          ...base,
          prompt: `${a} fair six-sided dice are rolled. What is the expected value of their sum? ${ANSWER_HINT}`,
          answer,
          steps: ['One die has E = (1 + 2 + 3 + 4 + 5 + 6)/6 = 7/2.', `By linearity, the expected sum of ${a} dice is ${a} · 7/2 = ${showFrac(answer)}. The dice need not be independent for this to work.`],
        };
      }
      case 'geometric': {
        const answer = reduce([b, a]);
        return {
          ...base,
          prompt: `Each attempt succeeds with probability ${a}/${b}, independently. What is the expected number of attempts up to and including the first success? ${ANSWER_HINT}`,
          answer,
          steps: ['The number of trials until the first success has expected value 1/p.', `With p = ${a}/${b}, E = 1 ÷ (${a}/${b}) = ${showFrac(answer)}.`],
        };
      }
      case 'maxOfTwo': {
        const answer = expectedOfMax(a);
        const ways = Array.from({ length: a }, (_, i) => `${i + 1}·${2 * i + 1}`);
        return {
          ...base,
          prompt: `Two fair ${a}-sided dice (numbered 1 to ${a}) are rolled. What is the expected value of the larger of the two numbers? ${ANSWER_HINT}`,
          answer,
          steps: [`The larger number equals m in exactly 2m − 1 of the ${a * a} equally likely outcomes (m on one die and at most m on the other, without counting (m, m) twice).`, `E = (${ways.join(' + ')})/${a * a}.`, `= ${Array.from({ length: a }, (_, i) => (i + 1) * (2 * i + 1)).reduce((s, x) => s + x, 0)}/${a * a} = ${showFrac(answer)}.`],
        };
      }
    }
  },
});

// --- Variance -----------------------------------------------------------------------------------------------------------------------------------------

type VarianceKind = 'table' | 'die' | 'binomial' | 'sumDice';

interface VarianceMeta extends Record<string, unknown> {
  kind: VarianceKind;
  values: number[];
  counts: number[];
  a: number;
  b: number;
  n: number;
}

const VARIANCE_STRATEGY = [
  'Variance measures spread: Var(X) = E[X²] − (E[X])², the average squared distance from the mean.',
  'For independent X and Y, Var(X + Y) = Var(X) + Var(Y). A fair s-sided die has variance (s² − 1)/12.',
  'For the number of successes in n independent trials with success probability p, Var = n·p·(1 − p).',
];

const variance = rationalGenerator<VarianceMeta>({
  id: 'variance',
  label: 'Variance',
  description: 'Find the variance of a random variable from a table, a single die, a sum of dice, or a binomial count.',
  makeMeta(level, rng) {
    const none = { values: [] as number[], counts: [] as number[], a: 0, b: 0, n: 0 };
    if (level === 'easy') {
      const { values, counts } = randomDistribution(rng);
      return { ...none, kind: 'table', values, counts };
    }
    if (level === 'medium') {
      return rng() < 0.5 ? { ...none, kind: 'die', a: randomChoice(rng, [4, 6, 8, 10, 12]) } : { ...none, kind: 'binomial', n: randomInt(rng, 4, 12), a: 1, b: randomChoice(rng, [2, 3, 4, 5]) };
    }
    return rng() < 0.5 ? { ...none, kind: 'sumDice', n: randomInt(rng, 2, 8), a: 6 } : { ...none, kind: 'binomial', n: randomInt(rng, 6, 20), a: randomChoice(rng, [1, 2, 3]), b: randomChoice(rng, [4, 5, 6, 8]) };
  },
  build({ kind, values, counts, a, b, n }) {
    const base = { strategy: VARIANCE_STRATEGY, isProbability: false };
    switch (kind) {
      case 'table': {
        const total = counts.reduce((s, c) => s + c, 0);
        const mean = reduce([values.reduce((s, v, i) => s + v * counts[i], 0), total]);
        const secondMoment = reduce([values.reduce((s, v, i) => s + v * v * counts[i], 0), total]);
        const answer = sub(secondMoment, mul(mean, mean));
        return {
          ...base,
          prompt: `A spinner shows the value ${distributionText(values, counts, total)}. What is the variance of one spin? ${ANSWER_HINT}`,
          answer,
          steps: [`E[X] = ${showFrac(mean)}.`, `E[X²] = ${values.map((v, i) => `${v * v}·${showFrac([counts[i], total])}`).join(' + ')} = ${showFrac(secondMoment)}.`, `Var = E[X²] − (E[X])² = ${showFrac(secondMoment)} − ${showFrac(mul(mean, mean))} = ${showFrac(answer)}.`],
        };
      }
      case 'die': {
        const answer = reduce([a * a - 1, 12]);
        return { ...base, prompt: `What is the variance of the number rolled on a fair ${a}-sided die (numbered 1 to ${a})? ${ANSWER_HINT}`, answer, steps: [`Var = (s² − 1)/12 with s = ${a}.`, `(${a}² − 1)/12 = ${a * a - 1}/12 = ${showFrac(answer)}.`] };
      }
      case 'sumDice': {
        const answer = reduce([35 * n, 12]);
        return { ...base, prompt: `${n} fair six-sided dice are rolled independently. What is the variance of their sum? ${ANSWER_HINT}`, answer, steps: ['One die has variance (6² − 1)/12 = 35/12.', `Variances of independent variables add: ${n} · 35/12 = ${showFrac(answer)}.`] };
      }
      case 'binomial': {
        const p: Frac = [a, b];
        const q = sub([1, 1], p);
        const answer = mul([n, 1], mul(p, q));
        return {
          ...base,
          prompt: `Each of ${n} independent trials succeeds with probability ${showFrac(p)}. What is the variance of the number of successes? ${ANSWER_HINT}`,
          answer,
          steps: [`Var = n·p·(1 − p) = ${n} · ${showFrac(p)} · ${showFrac(q)}.`, `= ${showFrac(answer)}.`],
        };
      }
    }
  },
});

// --- Binomial probabilities --------------------------------------------------------------------------------------------------------------------------------

interface BinomialMeta extends Record<string, unknown> {
  atLeast: boolean;
  n: number;
  k: number;
  a: number;
  b: number;
}

const BINOMIAL_STRATEGY = [
  'In n independent trials, each succeeding with probability p, the probability of exactly k successes is C(n, k)·pᵏ·(1 − p)ⁿ⁻ᵏ: choose which trials succeed, then multiply the probabilities.',
  'For "at least k", add the probabilities of k, k + 1, …, n successes, or subtract the others from 1.',
];

function binomialFrac(n: number, k: number, a: number, b: number): Frac {
  return reduce([combinations(n, k) * a ** k * (b - a) ** (n - k), b ** n]);
}

const binomialProbability = rationalGenerator<BinomialMeta>({
  id: 'binomialProbability',
  label: 'Binomial Probability',
  description: 'Find the probability of a given number of successes in repeated independent trials.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const n = randomInt(rng, 4, 6);
      return { atLeast: false, n, k: randomInt(rng, 1, n - 1), a: 1, b: 2 };
    }
    const [a, b] = randomChoice(rng, level === 'medium' ? ([[1, 6], [1, 3], [1, 4], [2, 3], [3, 4]] as Frac[]) : ([[1, 2], [1, 3], [1, 6], [1, 4]] as Frac[]));
    const n = level === 'medium' ? randomInt(rng, 3, 5) : randomInt(rng, 4, 6);
    return { atLeast: level === 'hard', n, k: randomInt(rng, level === 'hard' ? 2 : 1, n - 1), a, b };
  },
  build({ atLeast, n, k, a, b }) {
    const base = { strategy: BINOMIAL_STRATEGY, isProbability: true };
    const p: Frac = [a, b];
    const source = a === 1 && b === 2 ? `A fair coin is tossed ${n} times.` : `Each of ${n} independent trials succeeds with probability ${showFrac(p)}.`;
    if (!atLeast) {
      const answer = binomialFrac(n, k, a, b);
      return {
        ...base,
        prompt: `${source} What is the probability of exactly ${k} ${a === 1 && b === 2 ? (k === 1 ? 'head' : 'heads') : k === 1 ? 'success' : 'successes'}? ${ANSWER_HINT}`,
        answer,
        steps: [`C(${n}, ${k}) = ${combinations(n, k)} ways to choose which trials succeed.`, `Each such outcome has probability (${showFrac(p)})^${k} · (${showFrac(sub([1, 1], p))})^${n - k}.`, `P = ${combinations(n, k)} · ${a ** k}·${(b - a) ** (n - k)}/${b ** n} = ${showFrac(answer)}.`],
      };
    }
    const terms = Array.from({ length: n - k + 1 }, (_, i) => k + i);
    const answer = terms.map((j) => binomialFrac(n, j, a, b)).reduce(add);
    return {
      ...base,
      prompt: `${source} What is the probability of at least ${k} ${a === 1 && b === 2 ? 'heads' : 'successes'}? ${ANSWER_HINT}`,
      answer,
      steps: [`Add the probabilities of ${terms.join(', ')} successes.`, ...terms.map((j) => `P(${j}) = C(${n}, ${j})·${a}^${j}·${b - a}^${n - j}/${b}^${n} = ${showFrac(binomialFrac(n, j, a, b))}.`), `Sum = ${showFrac(answer)}.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [basicProbability, conditionalProbability, independentEvents, independenceCheck, expectedValue, variance, binomialProbability];

// Exposed for tests.
export const _internal = { expectedOfMax, binomialFrac, CARD_EVENTS };
