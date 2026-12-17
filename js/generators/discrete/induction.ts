// Discrete Mathematics, chapter 5: induction and recursion. Practice here is the computation
// that surrounds a proof: using a proven closed form, finding where an inequality starts to hold,
// unrolling recursive definitions, and strong induction (postage stamps, recursively defined sets).
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES } from './common.ts';

const TOPIC = 'induction';

type Level = 'easy' | 'medium' | 'hard';

const INDUCTION_RECIPE = [
  'Induction proves P(n) for every n ≥ n₀ in two steps. Base case: check P(n₀). Inductive step: assume P(k) for some k ≥ n₀ and prove P(k + 1).',
];

// --- Sums with a proven closed form -----------------------------------------------------------------

interface SumFamily {
  name: string;
  /** The sum written out, for n = 5 style prompts: "1² + 2² + … + n²". */
  sum: string;
  formula: string;
  term: (i: number) => number;
  first: number;
  closed: (n: number) => number;
  /** The closed form with n replaced by the given number, as text. */
  substituted: (n: number) => string;
  level: Level;
}

const SUM_FAMILIES: SumFamily[] = [
  { name: 'naturals', sum: '1 + 2 + … + n', formula: 'n(n + 1)/2', term: (i) => i, first: 1, closed: (n) => (n * (n + 1)) / 2, substituted: (n) => `${n}·${n + 1}/2`, level: 'easy' },
  { name: 'odds', sum: '1 + 3 + 5 + … + (2n − 1)', formula: 'n²', term: (i) => 2 * i - 1, first: 1, closed: (n) => n * n, substituted: (n) => `${n}²`, level: 'easy' },
  { name: 'evens', sum: '2 + 4 + 6 + … + 2n', formula: 'n(n + 1)', term: (i) => 2 * i, first: 1, closed: (n) => n * (n + 1), substituted: (n) => `${n}·${n + 1}`, level: 'easy' },
  { name: 'squares', sum: '1² + 2² + … + n²', formula: 'n(n + 1)(2n + 1)/6', term: (i) => i * i, first: 1, closed: (n) => (n * (n + 1) * (2 * n + 1)) / 6, substituted: (n) => `${n}·${n + 1}·${2 * n + 1}/6`, level: 'medium' },
  { name: 'powers of 2', sum: '1 + 2 + 4 + … + 2ⁿ', formula: '2^(n+1) − 1', term: (i) => 2 ** i, first: 0, closed: (n) => 2 ** (n + 1) - 1, substituted: (n) => `2^${n + 1} − 1`, level: 'medium' },
  { name: 'cubes', sum: '1³ + 2³ + … + n³', formula: '(n(n + 1)/2)²', term: (i) => i ** 3, first: 1, closed: (n) => ((n * (n + 1)) / 2) ** 2, substituted: (n) => `(${n}·${n + 1}/2)²`, level: 'hard' },
  { name: 'powers of 3', sum: '1 + 3 + 9 + … + 3ⁿ', formula: '(3^(n+1) − 1)/2', term: (i) => 3 ** i, first: 0, closed: (n) => (3 ** (n + 1) - 1) / 2, substituted: (n) => `(3^${n + 1} − 1)/2`, level: 'hard' },
];

interface SumMeta {
  family: number;
  n: number;
}

const sumFormula: ProblemGeneratorModule = {
  id: 'discrete.induction.sumFormula',
  grade: COURSE,
  topic: TOPIC,
  label: 'Summation Formulas',
  description: 'Use a closed form that induction proves to find the value of a sum.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const candidates = SUM_FAMILIES.map((family, index) => ({ family, index })).filter((e) => e.family.level === difficulty);
    const { family, index } = randomChoice(rng, candidates);
    const n = difficulty === 'easy' ? randomInt(rng, 8, 30) : difficulty === 'medium' ? randomInt(rng, 6, 15) : randomInt(rng, 5, 10);
    const answer = family.closed(n);
    return {
      promptText: `Induction proves that ${family.sum} = ${family.formula} for every n ≥ ${family.first}. Use the formula to find the value of the sum when n = ${n}.`,
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: sumFormula.id, difficulty, family: index, n },
    };
  },
  explain(raw): Explanation {
    const { family: index, n } = raw as unknown as SumMeta;
    const family = SUM_FAMILIES[index];
    const answer = family.closed(n);
    return {
      strategy: [
        ...INDUCTION_RECIPE,
        `For this sum, the inductive step adds the next term to both sides, and the algebra turns the formula for n = k into the formula for n = k + 1. Once proven, the formula replaces adding up every term.`,
      ],
      workedSteps: [`Substitute n = ${n} into ${family.formula}: ${family.substituted(n)}.`, `= ${answer}.`],
      finalAnswerDisplay: String(answer),
    };
  },
};

