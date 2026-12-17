// Discrete Mathematics, batch 2: numeric extras across sets, functions, sequences, matrices, counting,
// probability and recurrences. Every answer is an integer or an exact fraction.
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { integerCheckAnswer, rationalCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';
import type { Built } from './relations.ts';

export const minus = (n: number): string => (n < 0 ? `−${-n}` : String(n));
const par = (n: number): string => (n < 0 ? `(−${-n})` : String(n));
export const gcdOf = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdOf(b, a % b));
export const choose = (n: number, k: number): number => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
};
const factorialOf = (n: number): number => (n <= 1 ? 1 : n * factorialOf(n - 1));
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number): string => String(n).split('').map((d) => SUB[Number(d)]).join('');

export type Frac = [number, number];
export const frac = (n: number, d: number): Frac => {
  const g = gcdOf(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
};
const fracAdd = (x: Frac, y: Frac): Frac => frac(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const fracMul = (x: Frac, y: Frac): Frac => frac(x[0] * y[0], x[1] * y[1]);
const fracText = ([n, d]: Frac): string => (d === 1 ? minus(n) : `${minus(n)}/${d}`);
/** n/d, followed by “ = reduced” only when the fraction reduces. */
const ratioText = (n: number, d: number): string => (frac(n, d)[1] === d ? `${n}/${d}` : `${n}/${d} = ${fracText(frac(n, d))}`);

function intBuilt(prompt: string, answer: number, strategy: string[], steps: string[]): Built {
  return { prompt, answerDisplay: minus(answer), check: integerCheckAnswer(answer), strategy, steps };
}
function fracBuilt(prompt: string, answer: Frac, strategy: string[], steps: string[], percent = false): Built {
  const hint = ' Give your answer as an integer or a fraction such as 3/8.';
  return { prompt: prompt + hint, answerDisplay: fracText(answer), check: rationalCheckAnswer(answer[0], answer[1], { percent }), strategy, steps };
}

// ============================ SETS ==========================================================================================

// --- Indexed families --------------------------------------------------------------------------------------------------------------

interface FamilyMeta extends Record<string, unknown> {
  kind: 'interval' | 'multiples';
  op: 'union' | 'intersection';
  n: number;
  w: number;
  ms: number[];
  N: number;
}

export function familySets(meta: { kind: string; n: number; w: number; ms: number[]; N: number }): number[][] {
  if (meta.kind === 'interval') return Array.from({ length: meta.n }, (_, i) => Array.from({ length: meta.w + 1 }, (_, j) => i + 1 + j));
  return meta.ms.map((m) => Array.from({ length: Math.floor(meta.N / m) }, (_, j) => (j + 1) * m));
}
export function combineFamily(sets: number[][], op: string): number[] {
  const all = [...new Set(sets.flat())].sort((a, b) => a - b);
  return all.filter((x) => (op === 'union' ? sets.some((s) => s.includes(x)) : sets.every((s) => s.includes(x))));
}

export const indexedFamilies = makeGenerator<FamilyMeta>({
  topic: 'sets',
  id: 'indexedFamilies',
  label: 'Indexed Families of Sets',
  description: 'Size of a generalized union or intersection of sets Aᵢ.',
  makeMeta(level, rng) {
    const op = randomChoice(rng, ['union', 'intersection'] as const);
    if (level === 'easy') return { kind: 'interval', op, n: randomInt(rng, 3, 5), w: randomInt(rng, 2, 4), ms: [], N: 0 };
    const pool = [2, 3, 4, 5, 6, 7, 9, 10];
    let ms: number[];
    do ms = shuffle(rng, pool).slice(0, level === 'medium' ? 2 : 3).sort((a, b) => a - b);
    while (ms.some((x, i) => ms.some((y, j) => i !== j && y % x === 0)));
    return { kind: 'multiples', op, n: 0, w: 0, ms, N: randomInt(rng, 20, 40) };
  },
  build(meta) {
    const sets = familySets(meta);
    const result = combineFamily(sets, meta.op);
    const symbol = meta.op === 'union' ? '⋃' : '⋂';
    const word = meta.op === 'union' ? 'union' : 'intersection';
    if (meta.kind === 'interval') {
      return intBuilt(
        `For each positive integer i let Aᵢ = {i, i + 1, …, i + ${meta.w}}. How many elements are in ${symbol} Aᵢ over i = 1, …, ${meta.n}?`,
        result.length,
        [`The ${word} ${symbol} Aᵢ contains x exactly when x is in ${meta.op === 'union' ? 'at least one' : 'every'} Aᵢ. List the sets and read it off.`],
        [...sets.map((s, i) => `A${sub(i + 1)} = {${s.join(', ')}}.`), `The ${word} is {${result.join(', ')}}, which has ${result.length} elements.`],
      );
    }
    const names = meta.ms.map((m) => `A${sub(m)}`).join(meta.op === 'union' ? ' ∪ ' : ' ∩ ');
    const lcm = meta.ms.reduce((a, b) => (a * b) / gcdOf(a, b), 1);
    return intBuilt(
      `Let Aₘ be the set of multiples of m in {1, …, ${meta.N}}. How many elements are in ${names}?`,
      result.length,
      meta.op === 'union'
        ? ['Count the numbers that are a multiple of at least one m, using inclusion–exclusion, or list them.']
        : ['A number is in every Aₘ exactly when it is a multiple of all the m, that is, a multiple of their lcm.'],
      meta.op === 'union'
        ? [...sets.map((s, i) => `A${sub(meta.ms[i])} has ${s.length} elements.`), `Taking the union and removing repeats leaves ${result.length} elements.`]
        : [`The lcm of ${meta.ms.join(', ')} is ${lcm}.`, `The multiples of ${lcm} up to ${meta.N} are ${result.length === 0 ? 'none' : result.join(', ')}, so there are ${result.length}.`],
    );
  },
});

// --- Multisets ----------------------------------------------------------------------------------------------------------------------

const LETTERS = ['a', 'b', 'c', 'd'];
interface MultisetMeta extends Record<string, unknown> {
  a: number[];
  b: number[];
  op: 'union' | 'intersection' | 'sum' | 'difference';
}
export function multisetResult(a: number[], b: number[], op: string): number[] {
  return a.map((x, i) => (op === 'union' ? Math.max(x, b[i]) : op === 'intersection' ? Math.min(x, b[i]) : op === 'sum' ? x + b[i] : Math.max(0, x - b[i])));
}
const msText = (m: number[]): string => `{${m.flatMap((count, i) => Array<string>(count).fill(LETTERS[i])).join(', ') || ' '}}`;

export const multisets = makeGenerator<MultisetMeta>({
  topic: 'sets',
  id: 'multisets',
  label: 'Multisets',
  description: 'Cardinality of the union, intersection, sum and difference of multisets.',
  makeMeta(level, rng) {
    const ops = level === 'easy' ? (['union', 'sum'] as const) : level === 'medium' ? (['union', 'intersection', 'sum'] as const) : (['intersection', 'difference', 'sum', 'union'] as const);
    const make = () => Array.from({ length: 4 }, () => randomInt(rng, 0, level === 'easy' ? 2 : 3));
    return { a: make(), b: make(), op: randomChoice(rng, ops) };
  },
  build({ a, b, op }) {
    const r = multisetResult(a, b, op);
    const total = r.reduce((x, y) => x + y, 0);
    const rule = { union: 'the larger multiplicity', intersection: 'the smaller multiplicity', sum: 'the sum of the multiplicities', difference: 'the multiplicity in A minus the multiplicity in B, or 0 if that is negative' }[op];
    const sym = { union: 'A ∪ B', intersection: 'A ∩ B', sum: 'A + B', difference: 'A − B' }[op];
    return intBuilt(
      `In a multiset, an element can occur several times. Let A = ${msText(a)} and B = ${msText(b)}. How many elements (counting repeats) does ${sym} have?`,
      total,
      [`In ${sym} each element’s multiplicity is ${rule}. Add up the resulting multiplicities.`],
      [LETTERS.map((l, i) => `${l}: A has ${a[i]}, B has ${b[i]}, so ${sym} has ${r[i]}.`).join(' '), `The total is ${r.join(' + ')} = ${total}.`],
    );
  },
});

// ============================ FUNCTIONS =====================================================================================

interface GraphMeta extends Record<string, unknown> {
  kind: 'linear' | 'range' | 'pairs';
  a: number;
  b: number;
  n: number;
  m: number;
  pairs: Array<[number, number]>;
}

export const functionGraph = makeGenerator<GraphMeta>({
  topic: 'functions',
  id: 'functionGraph',
  label: 'The Graph of a Function',
  description: 'Points on a graph, the range read from the graph, and when a set of pairs is the graph of a function.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'linear', a: randomInt(rng, 2, 5), b: randomInt(rng, 1, 4), n: randomInt(rng, 6, 12), m: randomChoice(rng, [2, 3, 4]), pairs: [] };
    if (level === 'medium') return { kind: 'range', a: randomInt(rng, 1, 4), b: 0, n: 0, m: randomChoice(rng, [5, 6, 7, 8, 9, 10, 11]), pairs: [] };
    const all: Array<[number, number]> = [];
    for (let x = 1; x <= 4; x++) for (let y = 1; y <= 4; y++) all.push([x, y]);
    const pairs = shuffle(rng, all).slice(0, randomInt(rng, 6, 9)).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    return { kind: 'pairs', a: 0, b: 0, n: 0, m: 0, pairs };
  },
  build(meta) {
    if (meta.kind === 'linear') {
      const pts = Array.from({ length: meta.n + 1 }, (_, x): [number, number] => [x, meta.a * x + meta.b]);
      const hits = pts.filter(([, y]) => y % meta.m === 0);
      return intBuilt(
        `The graph of f(x) = ${meta.a}x + ${meta.b} on the domain {0, 1, …, ${meta.n}} is the set of pairs (x, f(x)). How many of these points have a y-coordinate divisible by ${meta.m}?`,
        hits.length,
        ['The graph is {(x, f(x)) : x in the domain}. Compute each point, then count those that meet the condition.'],
        [`The points are ${pts.map(([x, y]) => `(${x}, ${y})`).join(', ')}.`, hits.length === 0 ? 'None has a y-coordinate divisible by ' + meta.m + '.' : `The y-coordinates divisible by ${meta.m} are at ${hits.map(([x, y]) => `(${x}, ${y})`).join(', ')}: ${hits.length} points.`],
      );
    }
    if (meta.kind === 'range') {
      const ys = Array.from({ length: meta.m }, (_, x) => (x * x + meta.a) % meta.m);
      const distinct = [...new Set(ys)].sort((p, q) => p - q);
      return intBuilt(
        `Let f(x) = (x² + ${meta.a}) mod ${meta.m} on the domain {0, 1, …, ${meta.m - 1}}. How many different y-values appear in the graph of f (the size of its range)?`,
        distinct.length,
        ['The range is the set of y-values that appear in the graph. Compute f at each point and count the distinct values.'],
        [`The values f(0), f(1), … are ${ys.join(', ')}.`, `The distinct values are ${distinct.join(', ')}, so the range has ${distinct.length} elements.`],
      );
    }
    const xs = [...new Set(meta.pairs.map((p) => p[0]))];
    const remove = meta.pairs.length - xs.length;
    return intBuilt(
      `The set G = {${meta.pairs.map(([x, y]) => `(${x}, ${y})`).join(', ')}} is a subset of {1, 2, 3, 4} × {1, 2, 3, 4}. A graph of a function has at most one pair for each x. What is the smallest number of pairs you must delete from G so that what remains is the graph of a function?`,
      remove,
      ['In the graph of a function, each x appears in at most one pair. For each x with k pairs, k − 1 must go, and nothing else has to.'],
      [`The first coordinates that occur are ${xs.sort((p, q) => p - q).join(', ')}: ${xs.length} different values.`, `Keep one pair for each of them: ${xs.length} kept out of ${meta.pairs.length}, so ${remove} must be deleted.`],
    );
  },
});

// --- Partial functions ----------------------------------------------------------------------------------------------------------------

export interface PartialDef {
  text: string;
  at: (x: number) => number | null;
}
const isSquare = (x: number): boolean => x >= 0 && Number.isInteger(Math.sqrt(x));
export const PARTIAL_DEFS: PartialDef[] = [
  { text: '√x', at: (x) => (isSquare(x) ? Math.round(Math.sqrt(x)) : null) },
  { text: 'x/2', at: (x) => (x % 2 === 0 ? x / 2 : null) },
  { text: 'x/3', at: (x) => (x % 3 === 0 ? x / 3 : null) },
  { text: '12/(x − 2)', at: (x) => (x !== 2 && 12 % (x - 2) === 0 ? 12 / (x - 2) : null) },
  { text: '20/(x − 5)', at: (x) => (x !== 5 && 20 % (x - 5) === 0 ? 20 / (x - 5) : null) },
  { text: 'log₂ x', at: (x) => (x >= 1 && Number.isInteger(Math.log2(x)) ? Math.round(Math.log2(x)) : null) },
];
interface PartialMeta extends Record<string, unknown> {
  kind: 'single' | 'compose';
  f: number;
  g: number;
  N: number;
}
export function definedAt(meta: { kind: string; f: number; g: number }, x: number): boolean {
  const first = PARTIAL_DEFS[meta.f].at(x);
  if (first === null) return false;
  return meta.kind === 'single' ? true : PARTIAL_DEFS[meta.g].at(first) !== null;
}

export const partialFunctions = makeGenerator<PartialMeta>({
  topic: 'functions',
  id: 'partialFunctions',
  label: 'Partial Functions',
  description: 'Where a partial function (and a composition of two) is defined on a set of integers.',
  makeMeta(level, rng) {
    const N = randomInt(rng, 20, 40);
    if (level === 'easy') return { kind: 'single', f: randomChoice(rng, [0, 1, 2]), g: 0, N };
    if (level === 'medium') return { kind: 'single', f: randomChoice(rng, [3, 4, 5]), g: 0, N };
    const [f, g] = shuffle(rng, [0, 1, 2, 3, 4, 5]).slice(0, 2);
    return { kind: 'compose', f, g, N };
  },
  build(meta) {
    const xs = Array.from({ length: meta.N }, (_, i) => i + 1).filter((x) => definedAt(meta, x));
    const f = PARTIAL_DEFS[meta.f];
    const g = PARTIAL_DEFS[meta.g];
    const rule = ' A partial function has no value at an input when its formula does not give an integer there.';
    if (meta.kind === 'single') {
      return intBuilt(
        `Let f(x) = ${f.text}, a partial function from the integers to the integers.${rule} For how many x in {1, 2, …, ${meta.N}} is f(x) defined?`,
        xs.length,
        ['Test each x: the function is defined where the formula gives an integer.'],
        [`f is defined at ${xs.join(', ') || 'none of them'}.`, `That is ${xs.length} values.`],
      );
    }
    return intBuilt(
      `Let f(x) = ${f.text} and g(x) = ${g.text}, both partial functions from the integers to the integers.${rule} For how many x in {1, 2, …, ${meta.N}} is g(f(x)) defined?`,
      xs.length,
      ['g(f(x)) is defined only when f(x) is defined, and g is defined at that value f(x).'],
      [`Find where f is defined, then check g at each value f(x).`, `g(f(x)) is defined at x = ${xs.join(', ') || 'none'}: ${xs.length} values.`],
    );
  },
});

// ============================ SEQUENCES =====================================================================================

interface ShiftMeta extends Record<string, unknown> {
  mode: 'shift' | 'reverse';
  ask: 'lower' | 'upper' | 'constant';
  a: number;
  b: number;
  p: number;
  q: number;
  s: number;
}
export function shiftResult(m: { mode: string; a: number; b: number; p: number; q: number; s: number }) {
  if (m.mode === 'shift') return { lower: m.a + m.s, upper: m.b + m.s, coef: m.p, constant: m.q - m.p * m.s };
  return { lower: m.s - m.b, upper: m.s - m.a, coef: -m.p, constant: m.p * m.s + m.q };
}
const summandText = (p: number, q: number): string => `${p}k ${q < 0 ? '−' : '+'} ${Math.abs(q)}`;

export const indexShift = makeGenerator<ShiftMeta>({
  topic: 'sequences',
  id: 'indexShift',
  label: 'Shifting the Index of a Sum',
  description: 'New limits and summand after a change of index.',
  makeMeta(level, rng) {
    const p = randomInt(rng, 2, 5);
    let q = randomInt(rng, -5, 6);
    if (q === 0) q = 3;
    const a = randomInt(rng, 0, 4);
    const b = a + randomInt(rng, 4, 9);
    if (level === 'hard') return { mode: 'reverse', ask: randomChoice(rng, ['lower', 'upper', 'constant'] as const), a, b, p, q, s: randomInt(rng, 8, 15) };
    const s = randomChoice(rng, [-3, -2, -1, 1, 2, 3, 4]);
    return { mode: 'shift', ask: level === 'easy' ? randomChoice(rng, ['lower', 'upper'] as const) : 'constant', a, b, p, q, s };
  },
  build(meta) {
    const r = shiftResult(meta);
    const sub = meta.mode === 'shift' ? (meta.s > 0 ? `j = k + ${meta.s}` : `j = k − ${-meta.s}`) : `j = ${meta.s} − k`;
    const askText = { lower: 'the new lower limit', upper: 'the new upper limit', constant: 'the constant term c in the new summand pj + c' }[meta.ask];
    const answer = r[meta.ask];
    const back = meta.mode === 'shift' ? `k = j ${meta.s > 0 ? '−' : '+'} ${Math.abs(meta.s)}` : `k = ${meta.s} − j`;
    return intBuilt(
      `Rewrite the sum Σ (${summandText(meta.p, meta.q)}) for k = ${meta.a} to ${meta.b} using the substitution ${sub}, so that it becomes Σ (pj + c) for j = (new lower) to (new upper). What is ${askText}?`,
      answer,
      ['Change the limits by applying the substitution to them, and replace k in the summand by its expression in j. When the substitution is j = s − k the order flips: the old upper limit gives the new lower limit.'],
      [`Solving for k: ${back}.`, `Limits: k = ${meta.a} gives j = ${minus(meta.mode === 'shift' ? meta.a + meta.s : meta.s - meta.a)}, and k = ${meta.b} gives j = ${minus(meta.mode === 'shift' ? meta.b + meta.s : meta.s - meta.b)}. In increasing order the new limits are ${minus(r.lower)} to ${minus(r.upper)}.`, `The summand becomes ${minus(r.coef)}j ${r.constant < 0 ? '−' : '+'} ${Math.abs(r.constant)}.`],
    );
  },
});

interface ProductMeta extends Record<string, unknown> {
  kind: 'plain' | 'telescope' | 'squares';
  a: number;
  b: number;
}
export function productValue(m: { kind: string; a: number; b: number }): Frac {
  let value: Frac = [1, 1];
  for (let k = m.a; k <= m.b; k++) {
    const term: Frac = m.kind === 'plain' ? [k, 1] : m.kind === 'telescope' ? frac(k, k + 1) : frac(k * k - 1, k * k);
    value = fracMul(value, term);
  }
  return value;
}

export const productNotation = makeGenerator<ProductMeta>({
  topic: 'sequences',
  id: 'productNotation',
  label: 'Product Notation',
  description: 'Evaluate products written with Π, including telescoping products.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const a = randomInt(rng, 1, 3);
      return { kind: 'plain', a, b: a + randomInt(rng, 2, 4) };
    }
    if (level === 'medium') {
      const a = randomInt(rng, 1, 5);
      return { kind: 'telescope', a, b: a + randomInt(rng, 2, 6) };
    }
    return { kind: 'squares', a: 2, b: randomInt(rng, 3, 8) };
  },
  build(meta) {
    const v = productValue(meta);
    const term = meta.kind === 'plain' ? 'k' : meta.kind === 'telescope' ? 'k/(k + 1)' : '(k² − 1)/k²';
    const prompt = `Evaluate the product Π ${term} for k = ${meta.a} to ${meta.b}.`;
    if (meta.kind === 'plain') {
      return fracBuilt(prompt, v, ['Π means multiply the terms for k = a, …, b.'], [`The product is ${Array.from({ length: meta.b - meta.a + 1 }, (_, i) => meta.a + i).join(' × ')} = ${fracText(v)}.`]);
    }
    if (meta.kind === 'telescope') {
      return fracBuilt(prompt, v, ['Write out the terms: each numerator cancels the previous denominator (a telescoping product).'], [`The terms are ${Array.from({ length: meta.b - meta.a + 1 }, (_, i) => `${meta.a + i}/${meta.a + i + 1}`).join(' · ')}.`, `Everything cancels except the first numerator ${meta.a} and the last denominator ${meta.b + 1}, giving ${fracText(v)}${v[1] === meta.b + 1 ? '' : ' after reducing'}.`]);
    }
    return fracBuilt(prompt, v, ['Factor each term as (k − 1)(k + 1)/(k · k) and split the product into two telescoping products.'], [`(k² − 1)/k² = ((k − 1)/k) · ((k + 1)/k).`, `The product of (k − 1)/k for k = 2 to ${meta.b} is 1/${meta.b}, and the product of (k + 1)/k is (${meta.b} + 1)/2.`, `Multiplying: ${meta.b + 1}/(2 · ${meta.b}) = ${fracText(v)}.`]);
  },
});

