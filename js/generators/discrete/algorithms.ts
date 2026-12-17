// Discrete Mathematics, chapter 3: algorithms and the growth of functions (big-O claims, witnesses,
// counting loop iterations, tracing searches and sorts, and running-time estimates).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'algorithms';

const yesNo = (value: boolean): string => (value ? 'Yes' : 'No');
const SUPERSCRIPT = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const power = (d: number): string => (d === 0 ? '' : d === 1 ? 'n' : `n${String(d).split('').map((c) => SUPERSCRIPT[Number(c)]).join('')}`);

/** A polynomial in n from its coefficients, highest power first. */
export function polyText(coefs: readonly number[]): string {
  const top = coefs.length - 1;
  let text = '';
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const d = top - i;
    const mag = Math.abs(c);
    const body = d === 0 ? String(mag) : `${mag === 1 ? '' : mag}${power(d)}`;
    text += text === '' ? `${c < 0 ? '−' : ''}${body}` : ` ${c < 0 ? '−' : '+'} ${body}`;
  });
  return text === '' ? '0' : text;
}

// --- Comparing growth rates ----------------------------------------------------------------------------------------------------

/** Standard growth rates, slowest first; the index is the rank. */
export const BASES = ['1', 'log n', '√n', 'n', 'n log n', 'n²', 'n² log n', 'n³', '2ⁿ', 'n!'];

const termText = (coef: number, base: number): string => {
  const b = BASES[base];
  if (base === 0) return String(coef);
  if (base === 1) return coef === 1 ? b : `${coef} ${b}`;
  if (coef === 1) return b;
  return base >= 8 ? `${coef}·${b}` : `${coef}${b}`;
};

interface GrowthMeta extends Record<string, unknown> {
  terms: [number, number][];
  target: number;
  targetCoef: number;
}

const GROWTH_STRATEGY = [
  'f(n) = O(g(n)) means f is eventually no bigger than a constant multiple of g. Constants and lower-order terms do not matter: only the fastest-growing term of f counts.',
  'The standard ladder, slowest to fastest: 1, log n, √n, n, n log n, n², n² log n, n³, 2ⁿ, n!. For a sum, keep the highest rung. f = O(g) exactly when f sits on the same rung as g or a lower one.',
];

const growthComparison = makeGenerator<GrowthMeta>({
  topic: TOPIC,
  id: 'growthComparison',
  label: 'Big-O: Comparing Growth Rates',
  description: 'Decide whether f(n) = O(g(n)) by finding the fastest-growing term and comparing it with g.',
  makeMeta(level, rng) {
    const coef = (): number => randomInt(rng, 1, 9);
    const pickBases = (pool: number[], count: number): number[] => shuffle(rng, pool).slice(0, count);
    if (level === 'easy') {
      const [f, g] = pickBases([0, 1, 3, 5, 7, 8], 2);
      return { terms: [[coef(), f]], target: g, targetCoef: 1 };
    }
    if (level === 'medium') {
      const bases = pickBases([0, 1, 2, 3, 4, 5, 7, 8], 3);
      const [g] = pickBases([1, 3, 4, 5, 7, 8], 1);
      return { terms: bases.sort((a, b) => b - a).map((b): [number, number] => [coef(), b]), target: g, targetCoef: 1 };
    }
    const bases = pickBases([2, 3, 4, 5, 6, 7, 8, 9], 2);
    const f = bases.sort((a, b) => b - a);
    const adjacent = rng() < 0.6;
    const top = f[0];
    const g = adjacent ? Math.max(0, Math.min(9, top + randomChoice(rng, [-1, 0, 1]))) : randomInt(rng, 0, 9);
    return { terms: f.map((b): [number, number] => [coef(), b]), target: g, targetCoef: randomInt(rng, 2, 9) };
  },
  build({ terms, target, targetCoef }) {
    const rank = Math.max(...terms.map(([, b]) => b));
    const answer = rank <= target;
    const fText = terms.map(([c, b]) => termText(c, b)).join(' + ');
    const gText = termText(targetCoef, target);
    return {
      prompt: `For f(n) = ${fText}, is f(n) = O(${gText})? (Yes or No)`,
      answerDisplay: yesNo(answer),
      check: booleanCheckAnswer(answer),
      strategy: GROWTH_STRATEGY,
      steps: [
        `The fastest-growing term of f is ${BASES[rank]}, so f grows like ${BASES[rank]}.`,
        ...(gText === BASES[target] ? [] : [`O(${gText}) is the same class as O(${BASES[target]}), since constants do not matter.`]),
        answer ? `${BASES[rank]} is at or below ${BASES[target]} on the ladder (…, n, n log n, n², n² log n, n³, 2ⁿ, n!), so f = O(${BASES[target]}): Yes.` : `${BASES[rank]} grows faster than ${BASES[target]}, so no constant multiple of ${BASES[target]} can stay above f: No.`,
      ],
    };
  },
});

