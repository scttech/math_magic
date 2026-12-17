// Discrete Mathematics, chapter 4 (continued): multiplicative order, primitive roots, the discrete logarithm and
// Fermat pseudoprimes.
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { gcd, modPow } from './numberTheory.ts';
import { makeGenerator } from './relations.ts';
import type { Built } from './relations.ts';

const TOPIC = 'numberTheory';
const PRIMES = [5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41];
const intBuilt = (prompt: string, answer: number, strategy: string[], steps: string[]): Built => ({ prompt, answerDisplay: String(answer), check: integerCheckAnswer(answer), strategy, steps });
const phi = (n: number): number => Array.from({ length: n }, (_, i) => i + 1).filter((k) => gcd(k, n) === 1).length;

/** The smallest k ≥ 1 with a^k ≡ 1 (mod m), for gcd(a, m) = 1. */
export function orderMod(a: number, m: number): number {
  let value = a % m;
  let k = 1;
  while (value !== 1 % m) { value = (value * a) % m; k++; }
  return k;
}
export function primitiveRootsOf(m: number): number[] {
  const t = phi(m);
  return Array.from({ length: m - 1 }, (_, i) => i + 1).filter((a) => gcd(a, m) === 1 && orderMod(a, m) === t);
}
export function discreteLog(g: number, h: number, p: number): number {
  let value = 1;
  for (let x = 1; x < p; x++) { value = (value * g) % p; if (value === h) return x; }
  return -1;
}
/** Composite n up to the limit with b^(n−1) ≡ 1 (mod n): the Fermat pseudoprimes to the base b. */
export function pseudoprimes(b: number, limit: number): number[] {
  const out: number[] = [];
  for (let n = 4; n <= limit; n++) {
    const composite = Array.from({ length: n - 2 }, (_, i) => i + 2).some((d) => d < n && n % d === 0 && d * d <= n);
    if (composite && gcd(b, n) === 1 && modPow(b, n - 1, n) === 1) out.push(n);
  }
  return out;
}
const isPrime = (n: number): boolean => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d !== 0);

interface OrderMeta extends Record<string, unknown> {
  a: number;
  m: number;
}
export const multiplicativeOrder = makeGenerator<OrderMeta>({
  topic: TOPIC,
  id: 'multiplicativeOrder',
  label: 'Order of an Element mod m',
  description: 'The smallest k with aᵏ ≡ 1 (mod m).',
  makeMeta(level, rng) {
    const m = level === 'easy' ? randomChoice(rng, [5, 7, 11, 13]) : level === 'medium' ? randomChoice(rng, [9, 10, 14, 15, 16, 18, 21]) : randomChoice(rng, [25, 26, 27, 28, 33, 35, 41, 43]);
    const units = Array.from({ length: m - 2 }, (_, i) => i + 2).filter((a) => gcd(a, m) === 1);
    return { a: randomChoice(rng, units), m };
  },
  build({ a, m }) {
    const k = orderMod(a, m);
    const powers: number[] = [];
    for (let i = 1; i <= k; i++) powers.push(modPow(a, i, m));
    return intBuilt(`What is the order of ${a} modulo ${m}, that is, the smallest positive integer k with ${a}^k ≡ 1 (mod ${m})?`, k, ['Compute successive powers a, a², a³, … mod m until the first time the result is 1. The order always divides φ(m).'], [`The powers of ${a} mod ${m} are ${powers.join(', ')}.`, `The first 1 appears at k = ${k}.`]);
  },
});

interface RootMeta extends Record<string, unknown> {
  kind: 'count' | 'smallest' | 'countComposite';
  m: number;
}
export const primitiveRoots = makeGenerator<RootMeta>({
  topic: TOPIC,
  id: 'primitiveRoots',
  label: 'Primitive Roots',
  description: 'Count primitive roots, and find the smallest one.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'count', m: randomChoice(rng, [5, 7, 11, 13, 17, 19, 23]) };
    if (level === 'medium') return { kind: 'smallest', m: randomChoice(rng, PRIMES.slice(1)) };
    return { kind: 'countComposite', m: randomChoice(rng, [9, 10, 14, 18, 22, 25, 26, 27]) };
  },
  build({ kind, m }) {
    const roots = primitiveRootsOf(m);
    const t = phi(m);
    const strategy = ['A primitive root modulo m is a residue whose order is φ(m), so its powers hit every unit. Roots exist only for m = 2, 4, pᵏ and 2pᵏ (p an odd prime), and then there are φ(φ(m)) of them.'];
    if (kind === 'smallest') return intBuilt(`What is the smallest primitive root modulo the prime ${m}?`, roots[0], strategy, [`Here φ(${m}) = ${t}. Test a = 2, 3, 4, … and compute the order of each.`, `The smallest with order ${t} is ${roots[0]}.`]);
    return intBuilt(`How many primitive roots does ${m} have? (A primitive root is a residue whose order modulo ${m} equals φ(${m}).)`, roots.length, strategy, [`φ(${m}) = ${t}, and the number of primitive roots is φ(φ(${m})) = φ(${t}) = ${roots.length}.`, `They are ${roots.join(', ')}.`]);
  },
});