interface HarmonicMeta extends Record<string, unknown> {
  a: number;
  b: number;
}
export function harmonicSum(a: number, b: number): Frac {
  let total: Frac = [0, 1];
  for (let k = a; k <= b; k++) total = fracAdd(total, [1, k]);
  return total;
}

export const harmonicNumbers = makeGenerator<HarmonicMeta>({
  topic: 'sequences',
  id: 'harmonicNumbers',
  label: 'Harmonic Numbers',
  description: 'Exact values of sums of reciprocals, such as the harmonic numbers Hₙ.',
  makeMeta(level, rng) {
    if (level === 'easy') return { a: 1, b: randomInt(rng, 2, 4) };
    if (level === 'medium') return { a: 1, b: randomInt(rng, 5, 7) };
    const a = randomInt(rng, 2, 4);
    return { a, b: a + randomInt(rng, 2, 4) };
  },
  build({ a, b }) {
    const v = harmonicSum(a, b);
    const terms = Array.from({ length: b - a + 1 }, (_, i) => `1/${a + i}`);
    const name = a === 1 ? `the harmonic number H${sub(b)} = ${b <= 3 ? Array.from({ length: b }, (_, i) => `1/${i + 1}`).join(' + ') : `1 + 1/2 + … + 1/${b}`}` : `Σ 1/k for k = ${a} to ${b}`;
    return fracBuilt(`Find ${name}, as an exact fraction.`, v, ['Add the reciprocals over a common denominator (the lcm of the denominators), then reduce.'], [`The terms are ${terms.join(' + ')}.`, `Their sum is ${fracText(v)}.`]);
  },
});

