// Discrete Mathematics, section 2.5: cardinality of sets (sizes of finite sets built from other sets,
// countable and uncountable sets, listing countable sets, Cantor's diagonal argument).
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { integerCheckAnswer, keywordCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'cardinality';
const minus = (n: number): string => (n < 0 ? `−${-n}` : String(n));

// --- Countable or uncountable ----------------------------------------------------------------------------------------------------

export interface CountCase {
  tier: 'easy' | 'medium' | 'hard';
  text: string;
  countable: boolean;
  why: string;
}

export const COUNT_CASES: CountCase[] = [
  { tier: 'easy', text: 'the set of all integers ℤ', countable: true, why: 'List it as 0, 1, −1, 2, −2, 3, −3, …: every integer appears at a definite position.' },
  { tier: 'easy', text: 'the set of positive even integers', countable: true, why: 'The map n ↦ 2n matches the positive integers with the positive even integers one to one.' },
  { tier: 'easy', text: 'the set of positive odd integers', countable: true, why: 'The map n ↦ 2n − 1 matches the positive integers with the positive odd integers one to one.' },
  { tier: 'easy', text: 'the set of prime numbers', countable: true, why: 'It is an infinite subset of the positive integers, and you can list it in increasing order: 2, 3, 5, 7, …' },
  { tier: 'easy', text: 'the set of integers divisible by 7', countable: true, why: 'List it as 0, 7, −7, 14, −14, …, the same pattern as the integers.' },
  { tier: 'easy', text: 'the set of real numbers ℝ', countable: false, why: 'Cantor’s diagonal argument shows that no list of real numbers can contain them all.' },
  { tier: 'easy', text: 'the set of real numbers between 0 and 1', countable: false, why: 'Cantor’s diagonal argument: from any list of decimals in (0, 1), build one whose n-th digit differs from the n-th digit of the n-th number, so it is not on the list.' },
  { tier: 'easy', text: 'the set of real numbers between 5 and 6', countable: false, why: 'The map x ↦ x − 5 matches it with the interval (0, 1), which is uncountable.' },
  { tier: 'medium', text: 'the set of rational numbers ℚ', countable: true, why: 'Write each rational as p/q in lowest terms and list the fractions by increasing |p| + q; each value comes up after finitely many others.' },
  { tier: 'medium', text: 'the set of all pairs (m, n) of positive integers', countable: true, why: 'List the pairs along diagonals: first those with m + n = 2, then m + n = 3, and so on. Each diagonal is finite.' },
  { tier: 'medium', text: 'the set of all finite binary strings', countable: true, why: 'List them by length, and alphabetically within each length: ε, 0, 1, 00, 01, 10, 11, 000, …' },
  { tier: 'medium', text: 'the set of all finite strings over the letters a to z', countable: true, why: 'There are finitely many strings of each length, so list them by length, and alphabetically within each length.' },
  { tier: 'medium', text: 'the set of all infinite binary sequences', countable: false, why: 'Diagonal argument: from any list of sequences, flip the n-th digit of the n-th sequence to get a sequence that is not on the list.' },
  { tier: 'medium', text: 'the set of all functions from the positive integers to {0, 1}', countable: false, why: 'Such a function is the same thing as an infinite binary sequence, and those are uncountable by the diagonal argument.' },
  { tier: 'medium', text: 'the power set of the positive integers', countable: false, why: 'A subset of the positive integers corresponds to an infinite binary sequence (1 = “in the subset”), so the power set is uncountable. Cantor’s theorem says a set is always smaller than its power set.' },
  { tier: 'hard', text: 'the set of irrational numbers', countable: false, why: 'ℝ is the union of ℚ and the irrationals. If the irrationals were countable, ℝ would be a union of two countable sets, hence countable, which it is not.' },
  { tier: 'hard', text: 'the set of real numbers that are not integers', countable: false, why: 'Removing the countable set ℤ from the uncountable set ℝ leaves an uncountable set; otherwise ℝ would be a union of two countable sets.' },
  { tier: 'hard', text: 'the set ℚ × ℚ of pairs of rational numbers', countable: true, why: 'A product of two countable sets is countable: list the pairs along diagonals, as with pairs of positive integers.' },
  { tier: 'hard', text: 'the set of all polynomials with integer coefficients', countable: true, why: 'For each bound N there are only finitely many polynomials with degree and coefficients of size at most N, so list them in stages by N.' },
  { tier: 'hard', text: 'the set of all finite subsets of the positive integers', countable: true, why: 'For each N there are only finitely many finite subsets whose largest element is N (at most 2^N), so list them in stages by N.' },
  { tier: 'hard', text: 'the set of all subsets of the integers ℤ', countable: false, why: 'ℤ can be matched one to one with the positive integers, so its power set is as big as the power set of the positive integers, which is uncountable.' },
  { tier: 'hard', text: 'the set of real numbers in (0, 1) that have a finite decimal expansion', countable: true, why: 'Each one equals p/10^k for integers p and k, so each is a fraction with a power of ten below, and these can be listed by k.' },
  { tier: 'hard', text: 'A ∪ B, where A is countable and B is uncountable', countable: false, why: 'If A ∪ B were countable, its subset B would be countable too, since a subset of a countable set is countable.' },
  { tier: 'hard', text: 'A ∩ B, where A is uncountable and B is countable', countable: true, why: 'A ∩ B is a subset of the countable set B, and every subset of a countable set is countable.' },
  { tier: 'hard', text: 'the union of countably many countable sets A₁, A₂, A₃, …', countable: true, why: 'Arrange the elements in a grid, with row i listing A_i, and list the grid along diagonals.' },
];

interface CountMeta extends Record<string, unknown> {
  idx: number;
}

const COUNT_STRATEGY = [
  'A set is countable if it is finite or can be matched one to one with the positive integers, that is, listed as a₁, a₂, a₃, … It is uncountable if no such list can include all its elements.',
  'To show a set is countable, give a way of listing it. A subset of a countable set, a product of two countable sets, and a countable union of countable sets are all countable. To show a set is uncountable, use Cantor’s diagonal argument, or note that it contains or is built from a set known to be uncountable.',
];

const countability = makeGenerator<CountMeta>({
  topic: TOPIC,
  id: 'countability',
  label: 'Countable or Uncountable',
  description: 'Decide whether a set is countable or uncountable.',
  makeMeta(level, rng) {
    const pool = COUNT_CASES.map((c, i) => ({ c, i })).filter(({ c }) => c.tier === level);
    return { idx: randomChoice(rng, pool).i };
  },
  build({ idx }) {
    const item = COUNT_CASES[idx];
    return {
      prompt: `Is ${item.text} countable or uncountable?`,
      answerDisplay: item.countable ? 'countable' : 'uncountable',
      check: keywordCheckAnswer(item.countable ? ['countable', 'countably infinite', 'denumerable'] : ['uncountable', 'not countable', 'uncountably infinite']),
      strategy: COUNT_STRATEGY,
      steps: [item.why, `So the set is ${item.countable ? 'countable' : 'uncountable'}.`],
    };
  },
});

// --- Sizes of finite sets ---------------------------------------------------------------------------------------------------------

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));
/** The number of one-to-one functions from an m-element set to an n-element set. */
export const injections = (m: number, n: number): number => {
  let result = 1;
  for (let i = 0; i < m; i++) result *= n - i;
  return Math.max(0, result);
};