// --- Witnesses and crossover points ------------------------------------------------------------------------------------------------

/** The least n0 ≥ 1 such that a·n + b ≤ n² for every n ≥ n0 (checked up to a safe bound). */
export function linearBelowSquare(a: number, b: number): number {
  let last = 0;
  for (let n = 1; n <= 400; n++) if (a * n + b > n * n) last = n;
  return last + 1;
}

/** The least n0 ≥ 1 such that n^k ≤ 2^n for every n ≥ n0. */
export function polyBelowExponential(k: number): number {
  let last = 0;
  for (let n = 1; n <= 80; n++) if (BigInt(n) ** BigInt(k) > 2n ** BigInt(n)) last = n;
  return last + 1;
}

interface WitnessMeta extends Record<string, unknown> {
  kind: 'degree' | 'constant' | 'product' | 'linearSquare' | 'exponential';
  coefs: number[];
  other: number[];
  k: number;
}

const WITNESS_STRATEGY = [
  'f(n) = O(n^d) when f(n) ≤ C·n^d for all n ≥ n₀. A polynomial is O of its highest power of n: lower terms never matter in the long run, and negative terms only help.',
  'If every coefficient is positive, then for n ≥ 1 each n^j is at most n^d, so f(n) ≤ (sum of coefficients)·n^d. That sum is the smallest C that works for all n ≥ 1, since n = 1 gives f(1) = the sum.',
  'To find where one function permanently overtakes another, compare values for small n and find the last n where the inequality fails; the answer is the next integer. Exponentials such as 2ⁿ eventually beat every polynomial, but only after a crossover.',
];