// ============================ MATRICES ======================================================================================

const VARS = ['x', 'y', 'z'];
export function equationText(row: number[], rhs: number): string {
  const parts = row.map((c, i) => ({ c, v: VARS[i] })).filter((t) => t.c !== 0);
  const text = parts.map((t, i) => `${i === 0 ? (t.c < 0 ? '−' : '') : t.c < 0 ? ' − ' : ' + '}${Math.abs(t.c) === 1 ? '' : Math.abs(t.c)}${t.v}`).join('');
  return `${text} = ${minus(rhs)}`;
}
const det2 = (a: number, b: number, c: number, d: number): number => a * d - b * c;
export function det3(m: number[][]): number {
  return m[0][0] * det2(m[1][1], m[1][2], m[2][1], m[2][2]) - m[0][1] * det2(m[1][0], m[1][2], m[2][0], m[2][2]) + m[0][2] * det2(m[1][0], m[1][1], m[2][0], m[2][1]);
}
export function rankOf(matrix: number[][]): number {
  const m: Frac[][] = matrix.map((row) => row.map((x): Frac => [x, 1]));
  let rank = 0;
  const cols = m[0].length;
  for (let c = 0; c < cols && rank < m.length; c++) {
    const pivot = m.findIndex((row, i) => i >= rank && row[c][0] !== 0);
    if (pivot < 0) continue;
    [m[rank], m[pivot]] = [m[pivot], m[rank]];
    for (let i = rank + 1; i < m.length; i++) {
      const factor = frac(m[i][c][0] * m[rank][c][1], m[i][c][1] * m[rank][c][0]);
      m[i] = m[i].map((entry, j) => fracAdd(entry, fracMul(frac(-factor[0], factor[1]), m[rank][j])));
    }
    rank++;
  }
  return rank;
}