interface LogMeta extends Record<string, unknown> {
  p: number;
  g: number;
  h: number;
}
export const discreteLogarithm = makeGenerator<LogMeta>({
  topic: TOPIC,
  id: 'discreteLog',
  label: 'The Discrete Logarithm',
  description: 'Solve gˣ ≡ h (mod p) by listing powers.',
  makeMeta(level, rng) {
    const p = randomChoice(rng, level === 'easy' ? [7, 11, 13] : level === 'medium' ? [17, 19, 23] : [29, 31, 37, 41]);
    const g = randomChoice(rng, primitiveRootsOf(p));
    return { p, g, h: randomInt(rng, 2, p - 1) };
  },
  build({ p, g, h }) {
    const x = discreteLog(g, h, p);
    const list = Array.from({ length: x }, (_, i) => modPow(g, i + 1, p));
    return intBuilt(`${g} is a primitive root modulo ${p}. Find the smallest positive integer x with ${g}^x ≡ ${h} (mod ${p}). (This is the discrete logarithm of ${h} to the base ${g}.)`, x, ['There is no formula: list g, g², g³, … mod p until you reach h. This is easy for small p and hard for large p, which is why Diffie–Hellman and ElGamal rely on it.'], [`The powers of ${g} mod ${p} are ${list.join(', ')}.`, `The value ${h} first appears at x = ${x}.`]);
  },
});

interface PseudoMeta extends Record<string, unknown> {
  n: number;
  b: number;
}
const PSEUDO_CACHE = new Map<number, number[]>();
const pseudoList = (b: number): number[] => {
  if (!PSEUDO_CACHE.has(b)) PSEUDO_CACHE.set(b, pseudoprimes(b, 1800));
  return PSEUDO_CACHE.get(b) ?? [];
};
export const fermatPseudoprimes = makeGenerator<PseudoMeta>({
  topic: TOPIC,
  id: 'pseudoprimes',
  label: 'Fermat Pseudoprimes',
  description: 'Decide whether a composite number fools the Fermat test to a given base.',
  makeMeta(level, rng) {
    const b = level === 'easy' ? 2 : randomChoice(rng, [2, 3, 5]);
    const list = pseudoList(b);
    if (rng() < 0.5) return { n: randomChoice(rng, level === 'hard' ? list.slice(-Math.ceil(list.length / 2)) : list.slice(0, Math.ceil(list.length / 2))), b };
    const composites = Array.from({ length: 1500 }, (_, i) => i + 9).filter((n) => !isPrime(n) && gcd(n, b) === 1 && !list.includes(n) && (level === 'easy' ? n < 200 : level === 'medium' ? n < 800 : true));
    return { n: randomChoice(rng, composites), b };
  },
  build({ n, b }) {
    const r = modPow(b, n - 1, n);
    const yes = r === 1;
    return {
      prompt: `n = ${n} is composite. Is ${n} a Fermat pseudoprime to the base ${b}, that is, does ${b}^${n - 1} ≡ 1 (mod ${n}) hold?`,
      answerDisplay: yes ? 'Yes' : 'No',
      check: booleanCheckAnswer(yes),
      strategy: ['Fermat’s little theorem says bᵖ⁻¹ ≡ 1 (mod p) for every prime p not dividing b. A composite n that still satisfies bⁿ⁻¹ ≡ 1 (mod n) is a Fermat pseudoprime to base b. Compute bⁿ⁻¹ mod n by repeated squaring.'],
      steps: [`Computing ${b}^${n - 1} mod ${n} by repeated squaring gives ${r}.`, yes ? `The result is 1, so ${n} is a pseudoprime to base ${b}: it passes the test even though it is composite.` : `The result is not 1, so the Fermat test with base ${b} correctly shows that ${n} is composite.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [multiplicativeOrder, primitiveRoots, discreteLogarithm, fermatPseudoprimes];
