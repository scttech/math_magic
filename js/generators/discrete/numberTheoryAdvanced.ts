// Discrete Mathematics, chapter 4 (continued): the Chinese remainder theorem, Fermat's little theorem
// and Euler's generalization, and using both together to compute large powers modulo pq.
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { factorize, gcd, mod, modInverse, modPow } from './numberTheory.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'numberTheory';

const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

/**
 * Solves x ≡ a1 (mod m1) and x ≡ a2 (mod m2) by trying x = a1, a1 + m1, a1 + 2·m1, … The answer is
 * [x, lcm] with 0 ≤ x < lcm, or null when there is no solution.
 */
export function crtPair(a1: number, m1: number, a2: number, m2: number): [number, number] | null {
  const L = lcm(m1, m2);
  for (let k = 0; k < m2 / gcd(m1, m2); k++) {
    const x = mod(a1, m1) + m1 * k;
    if (mod(x - a2, m2) === 0) return [x % L, L];
  }
  return null;
}

/** Solves a whole system, combining the congruences one at a time. */
export function crtSystem(residues: readonly number[], moduli: readonly number[]): [number, number] | null {
  let current: [number, number] | null = [mod(residues[0], moduli[0]), moduli[0]];
  for (let i = 1; i < moduli.length && current; i++) current = crtPair(current[0], current[1], residues[i], moduli[i]);
  return current;
}

export function totient(n: number): number {
  return factorize(n).reduce((phi, [p]) => (phi / p) * (p - 1), n);
}

const PRIMES = [3, 5, 7, 11, 13, 17, 19, 23];
const isPrime = (n: number): boolean => n > 1 && factorize(n).length === 1 && factorize(n)[0][1] === 1;

/** The steps that combine two congruences with coprime moduli. */
function combineSteps(a1: number, m1: number, a2: number, m2: number): { steps: string[]; x: number; M: number } {
  const [x, M] = crtPair(a1, m1, a2, m2) as [number, number];
  const k = (x - mod(a1, m1)) / m1;
  const t = modInverse(mod(m1, m2), m2);
  const diff = mod(a2 - a1, m2);
  const steps = [
    `Write x = ${mod(a1, m1)} + ${m1}k, which satisfies the first congruence. Put it in the second: ${mod(a1, m1)} + ${m1}k ≡ ${a2} (mod ${m2}), so ${m1}k ≡ ${diff} (mod ${m2}).`,
    t === null ? `Try k = 0, 1, 2, …: k = ${k} works.` : `The inverse of ${mod(m1, m2)} mod ${m2} is ${t}, so k ≡ ${t}·${diff} ≡ ${mod(t * diff, m2)} (mod ${m2}); take k = ${k}.`,
    `Then x = ${mod(a1, m1)} + ${m1}·${k} = ${x}, so the solutions are x ≡ ${x} (mod ${M}).`,
  ];
  return { steps, x, M };
}

const congruenceText = (a: number, m: number): string => `x ≡ ${a} (mod ${m})`;

// --- The Chinese remainder theorem -------------------------------------------------------------------------------------------------------

interface CrtMeta extends Record<string, unknown> {
  kind: 'pair' | 'count' | 'triple' | 'solvable';
  a: number[];
  m: number[];
  n: number;
}

const COPRIME_TRIPLES = [[3, 4, 5], [3, 5, 7], [4, 5, 7], [2, 3, 5], [5, 7, 9], [3, 7, 8], [4, 7, 9], [5, 6, 7], [3, 5, 8], [2, 5, 9]];
const SHARED_PAIRS = [[4, 6], [6, 9], [6, 10], [4, 10], [6, 8], [9, 12], [10, 15], [12, 18], [8, 12]];

function coprimePair(rng: () => number, hi: number): [number, number] {
  for (;;) {
    const m1 = randomInt(rng, 2, hi);
    const m2 = randomInt(rng, 3, hi);
    if (m1 !== m2 && gcd(m1, m2) === 1) return [m1, m2];
  }
}

const CRT_STRATEGY = [
  'The Chinese remainder theorem: if the moduli m₁, m₂, … are pairwise coprime, the system x ≡ a₁ (mod m₁), x ≡ a₂ (mod m₂), … has exactly one solution modulo M = m₁m₂⋯, so exactly one x with 0 ≤ x < M.',
  'To solve, write the first congruence as x = a₁ + m₁k and substitute into the second to get a congruence for k. Solve it with a modular inverse, and substitute back. For three congruences, combine the first two into a single congruence and repeat.',
  'If the moduli share a factor g = gcd(m₁, m₂), a solution exists only when a₁ ≡ a₂ (mod g), and then it is unique modulo lcm(m₁, m₂).',
];