interface GaussMeta extends Record<string, unknown> {
  kind: 'solve2' | 'solve3' | 'rank';
  A: number[][];
  sol: number[];
  ask: number;
}

function randomInvertible(rng: Rng, n: number): number[][] {
  for (;;) {
    const A = Array.from({ length: n }, () => Array.from({ length: n }, () => randomInt(rng, -3, 4)));
    const d = n === 2 ? det2(A[0][0], A[0][1], A[1][0], A[1][1]) : det3(A);
    if (d !== 0 && A.every((row) => row.some((x) => x !== 0))) return A;
  }
}

export const gaussianElimination = makeGenerator<GaussMeta>({
  topic: 'matrices',
  id: 'gaussianElimination',
  label: 'Gaussian Elimination',
  description: 'Solve linear systems by row reduction, and find the rank of a matrix.',
  makeMeta(level, rng) {
    if (level === 'hard') {
      const target = randomChoice(rng, [1, 2, 3]);
      let rows: number[][];
      for (;;) {
        const r1 = Array.from({ length: 4 }, () => randomInt(rng, -3, 4));
        const r2 = Array.from({ length: 4 }, () => randomInt(rng, -3, 4));
        const r3 = Array.from({ length: 4 }, () => randomInt(rng, -3, 4));
        const c1 = randomInt(rng, 2, 3), c2 = randomInt(rng, -2, -1);
        if (target === 1) rows = [r1, r1.map((x) => c1 * x), r1.map((x) => c2 * x)];
        else if (target === 2) rows = [r1, r2, r1.map((x, i) => c1 * x + c2 * r2[i])];
        else rows = [r1, r2, r3];
        if (rankOf(rows) === target) break;
      }
      return { kind: 'rank', A: shuffle(rng, rows), sol: [], ask: 0 };
    }
    const n = level === 'easy' ? 2 : 3;
    return { kind: n === 2 ? 'solve2' : 'solve3', A: randomInvertible(rng, n), sol: Array.from({ length: n }, () => randomInt(rng, -4, 5)), ask: randomInt(rng, 0, n - 1) };
  },
  build(meta) {
    if (meta.kind === 'rank') {
      const r = rankOf(meta.A);
      return intBuilt(
        `Row-reduce the matrix [${meta.A.map((row) => row.map(minus).join(' ')).join(' ; ')}] (rows separated by semicolons). What is its rank, the number of nonzero rows in row echelon form?`,
        r,
        ['Use row operations (swap rows, add a multiple of one row to another) to reach row echelon form. The rank is the number of nonzero rows left.'],
        [`After eliminating below each pivot, ${r} row${r === 1 ? ' remains' : 's remain'} nonzero.`, `The rank is ${r}.`],
      );
    }
    const n = meta.A.length;
    const b = meta.A.map((row) => row.reduce((s, c, j) => s + c * meta.sol[j], 0));
    const answer = meta.sol[meta.ask];
    const solution = meta.sol.map((v, i) => `${VARS[i]} = ${minus(v)}`).join(', ');
    return intBuilt(
      `Solve the system ${meta.A.map((row, i) => equationText(row, b[i])).join('; ')}. What is the value of ${VARS[meta.ask]}?`,
      answer,
      ['Write the augmented matrix, use row operations to make it triangular, then back-substitute.'],
      [`Eliminating variables with row operations leaves a triangular system.`, `Back-substitution gives ${solution}.`, `Check in the first equation: ${meta.A[0].map((c, j) => `${par(c)}·${par(meta.sol[j])}`).join(' + ')} = ${minus(b[0])}. So ${VARS[meta.ask]} = ${minus(answer)}.`].slice(0, n === 2 ? 3 : 3),
    );
  },
});