const bigOWitness = makeGenerator<WitnessMeta>({
  topic: TOPIC,
  id: 'bigOWitness',
  label: 'Big-O Witnesses and Crossovers',
  description: 'Find the degree of a polynomial, the smallest constant C for a big-O bound, or the point after which one function stays below another.',
  makeMeta(level, rng) {
    const none = { coefs: [] as number[], other: [] as number[], k: 0 };
    if (level === 'easy') {
      const d = randomInt(rng, 2, 5);
      const coefs = Array.from({ length: d + 1 }, (_, i) => (i === 0 ? randomInt(rng, 1, 9) : randomInt(rng, -9, 9)));
      return { ...none, kind: 'degree', coefs };
    }
    if (level === 'medium') {
      const d = randomInt(rng, 2, 3);
      return { ...none, kind: 'constant', coefs: Array.from({ length: d + 1 }, () => randomInt(rng, 1, 9)) };
    }
    const roll = rng();
    if (roll < 0.25) {
      const p = randomInt(rng, 1, 3);
      const q = randomInt(rng, 1, 3);
      const poly = (d: number): number[] => Array.from({ length: d + 1 }, (_, i) => (i === 0 ? randomInt(rng, 1, 5) : randomInt(rng, 0, 6)));
      return { ...none, kind: 'product', coefs: poly(p), other: poly(q) };
    }
    if (roll < 0.65) return { ...none, kind: 'linearSquare', coefs: [randomInt(rng, 2, 12), randomInt(rng, 1, 40)] };
    return { ...none, kind: 'exponential', k: randomInt(rng, 2, 4) };
  },
  build({ kind, coefs, other, k }) {
    const strategy = WITNESS_STRATEGY;
    switch (kind) {
      case 'degree': {
        const d = coefs.length - 1;
        return {
          prompt: `f(n) = ${polyText(coefs)} is O(n^k) for some smallest whole number k. What is k?`,
          answerDisplay: String(d),
          check: integerCheckAnswer(d),
          strategy,
          steps: [`The highest power of n with a nonzero coefficient is n^${d}, with coefficient ${coefs[0]}.`, `So f(n) is O(n^${d}), and no smaller power works. k = ${d}.`],
        };
      }
      case 'constant': {
        const d = coefs.length - 1;
        const sum = coefs.reduce((s, c) => s + c, 0);
        return {
          prompt: `f(n) = ${polyText(coefs)}. What is the smallest whole number C such that f(n) ≤ C·${power(d)} for every n ≥ 1?`,
          answerDisplay: String(sum),
          check: integerCheckAnswer(sum),
          strategy,
          steps: [`For n ≥ 1 each power n^j with j ≤ ${d} is at most ${power(d)}, so f(n) ≤ (${coefs.join(' + ')})·${power(d)} = ${sum}·${power(d)}.`, `At n = 1, f(1) = ${sum} = ${sum}·1, so no smaller C can work. C = ${sum}.`],
        };
      }
      case 'product': {
        const p = coefs.length - 1;
        const q = other.length - 1;
        return {
          prompt: `f(n) = (${polyText(coefs)})(${polyText(other)}) is O(n^k) for some smallest whole number k. What is k?`,
          answerDisplay: String(p + q),
          check: integerCheckAnswer(p + q),
          strategy,
          steps: [`The first factor has degree ${p} and the second has degree ${q}.`, `Multiplying, the highest power is n^${p} · n^${q} = n^${p + q}, so k = ${p + q}.`],
        };
      }
      case 'linearSquare': {
        const [a, b] = coefs;
        const n0 = linearBelowSquare(a, b);
        return {
          prompt: `What is the smallest positive integer n₀ such that ${polyText([a, b])} ≤ n² for every n ≥ n₀?`,
          answerDisplay: String(n0),
          check: integerCheckAnswer(n0),
          strategy,
          steps: [`Compare ${polyText([a, b])} with n². At n = ${n0 - 1}: ${a * (n0 - 1) + b} versus ${(n0 - 1) ** 2}, so the inequality fails.`, `At n = ${n0}: ${a * n0 + b} ≤ ${n0 * n0}, and n² pulls further ahead from there on. n₀ = ${n0}.`],
        };
      }
      default: {
        const n0 = polyBelowExponential(k);
        const last = n0 - 1;
        return {
          prompt: `What is the smallest positive integer n₀ such that n${SUPERSCRIPT[k]} ≤ 2ⁿ for every n ≥ n₀?`,
          answerDisplay: String(n0),
          check: integerCheckAnswer(n0),
          strategy,
          steps: [`Compare values: at n = ${last}, n${SUPERSCRIPT[k]} = ${last ** k} is larger than 2^${last} = ${2 ** last}, so the inequality fails.`, `At n = ${n0}, n${SUPERSCRIPT[k]} = ${n0 ** k} ≤ ${2 ** n0} = 2^${n0}, and it holds for every larger n. n₀ = ${n0}.`],
        };
      }
    }
  },
});

// --- Counting loop iterations -------------------------------------------------------------------------------------------------------

export type LoopKind = 'step' | 'nested' | 'triangular' | 'doubling' | 'triple' | 'logNested';

const floorLog2 = (n: number): number => {
  let t = 0;
  while (2 ** (t + 1) <= n) t++;
  return t;
};
const ceilLog2 = (n: number): number => {
  let t = 0;
  while (2 ** t < n) t++;
  return t;
};

/** The number of times the innermost statement runs, from a closed form. */
export function loopCount(kind: LoopKind, n: number, k: number): number {
  switch (kind) {
    case 'step':
      return Math.floor((n - 1) / k) + 1;
    case 'nested':
      return n * k;
    case 'triangular':
      return k === 0 ? (n * (n + 1)) / 2 : (n * (n - 1)) / 2;
    case 'doubling':
      return floorLog2(n) + 1;
    case 'triple':
      return (n * (n + 1) * (n + 2)) / 6;
    default:
      return n * ceilLog2(n);
  }
}