interface SizeMeta extends Record<string, unknown> {
  kind: 'union' | 'product' | 'powerSet' | 'functions' | 'injections' | 'bijections' | 'relations' | 'powerOfProduct' | 'doublePower' | 'surjections';
  m: number;
  n: number;
  c: number;
}

const SIZE_STRATEGY = [
  'For finite sets, |A × B| = |A|·|B|, |P(A)| = 2^|A| (each element is in or out of a subset), and |A ∪ B| = |A| + |B| − |A ∩ B|.',
  'A function from A to B chooses an image in B for every element of A, so there are |B|^|A| functions. A one-to-one function must use a different image each time, giving P(|B|, |A|) = |B|(|B| − 1)⋯ choices, and a bijection between n-element sets can be done in n! ways.',
];

const setSizes = makeGenerator<SizeMeta>({
  topic: TOPIC,
  id: 'setSizes',
  label: 'Sizes of Finite Sets',
  description: 'Compute the size of unions, products, power sets, sets of functions and relations built from finite sets.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const kind = randomChoice(rng, ['union', 'product', 'powerSet'] as const);
      if (kind === 'union') {
        const c = randomInt(rng, 1, 5);
        return { kind, m: c + randomInt(rng, 2, 9), n: c + randomInt(rng, 2, 9), c };
      }
      return { kind, m: randomInt(rng, 3, kind === 'powerSet' ? 9 : 12), n: randomInt(rng, 3, 12), c: 0 };
    }
    if (level === 'medium') {
      const kind = randomChoice(rng, ['functions', 'injections', 'bijections', 'relations'] as const);
      if (kind === 'functions') return { kind, m: randomInt(rng, 2, 5), n: randomInt(rng, 2, 5), c: 0 };
      if (kind === 'injections') {
        const m = randomInt(rng, 2, 4);
        return { kind, m, n: m + randomInt(rng, 1, 3), c: 0 };
      }
      if (kind === 'bijections') return { kind, m: randomInt(rng, 3, 7), n: 0, c: 0 };
      return { kind, m: randomInt(rng, 2, 4), n: 0, c: 0 };
    }
    const kind = randomChoice(rng, ['powerOfProduct', 'doublePower', 'surjections'] as const);
    if (kind === 'powerOfProduct') return { kind, m: randomInt(rng, 2, 3), n: randomInt(rng, 2, 4), c: 0 };
    if (kind === 'doublePower') return { kind, m: randomInt(rng, 2, 4), n: 0, c: 0 };
    return { kind, m: randomInt(rng, 3, 7), n: 2, c: 0 };
  },
  build({ kind, m, n, c }) {
    const strategy = SIZE_STRATEGY;
    const make = (prompt: string, answer: number, steps: string[]) => ({ prompt, answerDisplay: String(answer), check: integerCheckAnswer(answer), strategy, steps });
    switch (kind) {
      case 'union':
        return make(`|A| = ${m}, |B| = ${n} and |A ∩ B| = ${c}. What is |A ∪ B|?`, m + n - c, [`|A ∪ B| = |A| + |B| − |A ∩ B|, because elements in both sets are counted twice in |A| + |B|.`, `${m} + ${n} − ${c} = ${m + n - c}.`]);
      case 'product':
        return make(`|A| = ${m} and |B| = ${n}. How many elements does A × B have?`, m * n, [`Each element of A × B is a pair (a, b), with ${m} choices for a and ${n} for b.`, `${m} · ${n} = ${m * n}.`]);
      case 'powerSet':
        return make(`A has ${m} elements. How many elements does its power set P(A) have?`, 2 ** m, [`A subset is formed by deciding, for each of the ${m} elements, whether it is in or out.`, `2^${m} = ${2 ** m}.`]);
      case 'functions':
        return make(`How many functions are there from a ${m}-element set A to a ${n}-element set B?`, n ** m, [`Each of the ${m} elements of A can be sent to any of the ${n} elements of B, independently.`, `${n}^${m} = ${n ** m}.`]);
      case 'injections':
        return make(`How many one-to-one functions are there from a ${m}-element set A to a ${n}-element set B?`, injections(m, n), [`Choose the images in turn: ${Array.from({ length: m }, (_, i) => n - i).join(' · ')}, since each image must be different from the earlier ones.`, `The product is ${injections(m, n)}.`]);
      case 'bijections':
        return make(`How many bijections are there from a ${m}-element set A onto a ${m}-element set B?`, factorial(m), [`A bijection between sets of the same size is a one-to-one function: ${Array.from({ length: m }, (_, i) => m - i).join(' · ')} choices.`, `That is ${m}! = ${factorial(m)}.`]);
      case 'relations':
        return make(`How many different relations are there on a ${m}-element set A (that is, subsets of A × A)?`, 2 ** (m * m), [`A × A has ${m}² = ${m * m} pairs, and a relation is any subset of them.`, `2^${m * m} = ${2 ** (m * m)}.`]);
      case 'powerOfProduct':
        return make(`|A| = ${m} and |B| = ${n}. What is |P(A × B)|?`, 2 ** (m * n), [`|A × B| = ${m} · ${n} = ${m * n}.`, `The power set has 2^${m * n} = ${2 ** (m * n)} elements.`]);
      case 'doublePower':
        return make(`|A| = ${m}. What is |P(P(A))|, the size of the power set of the power set of A?`, 2 ** (2 ** m), [`|P(A)| = 2^${m} = ${2 ** m}.`, `|P(P(A))| = 2^${2 ** m} = ${2 ** (2 ** m)}.`]);
      default:
        return make(`How many functions from a ${m}-element set A onto a 2-element set B = {x, y} are there? (Onto means both x and y are used.)`, 2 ** m - 2, [`All functions from A to B: 2^${m} = ${2 ** m}.`, `Remove the 2 functions that send every element to x, or every element to y: ${2 ** m} − 2 = ${2 ** m - 2}.`]);
    }
  },
});