interface InvMeta extends Record<string, unknown> {
  kind: 'entry' | 'sum';
  m: [number, number, number, number];
  r: number;
  c: number;
}
export function inverseEntries(m: number[]): Frac[][] {
  const [a, b, c, d] = m;
  const det = a * d - b * c;
  return [[frac(d, det), frac(-b, det)], [frac(-c, det), frac(a, det)]];
}

export const inverse2x2 = makeGenerator<InvMeta>({
  topic: 'matrices',
  id: 'inverse2x2',
  label: 'Inverse of a 2×2 Matrix',
  description: 'Entries of the inverse of a 2×2 matrix, using the determinant and adjugate.',
  makeMeta(level, rng) {
    for (;;) {
      const lim = level === 'hard' ? 6 : 4;
      const m = Array.from({ length: 4 }, () => randomInt(rng, -lim, lim)) as [number, number, number, number];
      const det = m[0] * m[3] - m[1] * m[2];
      const ok = level === 'easy' ? Math.abs(det) === 1 : level === 'medium' ? Math.abs(det) >= 2 && Math.abs(det) <= 9 : Math.abs(det) >= 2;
      if (ok && m.some((x) => x !== 0)) return { kind: level === 'hard' ? 'sum' : 'entry', m, r: randomInt(rng, 0, 1), c: randomInt(rng, 0, 1) };
    }
  },
  build({ kind, m, r, c }) {
    const [a, b, cc, d] = m;
    const det = a * d - b * cc;
    const inv = inverseEntries(m);
    const matrix = `A = [${minus(a)} ${minus(b)} ; ${minus(cc)} ${minus(d)}]`;
    const strategy = ['For A = [a b ; c d] with determinant D = ad − bc ≠ 0, the inverse is (1/D)[d −b ; −c a].'];
    const steps = [`D = ${par(a)}·${par(d)} − ${par(b)}·${par(cc)} = ${minus(det)}.`, `A⁻¹ = (1/${par(det)}) [${minus(d)} ${minus(-b)} ; ${minus(-cc)} ${minus(a)}].`];
    if (kind === 'entry') {
      const where = `row ${r + 1}, column ${c + 1}`;
      return fracBuilt(`Let ${matrix}. Find the entry of A⁻¹ in ${where}.`, inv[r][c], strategy, [...steps, `The entry in ${where} is ${fracText(inv[r][c])}.`]);
    }
    const total = inv.flat().reduce((s, x) => fracAdd(s, x), [0, 1] as Frac);
    return fracBuilt(`Let ${matrix}. Find the sum of all four entries of A⁻¹.`, total, strategy, [...steps, `The entries are ${inv.flat().map(fracText).join(', ')}, and their sum is ${fracText(total)}.`]);
  },
});

interface WalkMeta extends Record<string, unknown> {
  kind: 'walks' | 'triangles';
  n: number;
  edges: Array<[number, number]>;
  u: number;
  v: number;
  k: number;
}
export function matrixPower(A: number[][], k: number): number[][] {
  const n = A.length;
  let result: number[][] = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
  for (let t = 0; t < k; t++) result = result.map((row) => A[0].map((_, j) => row.reduce((s, x, l) => s + x * A[l][j], 0)));
  return result;
}
export const adjacency = (n: number, edges: Array<[number, number]>): number[][] => {
  const A = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (const [x, y] of edges) {
    A[x - 1][y - 1] = 1;
    A[y - 1][x - 1] = 1;
  }
  return A;
};

