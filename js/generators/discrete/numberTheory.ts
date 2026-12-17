// Discrete Mathematics, chapter 4: number theory (modular arithmetic, gcd, inverses,
// prime factorization, number bases and a toy version of RSA).
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { CheckAnswer, Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES } from './common.ts';

const TOPIC = 'numberTheory';

type Level = 'easy' | 'medium' | 'hard';

// --- Arithmetic helpers (all numbers here are small enough for exact doubles) ------------------

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

/** The mathematical remainder, always in 0..m-1 even for negative a. */
export const mod = (a: number, m: number): number => ((a % m) + m) % m;

export function modPow(base: number, exponent: number, m: number): number {
  let result = 1 % m;
  let b = mod(base, m);
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = (result * b) % m;
    b = (b * b) % m;
  }
  return result;
}

/** Returns [g, s, t] with a·s + b·t = g = gcd(a, b). */
export function extendedGcd(a: number, b: number): [number, number, number] {
  let [oldR, r] = [a, b];
  let [oldS, s] = [1, 0];
  let [oldT, t] = [0, 1];
  while (r !== 0) {
    const q = Math.floor(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  return [oldR, oldS, oldT];
}

/** The inverse of a modulo m (0..m-1), or null if gcd(a, m) ≠ 1. */
export function modInverse(a: number, m: number): number | null {
  const [g, s] = extendedGcd(mod(a, m), m);
  return g === 1 ? mod(s, m) : null;
}

export function factorize(n: number): [number, number][] {
  const factors: [number, number][] = [];
  let rest = n;
  for (let p = 2; p * p <= rest; p++) {
    let e = 0;
    while (rest % p === 0) {
      rest /= p;
      e++;
    }
    if (e > 0) factors.push([p, e]);
  }
  if (rest > 1) factors.push([rest, 1]);
  return factors;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number): string => (n === 1 ? '' : String(n).replace(/\d/g, (d) => SUPERSCRIPTS[Number(d)]));
const factorText = (factors: readonly [number, number][]): string => factors.map(([p, e]) => `${p}${sup(e)}`).join(' × ');

/** Lines of the Euclidean algorithm: "84 = 1·60 + 24", and so on down to remainder 0. */
function euclidLines(a: number, b: number): string[] {
  const lines: string[] = [];
  let [x, y] = [Math.max(a, b), Math.min(a, b)];
  while (y !== 0) {
    lines.push(`${x} = ${Math.floor(x / y)}·${y} + ${x % y}`);
    [x, y] = [y, x % y];
  }
  return lines;
}

/** Writes negative numbers with a true minus sign, and wrapped in parentheses when used inside a product or difference. */
const num = (n: number): string => (n < 0 ? `−${-n}` : String(n));
const paren = (n: number): string => (n < 0 ? `(${num(n)})` : String(n));

const yesNo = (value: boolean): string => (value ? 'Yes' : 'No');

// --- Remainders and modular arithmetic -----------------------------------------------------

type ModKind = 'remainder' | 'negative' | 'product' | 'power';

interface ModMeta {
  kind: ModKind;
  a: number;
  b: number;
  m: number;
}

function modAnswer({ kind, a, b, m }: ModMeta): number {
  switch (kind) {
    case 'remainder':
    case 'negative':
      return mod(a, m);
    case 'product':
      return mod(a * b, m);
    case 'power':
      return modPow(a, b, m);
  }
}

function modPrompt({ kind, a, b, m }: ModMeta): string {
  switch (kind) {
    case 'remainder':
    case 'negative':
      return `Find ${num(a)} mod ${m}, the remainder from 0 to ${m - 1} when ${num(a)} is divided by ${m}.`;
    case 'product':
      return `Find (${a} · ${b}) mod ${m}.`;
    case 'power':
      return `Find ${a}^${b} mod ${m}.`;
  }
}

const modArithmetic: ProblemGeneratorModule = {
  id: 'discrete.numberTheory.modArithmetic',
  grade: COURSE,
  topic: TOPIC,
  label: 'Modular Arithmetic',
  description: 'Compute remainders, including negative numbers, products and powers modulo m.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const level = difficulty as Level;
    const kind = randomChoice<ModKind>(rng, level === 'easy' ? ['remainder'] : level === 'medium' ? ['negative', 'product'] : ['power']);
    const meta: ModMeta =
      kind === 'remainder'
        ? { kind, a: randomInt(rng, 25, 250), b: 0, m: randomInt(rng, 3, 12) }
        : kind === 'negative'
          ? { kind, a: -randomInt(rng, 5, 80), b: 0, m: randomInt(rng, 3, 11) }
          : kind === 'product'
            ? { kind, a: randomInt(rng, 21, 99), b: randomInt(rng, 21, 99), m: randomInt(rng, 5, 13) }
            : { kind, a: randomInt(rng, 2, 9), b: randomInt(rng, 8, 21), m: randomInt(rng, 7, 31) };
    const answer = modAnswer(meta);
    return {
      promptText: modPrompt(meta),
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: modArithmetic.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as ModMeta;
    const { kind, a, b, m } = meta;
    const answer = modAnswer(meta);
    const strategy = [
      'a mod m is the remainder when a is divided by m, always a number from 0 to m − 1.',
      'You can reduce numbers modulo m at any point: (a·b) mod m = ((a mod m)·(b mod m)) mod m.',
    ];
    let workedSteps: string[];
    if (kind === 'remainder') {
      workedSteps = [`${a} = ${Math.floor(a / m)}·${m} + ${answer}.`, `The remainder is ${answer}.`];
    } else if (kind === 'negative') {
      const q = Math.floor(a / m);
      workedSteps = [
        `Divide so that the remainder is not negative: round the quotient down, ${num(a)}/${m} → ${num(q)}.`,
        `${num(a)} = (${num(q)})·${m} + ${answer}, and 0 ≤ ${answer} < ${m}.`,
        `So ${num(a)} mod ${m} = ${answer}. Remainders here are never negative.`,
      ];
    } else if (kind === 'product') {
      workedSteps = [
        `${a} mod ${m} = ${mod(a, m)} and ${b} mod ${m} = ${mod(b, m)}.`,
        `Multiply the remainders: ${mod(a, m)} · ${mod(b, m)} = ${mod(a, m) * mod(b, m)}.`,
        `${mod(a, m) * mod(b, m)} mod ${m} = ${answer}.`,
      ];
    } else {
      const bits: number[] = [];
      for (let e = b, p = 1; e > 0; e = Math.floor(e / 2), p *= 2) if (e % 2 === 1) bits.push(p);
      const top = Math.max(...bits);
      const squares: number[] = [];
      for (let p = 1, value = mod(a, m); p <= top; p *= 2, value = (value * value) % m) squares.push(value);
      const used = bits.map((p) => squares[Math.log2(p)]);
      workedSteps = [
        `Repeated squaring keeps numbers small. Write the exponent in powers of 2: ${b} = ${bits
          .slice()
          .reverse()
          .join(' + ')}.`,
        `Squares of ${a} mod ${m}: ${squares.map((v, i) => `${a}^${2 ** i} ≡ ${v}`).join(', ')}.`,
        `${a}^${b} = ${bits
          .slice()
          .reverse()
          .map((p) => `${a}^${p}`)
          .join(' · ')} ≡ ${used.slice().reverse().join(' · ')} (mod ${m}).`,
        `Multiplying and reducing as you go gives ${answer}.`,
      ];
    }
    return { strategy, workedSteps, finalAnswerDisplay: String(answer) };
  },
};

// --- Congruences -----------------------------------------------------------------------------

interface CongruenceMeta {
  /** 'plain': a ≡ b; 'square': a² ≡ b. */
  kind: 'plain' | 'square';
  a: number;
  b: number;
  m: number;
}

const congruenceHolds = ({ kind, a, b, m }: CongruenceMeta): boolean => mod(kind === 'square' ? a * a : a, m) === mod(b, m);

const congruenceCheck: ProblemGeneratorModule = {
  id: 'discrete.numberTheory.congruenceCheck',
  grade: COURSE,
  topic: TOPIC,
  label: 'Congruences',
  description: 'Decide whether two numbers are congruent modulo m, by checking that m divides their difference.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const level = difficulty as Level;
    const yes = rng() < 0.5;
    const m = randomInt(rng, 3, level === 'easy' ? 9 : 13);
    const offset = yes ? 0 : randomInt(rng, 1, m - 1);
    let meta: CongruenceMeta;
    if (level === 'hard') {
      const a = randomInt(rng, 4, 30);
      meta = { kind: 'square', a, b: mod(a * a, m) + m * randomInt(rng, 1, 9) + offset, m };
    } else {
      const a = level === 'easy' ? randomInt(rng, 5, 90) : -randomInt(rng, 2, 60) + (rng() < 0.5 ? 0 : 100);
      const k = randomInt(rng, 1, 8) * (rng() < 0.5 ? 1 : -1);
      meta = { kind: 'plain', a, b: a + k * m + offset, m };
    }
    const holds = congruenceHolds(meta);
    return {
      promptText: meta.kind === 'square' ? `Is ${meta.a}² ≡ ${meta.b} (mod ${meta.m})? Answer Yes or No.` : `Is ${num(meta.a)} ≡ ${num(meta.b)} (mod ${meta.m})? Answer Yes or No.`,
      answer: holds,
      answerDisplay: yesNo(holds),
      checkAnswer: booleanCheckAnswer(holds),
      meta: { generatorId: congruenceCheck.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as CongruenceMeta;
    const { kind, a, b, m } = meta;
    const holds = congruenceHolds(meta);
    const left = kind === 'square' ? a * a : a;
    const diff = left - b;
    return {
      strategy: ['a ≡ b (mod m) means m divides a − b, which is the same as a and b leaving the same remainder when divided by m.'],
      workedSteps: [
        ...(kind === 'square' ? [`${a}² = ${left}.`] : []),
        `${num(left)} − ${paren(b)} = ${num(diff)}.`,
        diff % m === 0 ? `${num(diff)} = ${num(diff / m)}·${m}, so ${m} divides ${num(diff)}.` : `${num(diff)} lies between the multiples ${num(Math.floor(diff / m) * m)} and ${num(Math.ceil(diff / m) * m)} of ${m}, so ${m} does not divide it.`,
        `Check with remainders: ${num(left)} mod ${m} = ${mod(left, m)} and ${num(b)} mod ${m} = ${mod(b, m)}.`,
        holds ? 'The remainders match, so the answer is Yes.' : 'The remainders differ, so the answer is No.',
      ],
      finalAnswerDisplay: yesNo(holds),
    };
  },
};

// --- Greatest common divisor and least common multiple --------------------------------------------

interface GcdMeta {
  kind: 'gcd' | 'lcm';
  a: number;
  b: number;
}

const gcdAnswer = ({ kind, a, b }: GcdMeta): number => (kind === 'gcd' ? gcd(a, b) : (a / gcd(a, b)) * b);

const gcdLcm: ProblemGeneratorModule = {
  id: 'discrete.numberTheory.gcdLcm',
  grade: COURSE,
  topic: TOPIC,
  label: 'GCD and LCM (Euclidean Algorithm)',
  description: 'Find the greatest common divisor with the Euclidean algorithm, and the least common multiple from it.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const level = difficulty as Level;
    const [gMin, gMax, cMin, cMax] = level === 'easy' ? [2, 9, 2, 9] : [3, 15, 5, 25];
    const g = randomInt(rng, gMin, gMax);
    let u = randomInt(rng, cMin, cMax);
    let v = randomInt(rng, cMin, cMax);
    for (let tries = 0; tries < 50 && (u === v || gcd(u, v) !== 1); tries++) {
      u = randomInt(rng, cMin, cMax);
      v = randomInt(rng, cMin, cMax);
    }
    if (u === v || gcd(u, v) !== 1) [u, v] = [cMax, cMax - 1];
    const meta: GcdMeta = { kind: level === 'hard' ? 'lcm' : 'gcd', a: g * Math.max(u, v), b: g * Math.min(u, v) };
    const answer = gcdAnswer(meta);
    return {
      promptText: meta.kind === 'gcd' ? `Find gcd(${meta.a}, ${meta.b}).` : `Find lcm(${meta.a}, ${meta.b}).`,
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: gcdLcm.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as GcdMeta;
    const { a, b } = meta;
    const g = gcd(a, b);
    const lines = euclidLines(a, b);
    const workedSteps = [
      'Euclidean algorithm: divide, then repeat with the divisor and the remainder.',
      ...lines.map((line) => `${line}.`),
      `The last nonzero remainder is ${g}, so gcd(${a}, ${b}) = ${g}.`,
    ];
    if (meta.kind === 'lcm') workedSteps.push(`lcm(${a}, ${b}) = ${a}·${b} ÷ ${g} = ${(a * b) / g}.`);
    return {
      strategy: [
        'gcd(a, b) = gcd(b, a mod b), so keep replacing the pair by (divisor, remainder) until the remainder is 0. The last nonzero remainder is the gcd.',
        'a·b = gcd(a, b) · lcm(a, b), which gives the lcm once you have the gcd.',
      ],
      workedSteps,
      finalAnswerDisplay: String(gcdAnswer(meta)),
    };
  },
};

// --- Modular inverses and linear congruences ------------------------------------------------------

interface InverseMeta {
  kind: 'inverse' | 'solve';
  a: number;
  b: number;
  m: number;
}

const inverseAnswer = ({ kind, a, b, m }: InverseMeta): number => {
  const inv = modInverse(a, m) as number;
  return kind === 'inverse' ? inv : mod(inv * b, m);
};

const modularInverse: ProblemGeneratorModule = {
  id: 'discrete.numberTheory.modularInverse',
  grade: COURSE,
  topic: TOPIC,
  label: 'Modular Inverses',
  description: 'Find the inverse of a number modulo m, and use it to solve a linear congruence.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const level = difficulty as Level;
    const m = level === 'easy' ? randomChoice(rng, [5, 7, 11, 13]) : randomInt(rng, 12, 45);
    let a = randomInt(rng, 2, m - 1);
    while (gcd(a, m) !== 1) a = randomInt(rng, 2, m - 1);
    const meta: InverseMeta = level === 'hard' ? { kind: 'solve', a, b: randomInt(rng, 1, m - 1), m } : { kind: 'inverse', a, b: 0, m };
    const answer = inverseAnswer(meta);
    return {
      promptText:
        meta.kind === 'inverse'
          ? `Find the inverse of ${a} modulo ${m}: the number x from 1 to ${m - 1} with ${a}·x ≡ 1 (mod ${m}).`
          : `Solve ${a}x ≡ ${meta.b} (mod ${m}). Give the solution x from 0 to ${m - 1}.`,
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: modularInverse.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as InverseMeta;
    const { kind, a, b, m } = meta;
    const inv = modInverse(a, m) as number;
    const [, s, t] = extendedGcd(a, m);
    const workedSteps = [
      `gcd(${a}, ${m}) = 1, so an inverse exists. Run the Euclidean algorithm:`,
      ...euclidLines(m, a).map((line) => `${line}.`),
      `Working backward (extended Euclid) gives ${a}·${paren(s)} + ${m}·${paren(t)} = 1.`,
      `Taking this mod ${m}: ${a}·${paren(s)} ≡ 1, so the inverse is ${num(s)} mod ${m} = ${inv}.`,
      `Check: ${a}·${inv} = ${a * inv} = ${Math.floor((a * inv) / m)}·${m} + ${mod(a * inv, m)}.`,
    ];
    if (kind === 'solve') {
      workedSteps.push(`Multiply both sides of ${a}x ≡ ${b} by ${inv}: x ≡ ${inv}·${b} = ${inv * b}.`, `${inv * b} mod ${m} = ${inverseAnswer(meta)}.`);
    }
    return {
      strategy: [
        'a has an inverse modulo m exactly when gcd(a, m) = 1. The inverse x satisfies a·x ≡ 1 (mod m).',
        'For small m, just try multiples of a. For larger m, use the extended Euclidean algorithm to write 1 = a·s + m·t; then s is the inverse.',
        'To solve ax ≡ b, multiply both sides by the inverse of a.',
      ],
      workedSteps,
      finalAnswerDisplay: String(inverseAnswer(meta)),
    };
  },
};

// --- Prime factorization --------------------------------------------------------------------------

type FactorKind = 'largest' | 'divisors' | 'totient';

interface FactorMeta {
  kind: FactorKind;
  n: number;
}

function factorAnswer({ kind, n }: FactorMeta): number {
  const factors = factorize(n);
  switch (kind) {
    case 'largest':
      return factors[factors.length - 1][0];
    case 'divisors':
      return factors.reduce((count, [, e]) => count * (e + 1), 1);
    case 'totient':
      return factors.reduce((phi, [p, e]) => phi * p ** (e - 1) * (p - 1), 1);
  }
}

const primeFactorization: ProblemGeneratorModule = {
  id: 'discrete.numberTheory.primeFactorization',
  grade: COURSE,
  topic: TOPIC,
  label: 'Prime Factorization',
  description: 'Use the prime factorization of n to find its largest prime factor, number of divisors, or φ(n).',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const level = difficulty as Level;
    const primes = [2, 3, 5, 7, 11, 13];
    const [count, limit, kinds]: [number, number, FactorKind[]] =
      level === 'easy' ? [2, 120, ['largest', 'divisors']] : level === 'medium' ? [2, 500, ['divisors', 'totient']] : [3, 3000, ['divisors', 'totient']];
    let n = 0;
    for (let tries = 0; tries < 200; tries++) {
      const chosen: number[] = [];
      while (chosen.length < count) {
        const p = randomChoice(rng, primes);
        if (!chosen.includes(p)) chosen.push(p);
      }
      n = chosen.reduce((product, p) => product * p ** randomInt(rng, 1, 3), 1);
      if (n >= 12 && n <= limit) break;
      n = 0;
    }
    if (n === 0) n = count === 2 ? 72 : 360;
    const kind = randomChoice(rng, kinds);
    const meta: FactorMeta = { kind, n };
    const answer = factorAnswer(meta);
    const prompt = {
      largest: `Find the largest prime factor of ${n}.`,
      divisors: `How many positive divisors does ${n} have?`,
      totient: `Find φ(${n}), the number of integers from 1 to ${n} that have no common factor with ${n} other than 1.`,
    }[kind];
    return {
      promptText: prompt,
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: primeFactorization.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as FactorMeta;
    const factors = factorize(meta.n);
    const steps = [`Factor ${meta.n}: ${meta.n} = ${factorText(factors)}.`];
    if (meta.kind === 'largest') {
      steps.push(`The largest prime in the factorization is ${factors[factors.length - 1][0]}.`);
    } else if (meta.kind === 'divisors') {
      steps.push(`Add 1 to each exponent: ${factors.map(([, e]) => `(${e} + 1)`).join(' · ')}.`, `${factors.map(([, e]) => e + 1).join(' × ')} = ${factorAnswer(meta)} divisors.`);
    } else {
      steps.push(
        `For each prime power p^e, use p^(e−1)·(p − 1): ${factors.map(([p, e]) => `${p}^${e - 1}·${p - 1} = ${p ** (e - 1) * (p - 1)}`).join(', ')}.`,
        `Multiply them: ${factors.map(([p, e]) => p ** (e - 1) * (p - 1)).join(' × ')} = ${factorAnswer(meta)}.`,
      );
    }
    return {
      strategy: [
        'Every integer above 1 is a product of primes in exactly one way. Divide out the smallest prime again and again.',
        'If n = p₁^e₁ · p₂^e₂ ⋯, then n has (e₁ + 1)(e₂ + 1)⋯ positive divisors, and φ(n) = ∏ p^(e−1)(p − 1).',
      ],
      workedSteps: steps,
      finalAnswerDisplay: String(factorAnswer(meta)),
    };
  },
};

// --- Number bases -----------------------------------------------------------------------------------

type BaseKind = 'toBinary' | 'fromBinary' | 'toHex' | 'fromHex' | 'binaryToHex';

interface BaseMeta {
  kind: BaseKind;
  n: number;
}

const DIGITS = '0123456789abcdef';

/** Compares what the student typed to the expected digits, forgiving spaces, case, 0b/0x and leading zeros. */
function baseDigitsCheckAnswer(expected: string, prefix: RegExp): CheckAnswer {
  return (userInput) => {
    if (typeof userInput !== 'string') return false;
    const cleaned = userInput.toLowerCase().replace(/[\s_]/g, '').replace(prefix, '').replace(/^0+(?=.)/, '');
    return cleaned !== '' && cleaned === expected;
  };
}

function baseAnswer({ kind, n }: BaseMeta): { display: string; check: CheckAnswer } {
  switch (kind) {
    case 'toBinary':
      return { display: n.toString(2), check: baseDigitsCheckAnswer(n.toString(2), /^0b/) };
    case 'toHex':
    case 'binaryToHex':
      return { display: n.toString(16).toUpperCase(), check: baseDigitsCheckAnswer(n.toString(16), /^0x/) };
    default:
      return { display: String(n), check: integerCheckAnswer(n) };
  }
}

function basePrompt({ kind, n }: BaseMeta): string {
  switch (kind) {
    case 'toBinary':
      return `Write ${n} in binary (base 2).`;
    case 'fromBinary':
      return `Convert the binary number ${n.toString(2)} to decimal.`;
    case 'toHex':
      return `Write ${n} in hexadecimal (base 16). Use the letters A–F for the digits 10–15.`;
    case 'fromHex':
      return `Convert the hexadecimal number ${n.toString(16).toUpperCase()} to decimal.`;
    case 'binaryToHex':
      return `Convert the binary number ${n.toString(2)} to hexadecimal. Use the letters A–F for the digits 10–15.`;
  }
}

const baseConversion: ProblemGeneratorModule = {
  id: 'discrete.numberTheory.baseConversion',
  grade: COURSE,
  topic: TOPIC,
  label: 'Number Bases',
  description: 'Convert between decimal, binary and hexadecimal.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const level = difficulty as Level;
    const kind = randomChoice<BaseKind>(rng, level === 'easy' ? ['toBinary', 'fromBinary'] : level === 'medium' ? ['toBinary', 'toHex', 'fromBinary'] : ['fromHex', 'binaryToHex', 'toHex']);
    const n = level === 'easy' ? randomInt(rng, 5, 31) : level === 'medium' ? randomInt(rng, 32, 255) : randomInt(rng, 100, 4095);
    const meta: BaseMeta = { kind, n };
    const { display, check } = baseAnswer(meta);
    return {
      promptText: basePrompt(meta),
      answer: display,
      answerDisplay: display,
      checkAnswer: check,
      meta: { generatorId: baseConversion.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as BaseMeta;
    const { kind, n } = meta;
    const steps: string[] = [];
    const divide = (base: number): void => {
      let rest = n;
      const remainders: string[] = [];
      while (rest > 0) {
        steps.push(`${rest} = ${Math.floor(rest / base)}·${base} + ${rest % base}${rest % base > 9 ? ` (digit ${DIGITS[rest % base].toUpperCase()})` : ''}`);
        remainders.push(DIGITS[rest % base].toUpperCase());
        rest = Math.floor(rest / base);
      }
      steps.push(`Read the remainders from last to first: ${remainders.reverse().join('')}.`);
    };
    const expand = (text: string, base: number): void => {
      const digits = [...text];
      const terms = digits.map((d, i) => `${parseInt(d, base)}·${base}^${digits.length - 1 - i}`);
      const values = digits.map((d, i) => parseInt(d, base) * base ** (digits.length - 1 - i));
      steps.push(`${text} = ${terms.join(' + ')}.`, `= ${values.join(' + ')} = ${n}.`);
    };
    if (kind === 'toBinary') divide(2);
    else if (kind === 'toHex') divide(16);
    else if (kind === 'fromBinary') expand(n.toString(2), 2);
    else if (kind === 'fromHex') expand(n.toString(16).toUpperCase(), 16);
    else {
      const bits = n.toString(2).padStart(Math.ceil(n.toString(2).length / 4) * 4, '0');
      const groups = bits.match(/.{4}/g) as string[];
      steps.push(`Group the bits in fours from the right: ${groups.join(' ')}.`, ...groups.map((g) => `${g} = ${parseInt(g, 2)}${parseInt(g, 2) > 9 ? ` = ${DIGITS[parseInt(g, 2)].toUpperCase()}` : ''}.`));
    }
    return {
      strategy: [
        'To write n in base b, divide by b repeatedly. The remainders are the digits, read from the last division back to the first.',
        'To read a number in base b, multiply each digit by the matching power of b and add.',
        'Four binary digits make exactly one hexadecimal digit, so converting between those two is just regrouping.',
      ],
      workedSteps: steps,
      finalAnswerDisplay: baseAnswer(meta).display,
    };
  },
};

// --- Toy RSA -------------------------------------------------------------------------------------------

type RsaKind = 'phi' | 'privateKey' | 'encrypt';

interface RsaMeta {
  kind: RsaKind;
  p: number;
  q: number;
  e: number;
  message: number;
}

const rsaPhi = ({ p, q }: RsaMeta): number => (p - 1) * (q - 1);

function rsaAnswer(meta: RsaMeta): number {
  if (meta.kind === 'phi') return rsaPhi(meta);
  if (meta.kind === 'privateKey') return modInverse(meta.e, rsaPhi(meta)) as number;
  return modPow(meta.message, meta.e, meta.p * meta.q);
}

function randomRsa(rng: Rng, kind: RsaKind): RsaMeta {
  const primes = kind === 'phi' ? [3, 5, 7, 11, 13] : [5, 7, 11, 13];
  let p = randomChoice(rng, primes);
  let q = randomChoice(rng, primes);
  while (q === p) q = randomChoice(rng, primes);
  if (p > q) [p, q] = [q, p];
  const phi = (p - 1) * (q - 1);
  const exponents = [3, 5, 7, 11, 13, 17].filter((e) => e < phi && gcd(e, phi) === 1);
  const e = randomChoice(rng, exponents);
  return { kind, p, q, e, message: randomInt(rng, 2, p * q - 2) };
}

const rsa: ProblemGeneratorModule = {
  id: 'discrete.numberTheory.rsa',
  grade: COURSE,
  topic: TOPIC,
  label: 'RSA by Hand',
  description: 'Work through a small RSA example: φ(n), the private key, and encryption.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const kind = ({ easy: 'phi', medium: 'privateKey', hard: 'encrypt' } as Record<string, RsaKind>)[difficulty];
    const meta = randomRsa(rng, kind);
    const answer = rsaAnswer(meta);
    const { p, q, e, message } = meta;
    const prompt = {
      phi: `In a toy RSA system the primes are p = ${p} and q = ${q}, so n = pq = ${p * q}. Find φ(n) = (p − 1)(q − 1).`,
      privateKey: `A toy RSA system has p = ${p}, q = ${q} and public exponent e = ${e}. Find the private exponent d, the number from 1 to φ(n) − 1 with e·d ≡ 1 (mod φ(n)).`,
      encrypt: `A toy RSA system has n = ${p}·${q} = ${p * q} and public exponent e = ${e}. Encrypt the message M = ${message}: find M^e mod n.`,
    }[kind];
    return {
      promptText: prompt,
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: rsa.id, difficulty, ...meta },
    };
  },
  explain(raw): Explanation {
    const meta = raw as unknown as RsaMeta;
    const { kind, p, q, e, message } = meta;
    const n = p * q;
    const phi = rsaPhi(meta);
    const steps = [`φ(n) = (${p} − 1)(${q} − 1) = ${p - 1} · ${q - 1} = ${phi}.`];
    if (kind === 'privateKey') {
      const d = rsaAnswer(meta);
      steps.push(`Find the inverse of ${e} mod ${phi}: gcd(${e}, ${phi}) = 1, and extended Euclid gives d = ${d}.`, `Check: ${e}·${d} = ${e * d} = ${Math.floor((e * d) / phi)}·${phi} + ${mod(e * d, phi)}.`);
    } else if (kind === 'encrypt') {
      steps.push(`Compute ${message}^${e} mod ${n} by repeated squaring, reducing mod ${n} at every step.`, `${message}^${e} mod ${n} = ${rsaAnswer(meta)}.`);
    }
    return {
      strategy: [
        'RSA picks two primes p and q, sets n = pq and φ(n) = (p − 1)(q − 1), and chooses a public exponent e with gcd(e, φ(n)) = 1.',
        'The private exponent d is the inverse of e modulo φ(n). A message M is encrypted as M^e mod n and decrypted as C^d mod n.',
      ],
      workedSteps: steps,
      finalAnswerDisplay: String(rsaAnswer(meta)),
    };
  },
};

export const generators: ProblemGeneratorModule[] = [modArithmetic, congruenceCheck, gcdLcm, modularInverse, primeFactorization, baseConversion, rsa];