// --- Where does the inequality start to hold? ---------------------------------------------------------------

interface InequalityKind {
  text: (k: number) => string;
  holds: (n: bigint, k: bigint) => boolean;
  level: Level;
  params: [number, number];
}

const factorial = (n: bigint): bigint => (n <= 1n ? 1n : n * factorial(n - 1n));

const INEQUALITIES: InequalityKind[] = [
  { text: (k) => `2^n > ${k}n`, holds: (n, k) => 2n ** n > k * n, level: 'easy', params: [3, 20] },
  { text: (k) => `2^n > ${k}n²`, holds: (n, k) => 2n ** n > k * n * n, level: 'medium', params: [1, 4] },
  { text: (k) => `n! > ${k}^n`, holds: (n, k) => factorial(n) > k ** n, level: 'hard', params: [2, 5] },
];

/** The smallest n₀ ≥ 1 such that the inequality holds for every n from n₀ up to a safe bound. */
function inequalityStart(kind: InequalityKind, k: number): number {
  let last = 0;
  for (let n = 1; n <= 80; n++) if (!kind.holds(BigInt(n), BigInt(k))) last = n;
  return last + 1;
}

interface InequalityMeta {
  kind: number;
  k: number;
}

const inequalityStartGenerator: ProblemGeneratorModule = {
  id: 'discrete.induction.inequalityStart',
  grade: COURSE,
  topic: TOPIC,
  label: 'Base Cases for Inequalities',
  description: 'Find the smallest n₀ from which an inequality holds for every n, which is the base case of its induction proof.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const candidates = INEQUALITIES.map((kind, index) => ({ kind, index })).filter((e) => e.kind.level === difficulty);
    const { kind, index } = randomChoice(rng, candidates);
    const k = randomInt(rng, kind.params[0], kind.params[1]);
    const answer = inequalityStart(kind, k);
    return {
      promptText: `Find the smallest positive integer n₀ such that ${kind.text(k)} is true for every integer n ≥ n₀.`,
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: inequalityStartGenerator.id, difficulty, kind: index, k },
    };
  },
  explain(raw): Explanation {
    const { kind: index, k } = raw as unknown as InequalityMeta;
    const kind = INEQUALITIES[index];
    const n0 = inequalityStart(kind, k);
    const rows = Array.from({ length: n0 }, (_, i) => i + 1).slice(Math.max(0, n0 - 4));
    return {
      strategy: [
        'An inequality often fails for small n and then holds from some point on. That point is the base case of the induction proof, and the inductive step shows that once it holds at n = k, it holds at k + 1.',
        'Try n = 1, 2, 3, … and find the last n where the inequality is false. The answer is the next integer.',
      ],
      workedSteps: [
        ...rows.map((n) => `n = ${n}: ${kind.holds(BigInt(n), BigInt(k)) ? 'true' : 'false'}.`),
        `The last failure is at n = ${n0 - 1}, and the inequality holds from n = ${n0} on, so n₀ = ${n0}.`,
      ],
      finalAnswerDisplay: String(n0),
    };
  },
};

// --- Recursive definitions ----------------------------------------------------------------------------------

type RecurrenceKind = 'affine' | 'partialSum' | 'fibonacci' | 'twoTerm' | 'factorialPlus';

interface RecurrenceMeta {
  kind: RecurrenceKind;
  /** Initial values a₀ (and a₁). */
  s0: number;
  s1: number;
  /** Coefficients. */
  x: number;
  y: number;
  k: number;
}

function recurrenceTerms(meta: RecurrenceMeta): number[] {
  const { kind, s0, s1, x, y, k } = meta;
  const a: number[] = [s0];
  if (kind === 'fibonacci' || kind === 'twoTerm') a.push(s1);
  for (let n = a.length; n <= k; n++) {
    if (kind === 'affine') a.push(x * a[n - 1] + y);
    else if (kind === 'partialSum') a.push(a[n - 1] + n);
    else if (kind === 'fibonacci') a.push(a[n - 1] + a[n - 2]);
    else if (kind === 'twoTerm') a.push(x * a[n - 1] + y * a[n - 2]);
    else a.push(n * a[n - 1] + 1);
  }
  return a;
}