export const adjacencyWalks = makeGenerator<WalkMeta>({
  topic: 'matrices',
  id: 'adjacencyWalks',
  label: 'Adjacency Matrices and Walks',
  description: 'Count walks of a given length (and triangles) using powers of the adjacency matrix.',
  makeMeta(level, rng) {
    const n = level === 'easy' ? 4 : 5;
    const all: Array<[number, number]> = [];
    for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) all.push([i, j]);
    const edges = shuffle(rng, all).slice(0, randomInt(rng, n, n + 2)).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const u = randomInt(rng, 1, n);
    const v = randomInt(rng, 1, n);
    return { kind: level === 'hard' ? 'triangles' : 'walks', n, edges, u, v, k: level === 'easy' ? 2 : 3 };
  },
  build({ kind, n, edges, u, v, k }) {
    const A = adjacency(n, edges);
    const graph = `an undirected graph on vertices 1, …, ${n} with edges ${edges.map(([x, y]) => `{${x},${y}}`).join(', ')}`;
    const strategy = ['If A is the adjacency matrix, the (i, j) entry of Aᵏ counts the walks of length k from vertex i to vertex j.'];
    const rows = (M: number[][]) => M.map((row) => `[${row.join(' ')}]`).join(' ');
    if (kind === 'walks') {
      const P = matrixPower(A, k);
      return intBuilt(`Consider ${graph}. How many walks of length ${k} are there from vertex ${u} to vertex ${v}? (A walk may revisit vertices and edges.)`, P[u - 1][v - 1], strategy, [`A = ${rows(A)}.`, `A${k === 2 ? '²' : '³'} = ${rows(P)}.`, `The entry in row ${u}, column ${v} is ${P[u - 1][v - 1]}.`]);
    }
    const P = matrixPower(A, 3);
    const trace = P.reduce((s, row, i) => s + row[i], 0);
    return intBuilt(`Consider ${graph}. How many triangles (sets of three mutually adjacent vertices) does it contain?`, trace / 6, ['The diagonal entry of A³ counts closed walks of length 3 at a vertex. Each triangle gives 6 such walks in total (3 starting vertices × 2 directions), so the number of triangles is trace(A³)/6.'], [`A = ${rows(A)}.`, `A³ = ${rows(P)}, whose diagonal sums to ${trace}.`, `Triangles = ${trace}/6 = ${trace / 6}.`]);
  },
});

// ============================ COUNTING ======================================================================================

interface RepMeta extends Record<string, unknown> {
  kind: 'strings' | 'multiset' | 'noAdjacent';
  n: number;
  r: number;
}
export function repetitionCount(kind: string, n: number, r: number): number {
  if (kind === 'strings') return n ** r;
  if (kind === 'multiset') return choose(n + r - 1, r);
  return n * (n - 1) ** (r - 1);
}
export const countingRepetition = makeGenerator<RepMeta>({
  topic: 'counting',
  id: 'repetition',
  label: 'Counting with Repetition',
  description: 'Strings with repeats allowed, unordered selections with repeats, and strings with no two equal neighbours.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'strings', n: randomInt(rng, 3, 6), r: randomInt(rng, 2, 4) };
    if (level === 'medium') return { kind: 'multiset', n: randomInt(rng, 3, 6), r: randomInt(rng, 3, 6) };
    return { kind: 'noAdjacent', n: randomInt(rng, 3, 5), r: randomInt(rng, 3, 6) };
  },
  build({ kind, n, r }) {
    const answer = repetitionCount(kind, n, r);
    if (kind === 'strings') {
      return intBuilt(`How many strings of length ${r} can be formed from an alphabet of ${n} symbols if symbols may repeat?`, answer, ['Each of the r positions can hold any of the n symbols independently, so by the product rule there are nʳ strings.'], [`${Array(r).fill(n).join(' × ')} = ${n}^${r} = ${answer}.`]);
    }
    if (kind === 'multiset') {
      return intBuilt(`A shop sells ${n} kinds of bagel, with plenty of each. In how many ways can you choose ${r} bagels? (Only how many of each kind matters, not the order.)`, answer, ['Choosing r items from n kinds with repetition and no order is the number of multisets: C(n + r − 1, r) (stars and bars).'], [`C(${n} + ${r} − 1, ${r}) = C(${n + r - 1}, ${r}) = ${answer}.`]);
    }
    return intBuilt(`How many strings of length ${r} over ${n} symbols have no two equal symbols next to each other?`, answer, ['The first symbol can be any of n. Each later symbol can be anything except the one before it: n − 1 choices.'], [`${n} × ${Array(r - 1).fill(n - 1).join(' × ')} = ${n} × ${n - 1}^${r - 1} = ${answer}.`]);
  },
});

interface DerangeMeta extends Record<string, unknown> {
  kind: 'count' | 'fixed' | 'probability';
  n: number;
  k: number;
}
export function derangements(n: number): number {
  let d0 = 1, d1 = 0;
  if (n === 0) return 1;
  for (let i = 2; i <= n; i++) [d0, d1] = [d1, (i - 1) * (d0 + d1)];
  return d1;
}
export const derangementCounts = makeGenerator<DerangeMeta>({
  topic: 'counting',
  id: 'derangements',
  label: 'Derangements',
  description: 'Permutations with no fixed point, with exactly k fixed points, and the hat-check probability.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'count', n: randomInt(rng, 3, 6), k: 0 };
    if (level === 'medium') return { kind: 'fixed', n: randomInt(rng, 5, 7), k: randomInt(rng, 1, 3) };
    return { kind: 'probability', n: randomInt(rng, 4, 7), k: 0 };
  },
  build({ kind, n, k }) {
    const D = derangements(n);
    const formula = ['The derangement number is Dₙ = n! (1 − 1/1! + 1/2! − … ± 1/n!), or use Dₙ = (n − 1)(Dₙ₋₁ + Dₙ₋₂) with D₁ = 0 and D₂ = 1.'];
    const table = `D₁ = 0, D₂ = 1, D₃ = 2, D₄ = 9, D₅ = 44, D₆ = 265, D₇ = 1854`;
    if (kind === 'count') return intBuilt(`A derangement of n objects is a permutation in which no object stays in its original position. How many derangements of ${n} objects are there?`, D, formula, [`Using the recurrence: ${table}.`, `D${sub(n)} = ${D}.`]);
    if (kind === 'fixed') {
      const answer = choose(n, k) * derangements(n - k);
      return intBuilt(`How many permutations of ${n} objects have exactly ${k} fixed point${k === 1 ? '' : 's'} (objects left in their original position)?`, answer, ['Choose which k objects stay put, then arrange the other n − k with no fixed point: C(n, k) · Dₙ₋ₖ.'], [`C(${n}, ${k}) = ${choose(n, k)} ways to pick the fixed objects.`, `D${sub(n - k)} = ${derangements(n - k)} derangements of the rest.`, `${choose(n, k)} × ${derangements(n - k)} = ${answer}.`]);
    }
    const p = frac(D, factorialOf(n));
    return fracBuilt(`${n} people check their hats and the hats are returned in a random order, every arrangement equally likely. What is the probability that nobody gets their own hat?`, p, ['The probability is Dₙ / n!, the fraction of the n! permutations that are derangements.'], [`D${sub(n)} = ${D} and ${n}! = ${factorialOf(n)}.`, `${D}/${factorialOf(n)} = ${fracText(p)}.`], true);
  },
});

// ============================ PROBABILITY ===================================================================================

