// Discrete Mathematics, section 2.3 (continued): inverse functions, and images and preimages of sets.
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, formatSet, integerCheckAnswer, setCheckAnswer, sortElements } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'functions';
const minus = (n: number): string => (n < 0 ? `−${-n}` : String(n));
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const mod = (a: number, m: number): number => ((a % m) + m) % m;

/** The x with a·x ≡ 1 (mod m), found by trial, or null when gcd(a, m) ≠ 1. */
export function inverseMod(a: number, m: number): number | null {
  for (let x = 1; x < m; x++) if (mod(a * x, m) === 1) return x;
  return m === 1 ? 0 : null;
}

const linearText = (a: number, b: number): string => `${a === 1 ? '' : a === -1 ? '−' : a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;

// --- Does f have an inverse? ------------------------------------------------------------------------------------------------------

export interface InverseCase {
  tier: 'easy' | 'medium' | 'hard';
  domain: string;
  codomain: string;
  formula: string;
  has: boolean;
  why: string;
}

export const INVERSE_CASES: InverseCase[] = [
  { tier: 'easy', domain: 'ℤ', codomain: 'ℤ', formula: 'x + 5', has: true, why: 'It is one-to-one (x + 5 = y + 5 forces x = y) and onto (any n equals f(n − 5)), so it is a bijection with f⁻¹(y) = y − 5.' },
  { tier: 'easy', domain: 'ℤ', codomain: 'ℤ', formula: '3 − x', has: true, why: 'It is one-to-one and onto (any n equals f(3 − n)), so it is a bijection with f⁻¹(y) = 3 − y.' },
  { tier: 'easy', domain: 'ℝ', codomain: 'ℝ', formula: '2x + 1', has: true, why: 'It is a bijection: solving y = 2x + 1 for x gives the unique x = (y − 1)/2 for every real y, so f⁻¹(y) = (y − 1)/2.' },
  { tier: 'easy', domain: 'ℝ', codomain: 'ℝ', formula: 'x³', has: true, why: 'Every real number has exactly one real cube root, so f is a bijection and f⁻¹(y) = ∛y.' },
  { tier: 'easy', domain: 'ℤ', codomain: 'ℤ', formula: '2x', has: false, why: 'It is not onto: f(x) is always even, so odd integers such as 1 are never reached. Without a bijection there is no inverse.' },
  { tier: 'easy', domain: 'ℝ', codomain: 'ℝ', formula: 'x²', has: false, why: 'It is not one-to-one: f(2) = f(−2) = 4. (It is also not onto, since no x gives a negative value.)' },
  { tier: 'easy', domain: 'ℝ', codomain: 'ℝ', formula: '|x|', has: false, why: 'It is not one-to-one: f(3) = f(−3) = 3.' },
  { tier: 'medium', domain: 'ℤ', codomain: 'ℤ', formula: 'x³', has: false, why: 'It is one-to-one, but not onto ℤ: 2 is not the cube of any integer. So it is not a bijection from ℤ to ℤ.' },
  { tier: 'medium', domain: 'ℝ', codomain: 'ℝ', formula: 'eˣ', has: false, why: 'It is not onto ℝ: eˣ is always positive, so no x gives f(x) = −1.' },
  { tier: 'medium', domain: 'ℝ', codomain: '(0, ∞)', formula: 'eˣ', has: true, why: 'It is one-to-one, and every positive number y equals e^(ln y), so it is onto (0, ∞). The inverse is f⁻¹(y) = ln y.' },
  { tier: 'medium', domain: '[0, ∞)', codomain: '[0, ∞)', formula: 'x²', has: true, why: 'On non-negative numbers squaring is one-to-one and onto, with inverse f⁻¹(y) = √y. Restricting the domain is how x² gets an inverse.' },
  { tier: 'medium', domain: 'ℝ', codomain: 'ℝ', formula: 'x² + 2x', has: false, why: 'It is not one-to-one: f(0) = 0 and f(−2) = 4 − 4 = 0.' },
  { tier: 'medium', domain: 'ℝ', codomain: 'ℝ', formula: '5 − 4x', has: true, why: 'It is a bijection of ℝ: for every y, x = (5 − y)/4 is the only solution of f(x) = y.' },
  { tier: 'medium', domain: 'ℤ', codomain: 'ℤ', formula: '⌊x/2⌋', has: false, why: 'It is onto but not one-to-one: f(2) = f(3) = 1.' },
  { tier: 'hard', domain: 'ℤ₇ = {0, 1, …, 6}', codomain: 'ℤ₇', formula: '(3x) mod 7', has: true, why: 'gcd(3, 7) = 1, so multiplying by 3 permutes the residues mod 7. It is a bijection, with inverse x ↦ 5x mod 7 (since 3 · 5 ≡ 1).' },
  { tier: 'hard', domain: 'ℤ₆ = {0, 1, …, 5}', codomain: 'ℤ₆', formula: '(2x) mod 6', has: false, why: 'f(0) = 0 and f(3) = 6 mod 6 = 0, so it is not one-to-one. This happens because gcd(2, 6) ≠ 1.' },
  { tier: 'hard', domain: 'ℤ₈ = {0, 1, …, 7}', codomain: 'ℤ₈', formula: '(3x + 1) mod 8', has: true, why: 'gcd(3, 8) = 1, so x ↦ 3x is a permutation of the residues mod 8, and adding 1 keeps it a permutation. So it is a bijection.' },
  { tier: 'hard', domain: 'ℤ₁₀ = {0, 1, …, 9}', codomain: 'ℤ₁₀', formula: '(4x + 3) mod 10', has: false, why: 'gcd(4, 10) = 2 ≠ 1, so f(0) = 3 and f(5) = 23 mod 10 = 3: it is not one-to-one.' },
  { tier: 'hard', domain: 'ℤ₁₁ = {0, 1, …, 10}', codomain: 'ℤ₁₁', formula: '(5x + 2) mod 11', has: true, why: 'gcd(5, 11) = 1, so multiplying by 5 permutes the residues mod 11, and so does adding 2. It is a bijection.' },
  { tier: 'hard', domain: 'ℤ₁₂ = {0, 1, …, 11}', codomain: 'ℤ₁₂', formula: '(9x) mod 12', has: false, why: 'gcd(9, 12) = 3 ≠ 1, so f(0) = 0 and f(4) = 36 mod 12 = 0: it is not one-to-one.' },
  { tier: 'hard', domain: 'ℤ₁₂ = {0, 1, …, 11}', codomain: 'ℤ₁₂', formula: '(5x + 7) mod 12', has: true, why: 'gcd(5, 12) = 1, so x ↦ 5x permutes the residues mod 12 (5 · 5 = 25 ≡ 1), and adding 7 keeps it a permutation. It is a bijection.' },
];

interface InverseMeta extends Record<string, unknown> {
  kind: 'case' | 'table';
  idx: number;
  f: number[];
}

const INVERSE_STRATEGY = [
  'A function has an inverse exactly when it is a bijection: one-to-one (different inputs give different outputs) and onto (every element of the codomain is hit). The domain and codomain matter: the same formula can be a bijection on one pair of sets and not on another.',
  'To test one-to-one, look for two inputs with the same output. To test onto, look for a value in the codomain that is never produced. For a function on residues mod m given by (a·x + b) mod m, it is a bijection exactly when gcd(a, m) = 1.',
];

const inverseExists = makeGenerator<InverseMeta>({
  topic: TOPIC,
  id: 'inverseExists',
  label: 'Does the Function Have an Inverse?',
  description: 'Decide whether a function is invertible, by checking whether it is a bijection.',
  makeMeta(level, rng) {
    if (level === 'hard' && rng() < 0.4) {
      const n = randomInt(rng, 4, 6);
      const base = Array.from({ length: n }, (_, i) => i + 1);
      const f = rng() < 0.5 ? shuffle(rng, base) : Array.from({ length: n }, () => randomInt(rng, 1, n));
      return { kind: 'table', idx: 0, f };
    }
    const pool = INVERSE_CASES.map((c, i) => ({ c, i })).filter(({ c }) => c.tier === level);
    return { kind: 'case', idx: randomChoice(rng, pool).i, f: [] };
  },
  build({ kind, idx, f }) {
    if (kind === 'table') {
      const n = f.length;
      const seen = new Map<number, number>();
      let repeat: [number, number, number] | null = null;
      f.forEach((v, i) => {
        if (seen.has(v) && repeat === null) repeat = [seen.get(v) as number, i + 1, v];
        else seen.set(v, i + 1);
      });
      const has = new Set(f).size === n;
      const missing = Array.from({ length: n }, (_, i) => i + 1).filter((v) => !f.includes(v));
      return {
        prompt: `Let f: {1, …, ${n}} → {1, …, ${n}} be given by ${f.map((v, i) => `f(${i + 1}) = ${v}`).join(', ')}. Does f have an inverse function?`,
        answerDisplay: has ? 'Yes' : 'No',
        check: booleanCheckAnswer(has),
        strategy: INVERSE_STRATEGY,
        steps: has ? [`The outputs ${f.join(', ')} are all different, so f is one-to-one.`, `A one-to-one function between two sets with ${n} elements is also onto, so f is a bijection and has an inverse. Yes.`] : [`f(${(repeat as unknown as number[])[0]}) = f(${(repeat as unknown as number[])[1]}) = ${(repeat as unknown as number[])[2]}, so f is not one-to-one.`, `(Equivalently, ${missing.join(', ')} ${missing.length === 1 ? 'is' : 'are'} never an output, so f is not onto.) Without a bijection there is no inverse. No.`],
      };
    }
    const item = INVERSE_CASES[idx];
    return {
      prompt: `Let f: ${item.domain} → ${item.codomain} be defined by f(x) = ${item.formula}. Does f have an inverse function?`,
      answerDisplay: item.has ? 'Yes' : 'No',
      check: booleanCheckAnswer(item.has),
      strategy: INVERSE_STRATEGY,
      steps: [item.why, item.has ? 'So f is a bijection and has an inverse. Yes.' : 'So f is not a bijection and has no inverse. No.'],
    };
  },
});

// --- Evaluating an inverse --------------------------------------------------------------------------------------------------------

interface ValueMeta extends Record<string, unknown> {
  kind: 'linear' | 'table' | 'cube' | 'exp' | 'modular' | 'composition';
  a: number;
  b: number;
  c: number;
  d: number;
  x0: number;
  f: number[];
}

const blank = { a: 0, b: 0, c: 0, d: 0, x0: 0, f: [] as number[] };

const VALUE_STRATEGY = [
  'To find f⁻¹(y), solve the equation f(x) = y for x. The inverse undoes f, so f⁻¹(f(x)) = x and f(f⁻¹(y)) = y.',
  'For a table, read it backwards: f⁻¹(y) is the input that has output y. For a composition, undo the steps in the opposite order: (g ∘ f)⁻¹ = f⁻¹ ∘ g⁻¹.',
];

const inverseValue = makeGenerator<ValueMeta>({
  topic: TOPIC,
  id: 'inverseValue',
  label: 'Values of an Inverse Function',
  description: 'Compute f⁻¹(y) for linear, cubic, exponential, tabular, modular and composed functions.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      if (rng() < 0.5) {
        const a = randomChoice(rng, [2, 3, 4, 5, -2, -3]);
        return { ...blank, kind: 'linear', a, b: randomChoice(rng, [-9, -7, -5, -3, -2, 2, 3, 4, 6, 8]), x0: randomInt(rng, -8, 9) };
      }
      const n = randomInt(rng, 4, 6);
      const f = shuffle(rng, Array.from({ length: n }, (_, i) => i + 1));
      return { ...blank, kind: 'table', f, x0: randomInt(rng, 1, n) };
    }
    if (level === 'medium') {
      if (rng() < 0.5) return { ...blank, kind: 'cube', b: randomChoice(rng, [-9, -5, -2, 1, 3, 4, 7]), x0: randomInt(rng, -4, 5) };
      const base = randomChoice(rng, [2, 3, 5, 10]);
      return { ...blank, kind: 'exp', a: base, x0: randomInt(rng, 2, base === 2 ? 10 : base === 10 ? 4 : base === 3 ? 6 : 4) };
    }
    if (rng() < 0.5) {
      const m = randomChoice(rng, [7, 8, 9, 11, 12, 13]);
      const choices = Array.from({ length: m - 2 }, (_, i) => i + 2).filter((a) => gcd(a, m) === 1);
      return { ...blank, kind: 'modular', a: randomChoice(rng, choices), b: randomInt(rng, 1, m - 1), c: m, x0: randomInt(rng, 0, m - 1) };
    }
    return { ...blank, kind: 'composition', a: randomChoice(rng, [2, 3, -2, -3]), b: randomInt(rng, -8, 8), c: randomChoice(rng, [2, 3, 4, 5, -2]), d: randomInt(rng, -8, 8), x0: randomInt(rng, -6, 7) };
  },
  build({ kind, a, b, c, d, x0, f }) {
    const strategy = VALUE_STRATEGY;
    const make = (prompt: string, answer: number, steps: string[]) => ({ prompt, answerDisplay: minus(answer), check: integerCheckAnswer(answer), strategy, steps });
    switch (kind) {
      case 'linear': {
        const y = a * x0 + b;
        return make(`f(x) = ${linearText(a, b)} is a one-to-one function from ℝ to ℝ. What is f⁻¹(${minus(y)})?`, x0, [`Solve ${minus(y)} = ${linearText(a, b)}: ${a}x = ${minus(y)} ${b < 0 ? '+' : '−'} ${Math.abs(b)} = ${minus(y - b)}.`, `So x = ${minus(y - b)}/${minus(a)} = ${minus(x0)}, and f⁻¹(${minus(y)}) = ${minus(x0)}.`]);
      }
      case 'table': {
        const n = f.length;
        const y = f[x0 - 1];
        return make(`f: {1, …, ${n}} → {1, …, ${n}} is a bijection given by ${f.map((v, i) => `f(${i + 1}) = ${v}`).join(', ')}. What is f⁻¹(${y})?`, x0, [`f⁻¹(${y}) is the input whose output is ${y}.`, `Reading the table, f(${x0}) = ${y}, so f⁻¹(${y}) = ${x0}.`]);
      }
      case 'cube': {
        const y = x0 ** 3 + b;
        return make(`f(x) = x³ ${b < 0 ? '−' : '+'} ${Math.abs(b)} is a bijection from ℝ to ℝ. What is f⁻¹(${minus(y)})?`, x0, [`Solve ${minus(y)} = x³ ${b < 0 ? '−' : '+'} ${Math.abs(b)}: x³ = ${minus(y - b)}.`, `The real cube root of ${minus(y - b)} is ${minus(x0)}, so f⁻¹(${minus(y)}) = ${minus(x0)}.`]);
      }
      case 'exp': {
        const y = a ** x0;
        return make(`f(x) = ${a}^x is a bijection from ℝ to (0, ∞). What is f⁻¹(${y}), that is, the x with ${a}^x = ${y}?`, x0, [`f⁻¹(y) = log base ${a} of y, since the logarithm undoes the exponential.`, `${a}^${x0} = ${y}, so f⁻¹(${y}) = ${x0}.`]);
      }
      case 'modular': {
        const m = c;
        const y = mod(a * x0 + b, m);
        const t = inverseMod(a, m) as number;
        return make(`f: {0, 1, …, ${m - 1}} → {0, 1, …, ${m - 1}} is given by f(x) = (${a}x + ${b}) mod ${m}, which is a bijection. What is f⁻¹(${y})?`, x0, [`Solve ${a}x + ${b} ≡ ${y} (mod ${m}): ${a}x ≡ ${y} − ${b} ≡ ${mod(y - b, m)} (mod ${m}).`, `The inverse of ${a} mod ${m} is ${t}, since ${a}·${t} = ${a * t} ≡ 1. So x ≡ ${t}·${mod(y - b, m)} ≡ ${mod(t * (y - b), m)} (mod ${m}), and f⁻¹(${y}) = ${x0}.`]);
      }
      default: {
        const y = c * (a * x0 + b) + d;
        const slope = c * a;
        const shift = c * b + d;
        const mid = c * (a * x0 + b) + d;
        return make(`f(x) = ${linearText(a, b)} and g(x) = ${linearText(c, d)}, both bijections from ℝ to ℝ. What is (g ∘ f)⁻¹(${minus(y)})?`, x0, [`(g ∘ f)(x) = g(f(x)) = ${c}(${linearText(a, b)}) ${d < 0 ? '−' : '+'} ${Math.abs(d)} = ${slope === 1 ? '' : slope === -1 ? '−' : slope}x ${shift < 0 ? '−' : '+'} ${Math.abs(shift)}.`, `Solve ${minus(mid)} = ${slope === 1 ? '' : slope === -1 ? '−' : slope}x ${shift < 0 ? '−' : '+'} ${Math.abs(shift)}: x = ${minus(mid - shift)}/${minus(slope)} = ${minus(x0)}. So (g ∘ f)⁻¹(${minus(y)}) = ${minus(x0)}. (Equivalently f⁻¹(g⁻¹(y)): undo g first, then f.)`]);
      }
    }
  },
});

// --- Images and preimages of sets ---------------------------------------------------------------------------------------------------

interface ImageFunction {
  label: string;
  fn: (x: number) => number;
  domain: number[];
}

const span = (lo: number, hi: number): number[] => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

export const IMAGE_FUNCTIONS: ImageFunction[] = [
  { label: 'x²', fn: (x) => x * x, domain: span(-3, 3) },
  { label: 'x mod 3', fn: (x) => mod(x, 3), domain: span(0, 8) },
  { label: '⌊x/2⌋', fn: (x) => Math.floor(x / 2), domain: span(0, 9) },
  { label: '2x + 1', fn: (x) => 2 * x + 1, domain: span(-3, 4) },
  { label: '|x − 2|', fn: (x) => Math.abs(x - 2), domain: span(-2, 6) },
  { label: 'x mod 4', fn: (x) => mod(x, 4), domain: span(0, 11) },
  { label: '⌈x/3⌉', fn: (x) => Math.ceil(x / 3), domain: span(1, 10) },
  { label: '(x²) mod 5', fn: (x) => mod(x * x, 5), domain: span(0, 9) },
];

export const imageOf = (fi: number, subset: readonly number[]): number[] => sortElements([...new Set(subset.map(IMAGE_FUNCTIONS[fi].fn))]);
export const preimageOf = (fi: number, values: readonly number[]): number[] => IMAGE_FUNCTIONS[fi].domain.filter((x) => values.includes(IMAGE_FUNCTIONS[fi].fn(x)));

interface ImageMeta extends Record<string, unknown> {
  kind: 'image' | 'preimage';
  fi: number;
  set: number[];
}

const IMAGE_STRATEGY = [
  'The image f(S) of a set S of inputs is the set of outputs f(x) for x in S (list each value once). The preimage f⁻¹(T) of a set T of outputs is the set of all inputs x in the domain with f(x) in T.',
  'The preimage is defined even when f has no inverse function, and it may have several elements, or none, for a single output.',
];

const imagePreimage = makeGenerator<ImageMeta>({
  topic: TOPIC,
  id: 'imagePreimage',
  label: 'Images and Preimages of Sets',
  description: 'Find f(S), the image of a set, or f⁻¹(T), the preimage of a set of outputs.',
  makeMeta(level, rng) {
    const fi = randomInt(rng, 0, level === 'easy' ? 3 : IMAGE_FUNCTIONS.length - 1);
    const { domain, fn } = IMAGE_FUNCTIONS[fi];
    if (level === 'easy') return { kind: 'image', fi, set: sortElements(shuffle(rng, domain).slice(0, randomInt(rng, 2, 4))) };
    const outputs = [...new Set(domain.map(fn))];
    const wanted = shuffle(rng, outputs).slice(0, randomInt(rng, 1, Math.min(3, outputs.length)));
    if (level === 'hard' && rng() < 0.5) wanted.push(Math.max(...outputs) + 1);
    return { kind: 'preimage', fi, set: sortElements(wanted) };
  },
  build({ kind, fi, set }) {
    const { label, fn, domain } = IMAGE_FUNCTIONS[fi];
    const domainText = `the domain ${formatSet(domain)}`;
    if (kind === 'image') {
      const answer = formatSet(imageOf(fi, set));
      return {
        prompt: `Let f(x) = ${label} on ${domainText}. Find f(S) for S = ${formatSet(set)}.`,
        answerDisplay: answer,
        check: setCheckAnswer(answer),
        strategy: IMAGE_STRATEGY,
        steps: [`Apply f to each element of S: ${set.map((x) => `f(${minus(x)}) = ${minus(fn(x))}`).join(', ')}.`, `List each value once: ${answer}.`],
      };
    }
    const answer = formatSet(preimageOf(fi, set));
    const rows = set.map((y) => `f(x) = ${minus(y)} for x in ${formatSet(preimageOf(fi, [y]))}`);
    return {
      prompt: `Let f(x) = ${label} on ${domainText}. Find the preimage f⁻¹(T) for T = ${formatSet(set)}, that is, all x in the domain with f(x) in T.`,
      answerDisplay: answer,
      check: setCheckAnswer(answer),
      strategy: IMAGE_STRATEGY,
      steps: [`For each value in T, find the inputs that produce it: ${rows.join('; ')}.`, `Combine them: ${answer}.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [inverseExists, inverseValue, imagePreimage];

export const _internal = { linearText };