function recurrenceText({ kind, s0, s1, x, y }: RecurrenceMeta): string {
  switch (kind) {
    case 'affine':
      return `a₀ = ${s0} and aₙ = ${x}·aₙ₋₁ ${y < 0 ? '−' : '+'} ${Math.abs(y)} for n ≥ 1`;
    case 'partialSum':
      return `a₀ = ${s0} and aₙ = aₙ₋₁ + n for n ≥ 1`;
    case 'fibonacci':
      return `a₀ = ${s0}, a₁ = ${s1} and aₙ = aₙ₋₁ + aₙ₋₂ for n ≥ 2`;
    case 'twoTerm':
      return `a₀ = ${s0}, a₁ = ${s1} and aₙ = ${x === 1 ? '' : `${x}·`}aₙ₋₁ + ${y === 1 ? '' : `${y}·`}aₙ₋₂ for n ≥ 2`;
    case 'factorialPlus':
      return `a₀ = ${s0} and aₙ = n·aₙ₋₁ + 1 for n ≥ 1`;
  }
}

const recurrenceTerm: ProblemGeneratorModule = {
  id: 'discrete.induction.recurrenceTerm',
  grade: COURSE,
  topic: TOPIC,
  label: 'Recursive Definitions',
  description: 'Compute a term of a sequence defined by a recurrence: the base values say where to start, the rule says how to continue.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const level = difficulty as Level;
    const kind = randomChoice<RecurrenceKind>(rng, level === 'easy' ? ['affine', 'partialSum'] : level === 'medium' ? ['fibonacci', 'affine'] : ['twoTerm', 'factorialPlus']);
    const meta: RecurrenceMeta = {
      kind,
      s0: kind === 'factorialPlus' ? 1 : randomInt(rng, 1, 4),
      s1: randomInt(rng, 1, 5),
      x: kind === 'twoTerm' ? randomInt(rng, 1, 3) : randomInt(rng, 2, 3),
      y: kind === 'twoTerm' ? randomInt(rng, 1, 2) : randomInt(rng, -3, 5),
      k: kind === 'factorialPlus' ? randomInt(rng, 4, 6) : level === 'easy' ? randomInt(rng, 4, 6) : randomInt(rng, 7, 9),
    };
    if (kind === 'affine' && meta.y === 0) meta.y = 1;
    const answer = recurrenceTerms(meta)[meta.k];
    return {
      promptText: `A sequence is defined by ${recurrenceText(meta)}. Find a${subscript(meta.k)}.`,
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: recurrenceTerm.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as RecurrenceMeta;
    const terms = recurrenceTerms(meta);
    return {
      strategy: [
        'A recursive definition has base values and a rule that builds each new term from earlier ones. Start from the base values and apply the rule one step at a time.',
        'Proving a statement about a recursively defined sequence uses induction for the same reason: the base case matches the base values, and the inductive step matches the rule.',
      ],
      workedSteps: [`The terms are ${terms.map((t, i) => `a${subscript(i)} = ${t}`).join(', ')}.`, `So a${subscript(meta.k)} = ${terms[meta.k]}.`],
      finalAnswerDisplay: String(terms[meta.k]),
    };
  },
};

const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
const subscript = (n: number): string => String(n).replace(/\d/g, (d) => SUBSCRIPT_DIGITS[Number(d)]);

// --- Strong induction: stamps and recursively defined sets ----------------------------------------------------------

const STAMP_PAIRS: Record<Level, [number, number][]> = {
  easy: [[2, 3], [2, 5], [3, 4], [3, 5], [2, 7]],
  medium: [[3, 7], [4, 5], [4, 7], [5, 6], [3, 8], [5, 7]],
  hard: [[5, 8], [6, 7], [7, 9], [5, 9], [7, 10], [8, 11], [6, 11]],
};

/** The amounts from 1 to `limit` that can be written as a sum of the given values (each used any number of times). */
function reachable(values: readonly number[], limit: number): boolean[] {
  const can: boolean[] = new Array(limit + 1).fill(false);
  can[0] = true;
  for (let n = 1; n <= limit; n++) can[n] = values.some((v) => n >= v && can[n - v]);
  return can;
}

interface StampMeta {
  a: number;
  b: number;
  /** 'largest' asks for the largest amount that cannot be made; 'start' for the n₀ from which every amount can. */
  ask: 'largest' | 'start';
}

const stampAnswer = ({ a, b, ask }: StampMeta): number => a * b - a - b + (ask === 'start' ? 1 : 0);