interface DiceMeta extends Record<string, unknown> {
  kind: 'equal' | 'atLeast' | 'threeDice';
  dice: number;
  sides: number;
  s: number;
}
export function diceCounts(dice: number, sides: number): number[] {
  let counts = [1];
  for (let i = 0; i < dice; i++) {
    const next = Array<number>(counts.length + sides).fill(0);
    counts.forEach((c, total) => { for (let f = 1; f <= sides; f++) next[total + f] += c; });
    counts = next;
  }
  return counts;
}
export const diceDistributions = makeGenerator<DiceMeta>({
  topic: 'probability',
  id: 'diceDistributions',
  label: 'Sums of Dice',
  description: 'Probabilities for the sum of two or three fair dice.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'equal', dice: 2, sides: 6, s: randomInt(rng, 3, 11) };
    if (level === 'medium') {
      const sides = randomChoice(rng, [6, 8]);
      return { kind: 'atLeast', dice: 2, sides, s: randomInt(rng, sides + 1, 2 * sides - 1) };
    }
    const sides = randomChoice(rng, [4, 6]);
    return { kind: 'threeDice', dice: 3, sides, s: randomInt(rng, 4, 3 * sides - 1) };
  },
  build({ kind, dice, sides, s }) {
    const counts = diceCounts(dice, sides);
    const total = sides ** dice;
    const favourable = kind === 'atLeast' ? counts.slice(s).reduce((a, b) => a + b, 0) : counts[s] ?? 0;
    const p = frac(favourable, total);
    const what = dice === 2 ? 'two' : 'three';
    const cond = kind === 'atLeast' ? `at least ${s}` : `exactly ${s}`;
    return fracBuilt(
      `${what[0].toUpperCase() + what.slice(1)} fair ${sides}-sided dice are rolled. What is the probability that the sum is ${cond}?`,
      p,
      [`All ${sides}^${dice} = ${total} outcomes are equally likely. Count the outcomes whose sum satisfies the condition, then divide by ${total}.`],
      [`Number of outcomes with the sum ${cond}: ${favourable}.`, `Probability = ${ratioText(favourable, total)}.`],
      true,
    );
  },
});

interface BoundMeta extends Record<string, unknown> {
  kind: 'markov' | 'chebyshev' | 'markovInverse';
  mu: number;
  a: number;
  variance: number;
  m: number;
}
export const markovChebyshev = makeGenerator<BoundMeta>({
  topic: 'probability',
  id: 'tailBounds',
  label: 'Markov and Chebyshev Bounds',
  description: 'Upper bounds on tail probabilities from the mean and variance alone.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const mu = randomInt(rng, 2, 8);
      return { kind: 'markov', mu, a: mu + randomInt(rng, 1, 12), variance: 0, m: 0 };
    }
    if (level === 'medium') {
      const variance = randomInt(rng, 2, 16);
      return { kind: 'chebyshev', mu: randomInt(rng, 5, 20), a: Math.ceil(Math.sqrt(variance + 1)) + randomInt(rng, 0, 4), variance, m: 0 };
    }
    return { kind: 'markovInverse', mu: randomInt(rng, 2, 9), a: 0, variance: 0, m: randomInt(rng, 3, 12) };
  },
  build({ kind, mu, a, variance, m }) {
    if (kind === 'markov') {
      const p = frac(mu, a);
      return fracBuilt(`X is a nonnegative random variable with E[X] = ${mu}. Use Markov’s inequality to give the best upper bound it provides on P(X ≥ ${a}).`, p, ['Markov’s inequality: for X ≥ 0 and a > 0, P(X ≥ a) ≤ E[X]/a.'], [`P(X ≥ ${a}) ≤ ${ratioText(mu, a)}.`]);
    }
    if (kind === 'chebyshev') {
      const p = frac(variance, a * a);
      return fracBuilt(`A random variable X has mean ${mu} and variance ${variance}. Use Chebyshev’s inequality to bound P(|X − ${mu}| ≥ ${a}).`, p, ['Chebyshev’s inequality: P(|X − μ| ≥ k) ≤ Var(X)/k².'], [`P(|X − ${mu}| ≥ ${a}) ≤ ${variance}/${a}² = ${ratioText(variance, a * a)}.`]);
    }
    return intBuilt(`X is a nonnegative random variable with E[X] = ${mu}. What is the smallest integer a for which Markov’s inequality guarantees P(X ≥ a) ≤ 1/${m}?`, mu * m, ['Markov gives P(X ≥ a) ≤ E[X]/a. Require E[X]/a ≤ 1/m, which means a ≥ m · E[X].'], [`${mu}/a ≤ 1/${m} exactly when a ≥ ${m} · ${mu} = ${mu * m}.`, `The smallest such integer is ${mu * m}.`]);
  },
});

interface BirthdayMeta extends Record<string, unknown> {
  kind: 'ways' | 'probability' | 'threshold';
  d: number;
  n: number;
}
export function fallingFactorial(d: number, n: number): number {
  let r = 1;
  for (let i = 0; i < n; i++) r *= d - i;
  return r;
}
export function birthdayThreshold(d: number): number {
  let n = 1;
  while (2 * fallingFactorial(d, n) >= d ** n) n++;
  return n;
}
export const birthdayProblem = makeGenerator<BirthdayMeta>({
  topic: 'probability',
  id: 'birthday',
  label: 'The Birthday Problem',
  description: 'Distinct-value counts and probabilities, and how many people make a coincidence likely.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'ways', d: randomInt(rng, 8, 12), n: randomInt(rng, 2, 4) };
    if (level === 'medium') return { kind: 'probability', d: randomInt(rng, 8, 20), n: randomInt(rng, 2, 4) };
    return { kind: 'threshold', d: randomInt(rng, 5, 30), n: 0 };
  },
  build({ kind, d, n }) {
    if (kind === 'ways') return intBuilt(`${n} people each have a birthday on one of ${d} equally good days. In how many ways can they have ${n} different birthdays? (The people are distinguishable.)`, fallingFactorial(d, n), ['The first person has d choices, the next d − 1, and so on: d(d − 1)⋯(d − n + 1).'], [`${Array.from({ length: n }, (_, i) => d - i).join(' × ')} = ${fallingFactorial(d, n)}.`]);
    if (kind === 'probability') {
      const p = frac(fallingFactorial(d, n), d ** n);
      return fracBuilt(`${n} people each have a birthday on one of ${d} equally likely days, independently. What is the probability that all ${n} birthdays are different?`, p, ['Count outcomes with all different days, d(d − 1)⋯(d − n + 1), and divide by all dⁿ outcomes.'], [`${fallingFactorial(d, n)} favourable out of ${d}^${n} = ${d ** n}.`, `Probability = ${fracText(p)}.`], true);
    }
    const t = birthdayThreshold(d);
    return intBuilt(`A year has ${d} equally likely days, and people’s birthdays are independent. What is the smallest number of people for which the probability that at least two share a birthday is more than 1/2?`, t, ['P(no match among n) = d(d − 1)⋯(d − n + 1)/dⁿ. Find the first n for which this is less than 1/2.'], [`With ${t - 1} people the probability of no match is ${fracText(frac(fallingFactorial(d, t - 1), d ** (t - 1)))}, which is at least 1/2.`, `With ${t} people it is ${fracText(frac(fallingFactorial(d, t), d ** t))}, which is below 1/2. So the answer is ${t}.`]);
  },
});