interface LoopMeta extends Record<string, unknown> {
  kind: LoopKind;
  n: number;
  k: number;
}

const LOOP_STRATEGY = [
  'Count how many times the innermost statement runs. For a loop that runs from 1 to n, that is n times; with step k it is ⌊(n − 1)/k⌋ + 1.',
  'Nested loops multiply when the inner count does not depend on the outer variable. When the inner limit depends on the outer variable (for j from 1 to i), add up the inner counts: 1 + 2 + … + n = n(n + 1)/2.',
  'A variable that doubles each time (i = 1, 2, 4, 8, …) takes about log₂ n steps: it runs for ⌊log₂ n⌋ + 1 values while i ≤ n.',
];

const loopCounts = makeGenerator<LoopMeta>({
  topic: TOPIC,
  id: 'loopCounts',
  label: 'Counting Loop Iterations',
  description: 'Count how many times the innermost statement of loops runs, including nested, triangular and doubling loops.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      if (rng() < 0.5) return { kind: 'step', n: randomInt(rng, 10, 60), k: randomInt(rng, 2, 7) };
      return { kind: 'nested', n: randomInt(rng, 3, 15), k: randomInt(rng, 3, 12) };
    }
    if (level === 'medium') {
      if (rng() < 0.6) return { kind: 'triangular', n: randomInt(rng, 5, 40), k: randomInt(rng, 0, 1) };
      return { kind: 'doubling', n: randomInt(rng, 5, 5000), k: 0 };
    }
    if (rng() < 0.5) return { kind: 'triple', n: randomInt(rng, 3, 12), k: 0 };
    return { kind: 'logNested', n: randomInt(rng, 5, 300), k: 0 };
  },
  build({ kind, n, k }) {
    const strategy = LOOP_STRATEGY;
    const answer = loopCount(kind, n, k);
    const bump = 'x = x + 1';
    let code: string;
    let steps: string[];
    switch (kind) {
      case 'step':
        code = `for i = 1, 1 + ${k}, 1 + 2·${k}, … while i ≤ ${n}: ${bump}`;
        steps = [`i takes the values 1, ${1 + k}, ${1 + 2 * k}, … up to at most ${n}.`, `The number of values is ⌊(${n} − 1)/${k}⌋ + 1 = ${Math.floor((n - 1) / k)} + 1 = ${answer}.`];
        break;
      case 'nested':
        code = `for i from 1 to ${n}: for j from 1 to ${k}: ${bump}`;
        steps = [`The inner loop runs ${k} times for each of the ${n} values of i.`, `${n} · ${k} = ${answer}.`];
        break;
      case 'triangular':
        code = k === 0 ? `for i from 1 to ${n}: for j from 1 to i: ${bump}` : `for i from 1 to ${n}: for j from 1 to i − 1: ${bump}`;
        steps =
          k === 0
            ? [`For each i the inner loop runs i times, so the total is 1 + 2 + … + ${n}.`, `${n}(${n} + 1)/2 = ${answer}.`]
            : [`For each i the inner loop runs i − 1 times, so the total is 0 + 1 + … + ${n - 1}.`, `${n}(${n} − 1)/2 = ${answer}.`];
        break;
      case 'doubling':
        code = `i = 1; while i ≤ ${n}: ${bump}; i = 2i`;
        steps = [`i takes the values 1, 2, 4, 8, …, 2^t while 2^t ≤ ${n}.`, `The largest such t is ${floorLog2(n)} (2^${floorLog2(n)} = ${2 ** floorLog2(n)} ≤ ${n} < ${2 ** (floorLog2(n) + 1)}), so there are ${floorLog2(n)} + 1 = ${answer} values.`];
        break;
      case 'triple':
        code = `for i from 1 to ${n}: for j from 1 to i: for k from 1 to j: ${bump}`;
        steps = [`For fixed i and j the innermost loop runs j times. Summing over j = 1..i gives i(i + 1)/2.`, `Summing i(i + 1)/2 over i = 1..${n} gives ${n}(${n} + 1)(${n} + 2)/6 = ${answer}.`];
        break;
      default:
        code = `for i from 1 to ${n}: (j = 1; while j < ${n}: ${bump}; j = 2j)`;
        steps = [`For each i, j takes the values 1, 2, 4, … while j < ${n}. That is ${ceilLog2(n)} values (2^${ceilLog2(n) - 1} = ${2 ** (ceilLog2(n) - 1)} < ${n} ≤ ${2 ** ceilLog2(n)}).`, `Over ${n} values of i: ${n} · ${ceilLog2(n)} = ${answer}.`];
    }
    return {
      prompt: `How many times is the statement x = x + 1 executed by this loop?  ${code}`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy,
      steps,
    };
  },
});