// --- Listing countable sets, and the diagonal argument ----------------------------------------------------------------------------

/** The n-th term (n ≥ 1) of the list 0, 1, −1, 2, −2, 3, −3, … of the integers. */
export const integerAt = (n: number): number => (n % 2 === 0 ? n / 2 : -(n - 1) / 2);
/** The position of the integer k in the list 0, 1, −1, 2, −2, … */
export const integerPosition = (k: number): number => (k > 0 ? 2 * k : 1 - 2 * k);
/** Pairs of positive integers listed by increasing a + b, and then by increasing a: (1,1), (1,2), (2,1), (1,3), … */
export const pairPosition = (a: number, b: number): number => ((a + b - 2) * (a + b - 1)) / 2 + a;
export function pairAt(p: number): [number, number] {
  let s = 2;
  while ((s * (s - 1)) / 2 < p) s++;
  const a = p - ((s - 2) * (s - 1)) / 2;
  return [a, s - a];
}
/** Flip the i-th digit of the i-th string. */
export const diagonalFlip = (strings: readonly string[]): string => strings.map((s, i) => (s[i] === '0' ? '1' : '0')).join('');

interface ListMeta extends Record<string, unknown> {
  kind: 'integerAt' | 'integerPosition' | 'pairPosition' | 'pairAt' | 'diagonal';
  a: number;
  b: number;
  strings: string[];
}