// ============================ RECURRENCES ===================================================================================

interface NonhomMeta extends Record<string, unknown> {
  kind: 'constant' | 'coefficient' | 'linear';
  c: number;
  p: number;
  a0: number;
}
export function nonhomogeneousSolution(m: { kind: string; c: number; p: number }) {
  const d = m.p * (1 - m.c);
  const q = m.kind === 'linear' ? (-m.c * m.p) / (1 - m.c) : 0;
  return { d, q };
}
export const nonhomogeneousRecurrence = makeGenerator<NonhomMeta>({
  topic: 'recurrences',
  id: 'nonhomogeneous',
  label: 'Nonhomogeneous Recurrences',
  description: 'Particular solutions of aₙ = c·aₙ₋₁ + f(n) and the constants in the closed form.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'constant', c: randomChoice(rng, [2, 3, 4, -1, -2]), p: randomChoice(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]), a0: 0 };
    if (level === 'medium') {
      const c = randomChoice(rng, [2, 3, 4, -1, -2]);
      const p = randomChoice(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]);
      return { kind: 'coefficient', c, p, a0: randomInt(rng, -6, 10) };
    }
    const c = randomChoice(rng, [2, 3, -1, 4]);
    const unit = Math.abs(1 - c);
    return { kind: 'linear', c, p: unit * randomChoice(rng, [-3, -2, -1, 1, 2, 3]), a0: 0 };
  },
  build(meta) {
    const { c, p, a0 } = meta;
    const { d, q } = nonhomogeneousSolution(meta);
    const dText = d < 0 ? `− ${-d}` : `+ ${d}`;
    const cText = c === -1 ? '−aₙ₋₁' : `${minus(c)}aₙ₋₁`;
    if (meta.kind === 'constant') {
      return intBuilt(`The recurrence aₙ = ${cText} ${dText} has a constant solution aₙ = p for every n. Find p.`, p, ['Try aₙ = p for all n. Substituting into the recurrence gives p = c·p + d, so p = d/(1 − c).'], [`p = ${par(c)}p ${dText}, so p(1 − ${par(c)}) = ${minus(d)}.`, `p = ${minus(d)}/${par(1 - c)} = ${minus(p)}.`]);
    }
    if (meta.kind === 'coefficient') {
      const A = a0 - p;
      return intBuilt(`The recurrence aₙ = ${cText} ${dText} with a₀ = ${minus(a0)} has the closed form aₙ = A·${c < 0 ? `(${minus(c)})` : c}ⁿ + p. Find A.`, A, ['A particular constant solution is p = d/(1 − c). The homogeneous part is A·cⁿ, and A is fixed by the starting value: a₀ = A + p.'], [`p = ${minus(d)}/${par(1 - c)} = ${minus(p)}.`, `a₀ = A + p gives A = ${minus(a0)} − ${par(p)} = ${minus(a0 - p)}.`]);
    }
    return intBuilt(`The recurrence aₙ = ${cText} ${d < 0 ? '−' : '+'} ${Math.abs(d)}n has a particular solution of the form aₙ = pn + q. Find q.`, q, ['Substitute aₙ = pn + q into the recurrence and match the coefficients of n and of 1 on both sides.'], [`Coefficient of n: p = ${par(c)}p ${dText}, so p = ${minus(d)}/${par(1 - c)} = ${minus(p)}.`, `Constant term: q = ${par(c)}(q − p), so q(1 − ${par(c)}) = ${par(-c)}·${par(p)}, giving q = ${minus(q)}.`]);
  },
});

interface GfMeta extends Record<string, unknown> {
  kind: 'binomial' | 'negative' | 'partialSum';
  n: number;
  k: number;
}
export function gfCoefficient(kind: string, n: number, k: number): number {
  if (kind === 'binomial') return choose(n, k);
  if (kind === 'negative') return choose(n + k - 1, k);
  let total = 0;
  for (let j = 0; j <= k; j++) total += choose(n, j);
  return total;
}
export const generatingFunctionCoefficient = makeGenerator<GfMeta>({
  topic: 'recurrences',
  id: 'gfCoefficient',
  label: 'Coefficients of Generating Functions',
  description: 'Read off the coefficient of xᵏ from a closed-form generating function.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'binomial', n: randomInt(rng, 5, 10), k: randomInt(rng, 2, 4) };
    if (level === 'medium') return { kind: 'negative', n: randomInt(rng, 2, 4), k: randomInt(rng, 3, 6) };
    return { kind: 'partialSum', n: randomInt(rng, 4, 7), k: randomInt(rng, 2, 4) };
  },
  build({ kind, n, k }) {
    const answer = gfCoefficient(kind, n, k);
    if (kind === 'binomial') return intBuilt(`What is the coefficient of x^${k} in (1 + x)^${n}?`, answer, ['By the binomial theorem the coefficient of xᵏ in (1 + x)ⁿ is C(n, k).'], [`C(${n}, ${k}) = ${answer}.`]);
    if (kind === 'negative') return intBuilt(`What is the coefficient of x^${k} in 1/(1 − x)^${n}?`, answer, ['1/(1 − x)ⁿ = Σ C(n + k − 1, k) xᵏ (the extended binomial theorem, equivalent to stars and bars).'], [`C(${n} + ${k} − 1, ${k}) = C(${n + k - 1}, ${k}) = ${answer}.`]);
    return intBuilt(`What is the coefficient of x^${k} in (1 + x)^${n} / (1 − x)?`, answer, ['Dividing by (1 − x) is multiplying by 1 + x + x² + …, which turns each coefficient into the sum of all coefficients up to it: the partial sums of C(n, j).'], [`Coefficient = C(${n}, 0) + C(${n}, 1) + … + C(${n}, ${k}).`, `${Array.from({ length: k + 1 }, (_, j) => choose(n, j)).join(' + ')} = ${answer}.`]);
  },
});

export const generators: ProblemGeneratorModule[] = [
  indexedFamilies, multisets, functionGraph, partialFunctions, indexShift, productNotation, harmonicNumbers, gaussianElimination, inverse2x2, adjacencyWalks,
  countingRepetition, derangementCounts, diceDistributions, markovChebyshev, birthdayProblem, nonhomogeneousRecurrence, generatingFunctionCoefficient,
];