// --- Tracing searches and sorts ------------------------------------------------------------------------------------------------------

/** Probes (positions, 1-based) a binary search makes while looking for the target in a sorted list. */
export function binarySearchProbes(list: readonly number[], target: number): { probes: number[]; found: boolean } {
  let lo = 1;
  let hi = list.length;
  const probes: number[] = [];
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    probes.push(mid);
    if (list[mid - 1] === target) return { probes, found: true };
    if (target < list[mid - 1]) hi = mid - 1;
    else lo = mid + 1;
  }
  return { probes, found: false };
}

export function bubbleSwaps(list: readonly number[]): { swaps: number; passes: string[] } {
  const a = [...list];
  let swaps = 0;
  const passes: string[] = [];
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = 0;
    for (let i = 0; i < end; i++) {
      if (a[i] > a[i + 1]) {
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
        swapped++;
      }
    }
    swaps += swapped;
    passes.push(`After pass ${a.length - end}: ${a.join(', ')} (${swapped} swap${swapped === 1 ? '' : 's'}).`);
    if (swapped === 0) break;
  }
  return { swaps, passes };
}

export function euclidDivisions(a: number, b: number): { count: number; lines: string[] } {
  const lines: string[] = [];
  let x = a;
  let y = b;
  while (y !== 0) {
    lines.push(`${x} = ${Math.floor(x / y)}·${y} + ${x % y}`);
    [x, y] = [y, x % y];
  }
  return { count: lines.length, lines };
}

interface TraceMeta extends Record<string, unknown> {
  kind: 'linear' | 'binary' | 'bubble' | 'euclid';
  list: number[];
  target: number;
  a: number;
  b: number;
}

const TRACE_STRATEGY = [
  'Linear search compares the target with each entry in turn: finding it at position p takes p comparisons, and a missing target takes n.',
  'Binary search on a sorted list probes the middle position ⌊(low + high)/2⌋, then keeps the lower or upper half. It needs at most ⌊log₂ n⌋ + 1 probes.',
  'Bubble sort repeatedly swaps adjacent out-of-order entries; the total number of swaps equals the number of inversions (pairs in the wrong order). The Euclidean algorithm replaces (a, b) by (b, a mod b) until the remainder is 0, and the number of divisions is its running cost.',
];