const stamps: ProblemGeneratorModule = {
  id: 'discrete.induction.stamps',
  grade: COURSE,
  topic: TOPIC,
  label: 'Postage (Strong Induction)',
  description: 'With two stamp values, find the largest postage that cannot be made, a classic strong induction result.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const [a, b] = randomChoice(rng, STAMP_PAIRS[difficulty as Level]);
    const ask = rng() < 0.5 ? 'largest' : 'start';
    const meta: StampMeta = { a, b, ask };
    const answer = stampAnswer(meta);
    return {
      promptText:
        ask === 'largest'
          ? `You have unlimited ${a}-cent and ${b}-cent stamps. What is the largest postage, in cents, that cannot be made exactly?`
          : `You have unlimited ${a}-cent and ${b}-cent stamps. Find the smallest n₀ such that every postage of n₀ cents or more can be made exactly.`,
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: stamps.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as StampMeta;
    const { a, b } = meta;
    const largest = a * b - a - b;
    const can = reachable([a, b], largest + a + 1);
    const impossible = can.map((ok, n) => ({ ok, n })).filter((e) => !e.ok && e.n > 0).map((e) => e.n);
    return {
      strategy: [
        'Strong induction assumes P(j) for every j below k, not just for k − 1. Here P(n) says "n cents can be made".',
        `If ${a} amounts in a row can be made, then every larger amount can be too: to make n, take the amount ${a} below it (already made by the inductive hypothesis) and add one ${a}-cent stamp.`,
      ],
      workedSteps: [
        `The amounts that cannot be made are ${impossible.join(', ')}.`,
        `The largest of these is ${largest}, so every amount from ${largest + 1} to ${largest + a} (that is ${a} in a row) can be made, and strong induction takes over from there.`,
        `This matches the formula ${a}·${b} − ${a} − ${b} = ${largest}, which works whenever gcd(${a}, ${b}) = 1.`,
        meta.ask === 'start' ? `Every amount from ${largest + 1} up can be made, so n₀ = ${largest + 1}.` : `The largest impossible amount is ${largest}.`,
      ],
      finalAnswerDisplay: String(stampAnswer(meta)),
    };
  },
};

interface RecursiveSetMeta {
  values: number[];
  n: number;
}

const recursiveSet: ProblemGeneratorModule = {
  id: 'discrete.induction.recursiveSet',
  grade: COURSE,
  topic: TOPIC,
  label: 'Recursively Defined Sets',
  description: 'Decide whether a number belongs to a set defined by a basis step and a recursive step.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const [a, b] = randomChoice(rng, STAMP_PAIRS[difficulty as Level]);
    const limit = difficulty === 'easy' ? 20 : difficulty === 'medium' ? 40 : 60;
    const can = reachable([a, b], limit);
    const wantIn = rng() < 0.5;
    const pool = can.map((ok, n) => ({ ok, n })).filter((e) => e.n >= 2 && e.ok === wantIn).map((e) => e.n);
    const n = pool.length > 0 ? randomChoice(rng, pool) : randomInt(rng, 2, limit);
    const inSet = can[n];
    return {
      promptText: `The set S is defined recursively. Basis step: ${a} ∈ S and ${b} ∈ S. Recursive step: if x ∈ S and y ∈ S, then x + y ∈ S. Is ${n} ∈ S? Answer Yes or No.`,
      answer: inSet,
      answerDisplay: inSet ? 'Yes' : 'No',
      checkAnswer: booleanCheckAnswer(inSet),
      meta: { generatorId: recursiveSet.id, difficulty, values: [a, b], n },
    };
  },
  explain(raw): Explanation {
    const { values, n } = raw as unknown as RecursiveSetMeta;
    const can = reachable(values, n);
    const members = can.map((ok, i) => ({ ok, i })).filter((e) => e.ok && e.i > 0).map((e) => e.i);
    return {
      strategy: [
        'A recursively defined set has a basis step (elements that are in) and a recursive step (new elements built from old ones). Nothing else is in the set.',
        'So an element is in S exactly when it can be built from the basis elements by the recursive rule. Build up from the smallest elements.',
      ],
      workedSteps: [
        `Start with ${values.join(' and ')}. Adding any two elements gives the next ones.`,
        `The elements of S up to ${n} are ${members.join(', ')}.`,
        can[n] ? `${n} is on the list, so ${n} ∈ S.` : `${n} is not on the list, and nothing else can build it, so ${n} ∉ S.`,
      ],
      finalAnswerDisplay: can[n] ? 'Yes' : 'No',
    };
  },
};

export const generators: ProblemGeneratorModule[] = [sumFormula, inequalityStartGenerator, recurrenceTerm, stamps, recursiveSet];

// Exposed for tests.
export const _internal = { SUM_FAMILIES, recurrenceTerms, reachable, inequalityStart, INEQUALITIES };