const chineseRemainder = makeGenerator<CrtMeta>({
  topic: TOPIC,
  id: 'chineseRemainder',
  label: 'Chinese Remainder Theorem',
  description: 'Solve systems of congruences with coprime moduli, count solutions in a range, and decide whether a system with shared factors is solvable.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const [m1, m2] = coprimePair(rng, 7);
      return { kind: 'pair', a: [randomInt(rng, 0, m1 - 1), randomInt(rng, 0, m2 - 1)], m: [m1, m2], n: 0 };
    }
    if (level === 'medium') {
      const [m1, m2] = coprimePair(rng, 13);
      const a = [randomInt(rng, 0, m1 - 1), randomInt(rng, 0, m2 - 1)];
      return rng() < 0.55 ? { kind: 'pair', a, m: [m1, m2], n: 0 } : { kind: 'count', a, m: [m1, m2], n: randomInt(rng, 150, 500) };
    }
    if (rng() < 0.6) {
      const m = randomChoice(rng, COPRIME_TRIPLES);
      return { kind: 'triple', a: m.map((x) => randomInt(rng, 0, x - 1)), m, n: 0 };
    }
    const [m1, m2] = randomChoice(rng, SHARED_PAIRS);
    const g = gcd(m1, m2);
    const a1 = randomInt(rng, 0, m1 - 1);
    const a2 = rng() < 0.5 ? mod(a1 + g * randomInt(rng, 1, 5), m2) : mod(a1 + randomInt(rng, 1, g - 1) + g * randomInt(rng, 0, 4), m2);
    return { kind: 'solvable', a: [a1, a2], m: [m1, m2], n: 0 };
  },
  build({ kind, a, m, n }) {
    const strategy = CRT_STRATEGY;
    if (kind === 'solvable') {
      const solution = crtPair(a[0], m[0], a[1], m[1]);
      const g = gcd(m[0], m[1]);
      return {
        prompt: `Does the system ${congruenceText(a[0], m[0])}, ${congruenceText(a[1], m[1])} have a solution?`,
        answerDisplay: solution ? 'Yes' : 'No',
        check: booleanCheckAnswer(solution !== null),
        strategy,
        steps: [`gcd(${m[0]}, ${m[1]}) = ${g}, so a solution exists only if ${a[0]} ≡ ${a[1]} (mod ${g}).`, `${a[0]} mod ${g} = ${mod(a[0], g)} and ${a[1]} mod ${g} = ${mod(a[1], g)}, which are ${solution ? 'equal' : 'different'}.${solution ? ` A solution exists: x ≡ ${solution[0]} (mod ${solution[1]}). Yes.` : ' So there is no solution. No.'}`],
      };
    }
    if (kind === 'triple') {
      const first = combineSteps(a[0], m[0], a[1], m[1]);
      const second = combineSteps(first.x, first.M, a[2], m[2]);
      return {
        prompt: `Find the smallest non-negative integer x with ${a.map((r, i) => congruenceText(r, m[i])).join(', ')}.`,
        answerDisplay: String(second.x),
        check: integerCheckAnswer(second.x),
        strategy,
        steps: [`First combine ${congruenceText(a[0], m[0])} and ${congruenceText(a[1], m[1])}.`, ...first.steps, `Now combine ${congruenceText(first.x, first.M)} with ${congruenceText(a[2], m[2])}.`, ...second.steps],
      };
    }
    const { steps, x, M } = combineSteps(a[0], m[0], a[1], m[1]);
    if (kind === 'count') {
      const answer = x < n ? Math.floor((n - 1 - x) / M) + 1 : 0;
      return {
        prompt: `How many integers x with 0 ≤ x < ${n} satisfy both ${congruenceText(a[0], m[0])} and ${congruenceText(a[1], m[1])}?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [...steps, `The solutions are ${x}, ${x + M}, ${x + 2 * M}, … in steps of ${M}. Those below ${n} number ⌊(${n} − 1 − ${x})/${M}⌋ + 1 = ${answer}.`],
      };
    }
    return {
      prompt: `Find the smallest non-negative integer x with ${congruenceText(a[0], m[0])} and ${congruenceText(a[1], m[1])}.`,
      answerDisplay: String(x),
      check: integerCheckAnswer(x),
      strategy,
      steps,
    };
  },
});

// --- Fermat's little theorem and Euler's theorem -----------------------------------------------------------------------------------------

interface FermatMeta extends Record<string, unknown> {
  kind: 'oneRule' | 'pRule' | 'bigExponent' | 'inverse' | 'euler' | 'fermatTest';
  a: number;
  n: number;
  k: number;
}

const COMPOSITE_MODULI = [10, 12, 14, 15, 18, 20, 21, 24, 25, 26, 28, 30, 35, 36, 40, 45];
// Composites for the test, with pseudoprimes to base 2 (341 = 11·31 and 561 = 3·11·17) among them.
const TEST_NUMBERS = [9, 15, 21, 25, 27, 33, 35, 45, 49, 55, 91, 341, 561, 11, 13, 17, 19, 23, 29, 31, 37, 41];

const FERMAT_STRATEGY = [
  'Fermat’s little theorem: if p is prime and p does not divide a, then a^(p−1) ≡ 1 (mod p). Also a^p ≡ a (mod p) for every integer a.',
  'So exponents can be reduced modulo p − 1: if k = q(p − 1) + r then a^k ≡ (a^(p−1))^q · a^r ≡ a^r (mod p). The inverse of a mod p is a^(p−2). Euler’s theorem extends this to any modulus n: if gcd(a, n) = 1 then a^φ(n) ≡ 1 (mod n).',
  'Fermat test: if a^(n−1) mod n ≠ 1 for some a coprime to n, then n is certainly composite. The converse can fail: some composite numbers, such as 341, pass the test for a = 2.',
];

const fermatLittle = makeGenerator<FermatMeta>({
  topic: TOPIC,
  id: 'fermatLittle',
  label: 'Fermat’s Little Theorem',
  description: 'Reduce exponents with Fermat’s little theorem and Euler’s theorem, find inverses with a^(p−2), and use the Fermat primality test.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const p = randomChoice(rng, PRIMES);
      return rng() < 0.4 ? { kind: 'oneRule', a: randomInt(rng, 2, p - 1), n: p, k: 0 } : { kind: 'pRule', a: randomInt(rng, 2, 3 * p), n: p, k: 0 };
    }
    if (level === 'medium') {
      const p = randomChoice(rng, PRIMES.slice(1, 7));
      if (rng() < 0.6) return { kind: 'bigExponent', a: randomInt(rng, 2, p - 1), n: p, k: randomInt(rng, 3 * (p - 1) + 1, 400) };
      return { kind: 'inverse', a: randomInt(rng, 2, p - 1), n: p, k: 0 };
    }
    if (rng() < 0.5) {
      const n = randomChoice(rng, COMPOSITE_MODULI);
      const a = randomChoice(rng, Array.from({ length: n - 2 }, (_, i) => i + 2).filter((x) => gcd(x, n) === 1));
      return { kind: 'euler', a, n, k: randomInt(rng, 40, 400) };
    }
    return { kind: 'fermatTest', a: 2, n: randomChoice(rng, TEST_NUMBERS), k: 0 };
  },
  build({ kind, a, n, k }) {
    const strategy = FERMAT_STRATEGY;
    const make = (prompt: string, display: string, check: ReturnType<typeof integerCheckAnswer>, steps: string[]) => ({ prompt, answerDisplay: display, check, strategy, steps });
    if (kind === 'oneRule') return make(`What is ${a}^${n - 1} mod ${n}? (${n} is prime.)`, '1', integerCheckAnswer(1), [`${n} is prime and does not divide ${a}, so Fermat’s little theorem gives ${a}^(${n} − 1) ≡ 1 (mod ${n}).`, `The remainder is 1.`]);
    if (kind === 'pRule') {
      const answer = mod(a, n);
      return make(`What is ${a}^${n} mod ${n}? (${n} is prime.)`, String(answer), integerCheckAnswer(answer), [`By Fermat’s little theorem, a^p ≡ a (mod p) for every integer a, so ${a}^${n} ≡ ${a} (mod ${n}).`, `${a} mod ${n} = ${answer}.`]);
    }
    if (kind === 'bigExponent') {
      const r = k % (n - 1);
      const q = (k - r) / (n - 1);
      const answer = modPow(a, k, n);
      return make(`What is ${a}^${k} mod ${n}? (${n} is prime.)`, String(answer), integerCheckAnswer(answer), [`${a}^${n - 1} ≡ 1 (mod ${n}), so reduce the exponent mod ${n - 1}: ${k} = ${q}·${n - 1} + ${r}.`, `${a}^${k} ≡ (${a}^${n - 1})^${q} · ${a}^${r} ≡ ${a}^${r} (mod ${n}).`, `${a}^${r} mod ${n} = ${modPow(a, r, n)}.`]);
    }
    if (kind === 'inverse') {
      const answer = modPow(a, n - 2, n);
      return make(`Use Fermat’s little theorem to find the inverse of ${a} modulo ${n}, a number from 1 to ${n - 1}. (${n} is prime.)`, String(answer), integerCheckAnswer(answer), [`Since ${a}^(${n} − 1) ≡ 1, we have ${a} · ${a}^(${n} − 2) ≡ 1, so the inverse is ${a}^${n - 2} mod ${n}.`, `${a}^${n - 2} mod ${n} = ${answer}. Check: ${a} · ${answer} = ${a * answer} = ${Math.floor((a * answer) / n)}·${n} + 1.`]);
    }
    if (kind === 'euler') {
      const phi = totient(n);
      const r = k % phi;
      const answer = modPow(a, k, n);
      return make(`What is ${a}^${k} mod ${n}? (Hint: gcd(${a}, ${n}) = 1, so use Euler’s theorem.)`, String(answer), integerCheckAnswer(answer), [`φ(${n}) = ${totient(n)}, and gcd(${a}, ${n}) = 1, so ${a}^${phi} ≡ 1 (mod ${n}).`, `Reduce the exponent: ${k} = ${(k - r) / phi}·${phi} + ${r}, so ${a}^${k} ≡ ${a}^${r} (mod ${n}).`, `${a}^${r} mod ${n} = ${answer}.`]);
    }
    const value = modPow(a, n - 1, n);
    const shows = value !== 1;
    const prime = isPrime(n);
    return make(`Compute ${a}^${n - 1} mod ${n}. Does the result prove that ${n} is composite? (Answer yes if it proves it, no if not.)`, shows ? 'Yes' : 'No', booleanCheckAnswer(shows), shows ? [`${a}^${n - 1} mod ${n} = ${value}, which is not 1.`, `If ${n} were prime, Fermat’s little theorem would force the result to be 1 (since ${n} does not divide ${a}). So ${n} is composite. Yes.`] : [`${a}^${n - 1} mod ${n} = 1.`, prime ? `This is what Fermat’s little theorem predicts for a prime, but a result of 1 never proves primality. It does not prove ${n} is composite. No.` : `A result of 1 does not prove ${n} is composite, even though ${n} = ${factorize(n).map(([p, e]) => (e === 1 ? p : `${p}^${e}`)).join(' · ')} actually is: it passes the test for a = ${a}. No.`]);
  },
});

// --- Powers modulo pq with both theorems --------------------------------------------------------------------------------------------------

interface PowerMeta extends Record<string, unknown> {
  a: number;
  k: number;
  p: number;
  q: number;
}

const CRT_POWER_STRATEGY = [
  'To compute a^k mod pq for primes p and q: find the remainder modulo p and modulo q separately, then combine them with the Chinese remainder theorem.',
  'Modulo a prime p (not dividing a), reduce the exponent mod p − 1 using Fermat’s little theorem: a^k ≡ a^(k mod (p−1)) (mod p). Then solve x ≡ r₁ (mod p), x ≡ r₂ (mod q) for the unique x below pq.',
];

const crtPower = makeGenerator<PowerMeta>({
  topic: TOPIC,
  id: 'crtPower',
  label: 'Powers Modulo pq (Fermat and CRT)',
  description: 'Compute a large power modulo a product of two primes by working modulo each prime and combining the results.',
  makeMeta(level, rng) {
    const pool = level === 'easy' ? [3, 5, 7] : level === 'medium' ? [3, 5, 7, 11, 13] : [5, 7, 11, 13, 17, 19, 23];
    const p = randomChoice(rng, pool);
    const q = randomChoice(rng, pool.filter((x) => x !== p));
    const n = p * q;
    const a = randomChoice(rng, Array.from({ length: Math.min(n - 2, 13) }, (_, i) => i + 2).filter((x) => gcd(x, n) === 1));
    const k = level === 'easy' ? randomInt(rng, 20, 150) : level === 'medium' ? randomInt(rng, 100, 600) : randomInt(rng, 300, 3000);
    return { a, k, p: Math.min(p, q), q: Math.max(p, q) };
  },
  build({ a, k, p, q }) {
    const n = p * q;
    const reduce = (prime: number) => {
      const r = k % (prime - 1);
      return { r, value: modPow(a, k, prime), line: `Mod ${prime}: ${a}^${prime - 1} ≡ 1, and ${k} = ${(k - r) / (prime - 1)}·${prime - 1} + ${r}, so ${a}^${k} ≡ ${a}^${r} ≡ ${modPow(a, k, prime)} (mod ${prime}).` };
    };
    const first = reduce(p);
    const second = reduce(q);
    const combined = combineSteps(first.value, p, second.value, q);
    const answer = modPow(a, k, n);
    return {
      prompt: `Compute ${a}^${k} mod ${n}. (Note ${n} = ${p} · ${q}, where ${p} and ${q} are prime.)`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy: CRT_POWER_STRATEGY,
      steps: [first.line, second.line, `So x ≡ ${first.value} (mod ${p}) and x ≡ ${second.value} (mod ${q}). Combine them.`, ...combined.steps, `Therefore ${a}^${k} mod ${n} = ${answer}.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [chineseRemainder, fermatLittle, crtPower];

export const _internal = { combineSteps };