const algorithmTrace = makeGenerator<TraceMeta>({
  topic: TOPIC,
  id: 'algorithmTrace',
  label: 'Tracing Searches, Sorts and Euclid',
  description: 'Count the comparisons of linear and binary search, the swaps of bubble sort, and the divisions of the Euclidean algorithm.',
  makeMeta(level, rng) {
    const distinct = (count: number, max: number): number[] => shuffle(rng, Array.from({ length: max }, (_, i) => i + 1)).slice(0, count);
    const none = { list: [] as number[], target: 0, a: 0, b: 0 };
    const targetFor = (list: number[], max: number): number => {
      if (rng() < 0.7) return randomChoice(rng, list);
      const missing = Array.from({ length: max }, (_, i) => i + 1).filter((v) => !list.includes(v));
      return randomChoice(rng, missing);
    };
    if (level === 'easy') {
      if (rng() < 0.5) {
        const list = distinct(randomInt(rng, 6, 9), 40);
        return { ...none, kind: 'linear', list, target: rng() < 0.8 ? randomChoice(rng, list) : 41 };
      }
      return { ...none, kind: 'bubble', list: distinct(randomInt(rng, 4, 5), 9) };
    }
    if (level === 'medium') {
      if (rng() < 0.6) {
        const list = distinct(randomInt(rng, 8, 15), 60).sort((p, q) => p - q);
        return { ...none, kind: 'binary', list, target: targetFor(list, 60) };
      }
      const b = randomInt(rng, 20, 120);
      return { ...none, kind: 'euclid', a: b + randomInt(rng, 30, 400), b };
    }
    if (rng() < 0.5) return { ...none, kind: 'bubble', list: distinct(randomInt(rng, 6, 8), 20) };
    const list = distinct(randomInt(rng, 12, 31), 99).sort((p, q) => p - q);
    return { ...none, kind: 'binary', list, target: targetFor(list, 99) };
  },
  build(meta) {
    const strategy = TRACE_STRATEGY;
    const { kind, list, target, a, b } = meta;
    if (kind === 'linear') {
      const at = list.indexOf(target);
      const answer = at === -1 ? list.length : at + 1;
      return {
        prompt: `A linear search looks for ${target} in the list ${list.join(', ')}, comparing the target with each entry from the left until it finds it or reaches the end. How many comparisons are made?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: at === -1 ? [`${target} is not in the list, so every entry is compared: ${list.length} comparisons.`] : [`${target} is at position ${at + 1}, so the search makes ${at + 1} comparison${at === 0 ? '' : 's'}, the last one successful.`],
      };
    }
    if (kind === 'binary') {
      const { probes, found } = binarySearchProbes(list, target);
      const shown = String(target);
      const lines = probes.map((p, i) => `Probe ${i + 1}: position ${p} holds ${list[p - 1]}${list[p - 1] === target ? ': found it.' : target < list[p - 1] ? `; ${shown} is smaller, so keep the lower half.` : `; ${shown} is larger, so keep the upper half.`}`);
      return {
        prompt: `A binary search for ${shown} runs on the sorted list ${list.join(', ')} (positions 1 to ${list.length}). It probes position ⌊(low + high)/2⌋ each time, starting with low = 1 and high = ${list.length}. How many entries does it probe?`,
        answerDisplay: String(probes.length),
        check: integerCheckAnswer(probes.length),
        strategy,
        steps: [...lines, found ? `Found after ${probes.length} probes.` : `The range empties after ${probes.length} probes, so the target is absent.`],
      };
    }
    if (kind === 'bubble') {
      const { swaps, passes } = bubbleSwaps(list);
      return {
        prompt: `Bubble sort (swap adjacent entries that are out of order, sweeping left to right, repeating until a sweep makes no swap) sorts the list ${list.join(', ')} into increasing order. How many swaps does it make in total?`,
        answerDisplay: String(swaps),
        check: integerCheckAnswer(swaps),
        strategy,
        steps: [...passes, `Total swaps: ${swaps} (this equals the number of inversions, the pairs that start out in the wrong order).`],
      };
    }
    const { count, lines } = euclidDivisions(a, b);
    return {
      prompt: `The Euclidean algorithm computes gcd(${a}, ${b}) by repeatedly dividing, replacing (x, y) with (y, x mod y) until the remainder is 0. How many divisions does it perform?`,
      answerDisplay: String(count),
      check: integerCheckAnswer(count),
      strategy,
      steps: [...lines, `That is ${count} divisions, ending with gcd = ${euclidGcd(a, b)}.`],
    };
  },
});

function euclidGcd(a: number, b: number): number {
  return b === 0 ? a : euclidGcd(b, a % b);
}

// --- Running-time estimates ----------------------------------------------------------------------------------------------------------------

const COSTS = ['n', 'n²', 'n³', '2ⁿ', 'n!'];

export function cost(kind: number, n: number): bigint {
  const big = BigInt(n);
  switch (kind) {
    case 0:
      return big;
    case 1:
      return big * big;
    case 2:
      return big * big * big;
    case 3:
      return 2n ** big;
    default: {
      let result = 1n;
      for (let i = 2n; i <= big; i++) result *= i;
      return result;
    }
  }
}

/** The largest n whose cost is at most the budget. */
export function largestInput(kind: number, budget: bigint): number {
  let lo = 1;
  let hi = kind <= 2 ? Number(budget) + 1 : 200;
  if (cost(kind, lo) > budget) return 0;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (cost(kind, mid) <= budget) lo = mid;
    else hi = mid;
  }
  return lo;
}

interface TimeMeta extends Record<string, unknown> {
  kind: 'factor' | 'largest';
  cost: number;
  a: number;
  b: number;
}

const TIME_STRATEGY = [
  'If an algorithm takes c·n^k steps, multiplying the input size by r multiplies the time by r^k. For 2ⁿ, adding d to n multiplies the time by 2^d. For n!, going from n to n + 1 multiplies the time by n + 1.',
  'To find the largest input that fits a step budget, find the largest n with f(n) ≤ budget: take the k-th root for n^k, the base-2 logarithm for 2ⁿ, and try successive values for n!.',
];

const runningTime = makeGenerator<TimeMeta>({
  topic: TOPIC,
  id: 'runningTime',
  label: 'Running-Time Estimates',
  description: 'How running time scales when the input grows, and the largest input that fits within a step budget.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const c = randomInt(rng, 0, 2);
      return { kind: 'factor', cost: c, a: randomInt(rng, 2, 6), b: 0 };
    }
    if (level === 'medium') {
      if (rng() < 0.5) return { kind: 'factor', cost: randomChoice(rng, [3, 4]), a: randomInt(rng, 5, 30), b: randomInt(rng, 1, 10) };
      const c = randomInt(rng, 0, 2);
      return { kind: 'largest', cost: c, a: c === 0 ? randomInt(rng, 3, 9) : randomInt(rng, 4, 12), b: 0 };
    }
    const c = randomInt(rng, 3, 4);
    return { kind: 'largest', cost: c, a: randomInt(rng, 6, c === 3 ? 18 : 30), b: 0 };
  },
  build({ kind, cost: c, a, b }) {
    const strategy = TIME_STRATEGY;
    if (kind === 'factor') {
      let answer: number;
      let prompt: string;
      let steps: string[];
      if (c <= 2) {
        answer = a ** (c + 1);
        prompt = `An algorithm takes ${COSTS[c]} steps on an input of size n. By what factor does the running time grow when the input size is multiplied by ${a}?`;
        steps = [`With cost n^${c + 1}, replacing n by ${a}n gives (${a}n)^${c + 1} = ${a}^${c + 1}·n^${c + 1}.`, `The factor is ${a}^${c + 1} = ${answer}.`];
      } else if (c === 3) {
        answer = 2 ** b;
        prompt = `An algorithm takes 2ⁿ steps on an input of size n. By what factor does the running time grow when n increases from ${a} to ${a + b}?`;
        steps = [`2^${a + b} / 2^${a} = 2^${b} = ${answer}.`];
      } else {
        answer = a + 1;
        prompt = `An algorithm takes n! steps on an input of size n. By what factor does the running time grow when n increases from ${a} to ${a + 1}?`;
        steps = [`(${a + 1})! / ${a}! = ${a + 1}.`];
      }
      return { prompt, answerDisplay: String(answer), check: integerCheckAnswer(answer), strategy, steps };
    }
    const exponent = c === 3 ? Math.min(a, 30) : a;
    const budget = c <= 2 ? 10n ** BigInt(a) : c === 3 ? 2n ** BigInt(exponent) * BigInt(randomBudgetFactor(a)) : BigInt(cost(4, a)) + BigInt(a);
    const best = largestInput(c, budget);
    const budgetText = c <= 2 ? `10^${a}` : budget.toString();
    return {
      prompt: `An algorithm takes ${COSTS[c]} steps on an input of size n. What is the largest n it can handle using at most ${budgetText} steps?`,
      answerDisplay: String(best),
      check: integerCheckAnswer(best),
      strategy,
      steps: [`We need the largest n with ${COSTS[c]} ≤ ${budgetText}.`, `n = ${best} costs ${cost(c, best)} steps, which fits, while n = ${best + 1} costs ${cost(c, best + 1)}, which does not.`, `So the largest input is n = ${best}.`],
    };
  },
});

/** A small factor that depends only on the exponent, keeping 2ⁿ budgets deterministic from meta. */
function randomBudgetFactor(a: number): number {
  return 1 + (a % 3);
}

export const generators: ProblemGeneratorModule[] = [growthComparison, bigOWitness, loopCounts, algorithmTrace, runningTime];

export const _internal = { BASES, polyText, cost, COSTS };