const LIST_STRATEGY = [
  'A set is countable when you can list it so that every element has a definite position. The integers can be listed 0, 1, −1, 2, −2, …; pairs of positive integers can be listed along diagonals, by increasing a + b.',
  'Cantor’s diagonal argument builds an element that differs from the n-th listed element in its n-th place, so it cannot be anywhere on the list. This shows that sets of infinite sequences are uncountable.',
];

const pairsListText = '(1, 1), (1, 2), (2, 1), (1, 3), (2, 2), (3, 1), (1, 4), …';
const parsePair = (text: string): number[] | null => {
  const found = text.match(/-?\d+/g);
  return found ? found.map(Number) : null;
};

const enumerations = makeGenerator<ListMeta>({
  topic: TOPIC,
  id: 'enumerations',
  label: 'Listing Countable Sets and the Diagonal Argument',
  description: 'Find positions in the standard lists of the integers and of pairs of integers, and build a diagonal string.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      return rng() < 0.5 ? { kind: 'integerAt', a: randomInt(rng, 6, 40), b: 0, strings: [] } : { kind: 'integerPosition', a: randomChoice(rng, [-1, 1]) * randomInt(rng, 3, 25), b: 0, strings: [] };
    }
    if (level === 'medium') {
      if (rng() < 0.5) return { kind: 'pairPosition', a: randomInt(rng, 1, 7), b: randomInt(rng, 1, 7), strings: [] };
      return { kind: 'pairAt', a: randomInt(rng, 8, 40), b: 0, strings: [] };
    }
    const n = randomInt(rng, 4, 6);
    const strings = Array.from({ length: n }, () => Array.from({ length: n }, () => String(randomInt(rng, 0, 1))).join(''));
    return { kind: 'diagonal', a: 0, b: 0, strings };
  },
  build({ kind, a, b, strings }) {
    const strategy = LIST_STRATEGY;
    switch (kind) {
      case 'integerAt': {
        const answer = integerAt(a);
        return {
          prompt: `The integers are listed in the order 0, 1, −1, 2, −2, 3, −3, … (position 1 is 0, position 2 is 1, position 3 is −1). Which integer is in position ${a}?`,
          answerDisplay: minus(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: ['Even positions hold the positive integers: position 2k holds k. Odd positions after the first hold the negatives: position 2k + 1 holds −k.', a % 2 === 0 ? `${a} = 2 · ${a / 2}, so the integer is ${a / 2}.` : `${a} = 2 · ${(a - 1) / 2} + 1, so the integer is ${minus(answer)}.`],
        };
      }
      case 'integerPosition': {
        const answer = integerPosition(a);
        return {
          prompt: `The integers are listed in the order 0, 1, −1, 2, −2, 3, −3, … (position 1 is 0, position 2 is 1, position 3 is −1). In which position does the integer ${minus(a)} appear?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: ['A positive integer k is in position 2k. A negative or zero integer k is in position 1 − 2k (so 0 is in position 1 and −1 is in position 3).', a > 0 ? `k = ${a} is positive: position 2 · ${a} = ${answer}.` : `k = ${minus(a)}: position 1 − 2 · (${minus(a)}) = ${answer}.`],
        };
      }
      case 'pairPosition': {
        const answer = pairPosition(a, b);
        const s = a + b;
        return {
          prompt: `Pairs of positive integers are listed by increasing a + b, and for equal sums by increasing a: ${pairsListText}. In which position does the pair (${a}, ${b}) appear?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`The pair has sum ${s}. The pairs with a smaller sum number 1 + 2 + … + ${s - 2} = ${((s - 2) * (s - 1)) / 2}.`, `Within the sum-${s} pairs, (${a}, ${b}) is number ${a} (the first coordinates go 1, 2, 3, …). So its position is ${((s - 2) * (s - 1)) / 2} + ${a} = ${answer}.`],
        };
      }
      case 'pairAt': {
        const [x, y] = pairAt(a);
        const s = x + y;
        return {
          prompt: `Pairs of positive integers are listed by increasing a + b, and for equal sums by increasing a: ${pairsListText}. Which pair is in position ${a}? (Answer as (a, b).)`,
          answerDisplay: `(${x}, ${y})`,
          check: (input) => {
            const got = typeof input === 'string' ? parsePair(input) : null;
            return !!got && got.length === 2 && got[0] === x && got[1] === y;
          },
          strategy,
          steps: [`The pairs with sum up to ${s - 1} number ${((s - 2) * (s - 1)) / 2}, and those with sum up to ${s} number ${(s * (s - 1)) / 2}, so position ${a} holds a pair with sum ${s}.`, `It is number ${a} − ${((s - 2) * (s - 1)) / 2} = ${x} among the sum-${s} pairs, so a = ${x} and b = ${s} − ${x} = ${y}.`],
        };
      }
      default: {
        const answer = diagonalFlip(strings);
        return {
          prompt: `Here is a list of binary strings of length ${strings.length}: ${strings.map((s, i) => `s${i + 1} = ${s}`).join(', ')}. Use the diagonal argument: build the string whose i-th digit is the opposite of the i-th digit of the i-th string (swap 0 and 1). What string do you get?`,
          answerDisplay: answer,
          check: (input) => typeof input === 'string' && input.replace(/[^01]/g, '') === answer && input.replace(/[01\s,]/g, '') === '',
          strategy,
          steps: [`The diagonal digits are ${strings.map((s, i) => s[i]).join(' ')} (the first digit of s1, the second of s2, and so on).`, `Swapping each gives ${answer}. It differs from every s_i in position i, so it is not on the list.`],
        };
      }
    }
  },
});

export const generators: ProblemGeneratorModule[] = [countability, setSizes, enumerations];

export const _internal = { parsePair };
