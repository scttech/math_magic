// Discrete Mathematics, section 2.4: sequences and summations (terms of arithmetic, geometric and
// quadratic sequences, closed forms for sums, double sums, telescoping sums and products).
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { integerCheckAnswer, rationalCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'sequences';

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export function reduceFraction(num: number, den: number): [number, number] {
  const g = gcd(num, den) || 1;
  const sign = den < 0 ? -1 : 1;
  return [(sign * num) / g, (sign * den) / g];
}
const fractionText = ([n, d]: [number, number]): string => (d === 1 ? String(n) : `${n}/${d}`);
const minus = (n: number): string => (n < 0 ? `−${-n}` : String(n));

/** A linear expression in i, such as 3i + 2 or 5i − 4. */
export function linearText(c: number, d: number, v = 'i'): string {
  const head = c === 1 ? v : c === -1 ? `−${v}` : `${c}${v}`;
  if (d === 0) return head;
  return `${head} ${d < 0 ? '−' : '+'} ${Math.abs(d)}`;
}

const first = (list: readonly number[], n: number): string => list.slice(0, n).map(minus).join(', ');

/** pn² + qn + c with unit coefficients dropped. */
export function quadraticText(p: number, q: number, c: number): string {
  const parts = [`${p === 1 ? '' : p}n²`];
  if (q !== 0) parts.push(`${q < 0 ? '−' : '+'} ${Math.abs(q) === 1 ? '' : Math.abs(q)}n`);
  if (c !== 0) parts.push(`${c < 0 ? '−' : '+'} ${Math.abs(c)}`);
  return parts.join(' ');
}

// --- Terms of a sequence --------------------------------------------------------------------------------------------------------

export const arithmeticTerm = (a: number, d: number, n: number): number => a + (n - 1) * d;
export const geometricTerm = (a: number, r: number, n: number): number => a * r ** (n - 1);
/** The n-th term of the sequence p n² + q n + c. */
export const quadraticTerm = (p: number, q: number, c: number, n: number): number => p * n * n + q * n + c;

interface TermMeta extends Record<string, unknown> {
  kind: 'arithmetic' | 'findIndex' | 'geometric' | 'quadratic';
  a: number;
  d: number;
  k: number;
  c: number;
}

const TERM_STRATEGY = [
  'A sequence is a list a₁, a₂, a₃, … An arithmetic sequence adds a fixed difference d each time, so aₙ = a₁ + (n − 1)d. A geometric sequence multiplies by a fixed ratio r, so aₙ = a₁·r^(n−1).',
  'If the first differences are not constant but the second differences (differences of the differences) are, the terms follow a quadratic aₙ = pn² + qn + c, where the second difference equals 2p. Use the first terms to solve for p, q and c.',
];

const sequenceTerms = makeGenerator<TermMeta>({
  topic: TOPIC,
  id: 'sequenceTerms',
  label: 'Terms of Arithmetic, Geometric and Quadratic Sequences',
  description: 'Find a far-off term of an arithmetic, geometric or quadratic sequence, or find which term has a given value.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const a = randomInt(rng, -5, 12);
      const d = randomChoice(rng, [2, 3, 4, 5, 6, 7, -2, -3, -4]);
      return rng() < 0.5 ? { kind: 'arithmetic', a, d, k: randomInt(rng, 12, 60), c: 0 } : { kind: 'findIndex', a, d, k: randomInt(rng, 8, 50), c: 0 };
    }
    if (level === 'medium') return { kind: 'geometric', a: randomInt(rng, 1, 5), d: randomChoice(rng, [2, 3, 4, -2, -3]), k: randomInt(rng, 5, 9), c: 0 };
    return { kind: 'quadratic', a: randomInt(rng, 1, 3), d: randomInt(rng, -3, 5), k: randomInt(rng, 8, 15), c: randomInt(rng, -5, 9) };
  },
  build({ kind, a, d, k, c }) {
    const strategy = TERM_STRATEGY;
    if (kind === 'arithmetic') {
      const terms = [0, 1, 2, 3].map((i) => arithmeticTerm(a, d, i + 1));
      const answer = arithmeticTerm(a, d, k);
      return {
        prompt: `An arithmetic sequence starts ${first(terms, 4)}, … (so a₁ = ${minus(a)}). What is its ${k}th term?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [`The common difference is d = ${minus(terms[1])} − ${terms[0] < 0 ? `(${minus(terms[0])})` : terms[0]} = ${minus(d)}.`, `aₙ = a₁ + (n − 1)d, so a${k} = ${minus(a)} + ${k - 1}·${d < 0 ? `(${minus(d)})` : d} = ${minus(answer)}.`],
      };
    }
    if (kind === 'findIndex') {
      const terms = [0, 1, 2, 3].map((i) => arithmeticTerm(a, d, i + 1));
      const value = arithmeticTerm(a, d, k);
      return {
        prompt: `An arithmetic sequence starts ${first(terms, 4)}, … Which term of the sequence equals ${minus(value)}? (Give the position n.)`,
        answerDisplay: String(k),
        check: integerCheckAnswer(k),
        strategy,
        steps: [`The common difference is d = ${minus(d)}, and aₙ = ${minus(a)} + (n − 1)·${d < 0 ? `(${minus(d)})` : d}.`, `Set ${minus(a)} + (n − 1)·${d < 0 ? `(${minus(d)})` : d} = ${minus(value)}: n − 1 = ${minus(value - a)}/${d < 0 ? `(${minus(d)})` : d} = ${k - 1}, so n = ${k}.`],
      };
    }
    if (kind === 'geometric') {
      const terms = [0, 1, 2, 3].map((i) => geometricTerm(a, d, i + 1));
      const answer = geometricTerm(a, d, k);
      return {
        prompt: `A geometric sequence starts ${first(terms, 4)}, … What is its ${k}th term?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [`The common ratio is r = ${minus(terms[1])}/${terms[0]} = ${minus(d)}.`, `aₙ = a₁·r^(n−1), so a${k} = ${a}·${d < 0 ? `(${minus(d)})` : d}^${k - 1} = ${minus(answer)}.`],
      };
    }
    const p = a;
    const q = d;
    const terms = [1, 2, 3, 4].map((n) => quadraticTerm(p, q, c, n));
    const diffs = [terms[1] - terms[0], terms[2] - terms[1], terms[3] - terms[2]];
    const second = [diffs[1] - diffs[0], diffs[2] - diffs[1]];
    const answer = quadraticTerm(p, q, c, k);
    return {
      prompt: `A sequence starts ${first(terms, 4)}, … and its second differences are constant (so aₙ is a quadratic in n). What is its ${k}th term?`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy,
      steps: [`First differences: ${first(diffs, 3)}. Second differences: ${first(second, 2)}, so 2p = ${second[0]} and p = ${p}.`, `Then q = (a₂ − a₁) − 3p = ${minus(diffs[0])} − ${3 * p} = ${minus(q)}, and c = a₁ − p − q = ${minus(c)}.`, `So aₙ = ${quadraticText(p, q, c)}, and a${k} = ${minus(answer)}.`],
    };
  },
});

// --- Closed forms for sums ---------------------------------------------------------------------------------------------------------

export const sumOfSquares = (n: number): number => (n * (n + 1) * (2 * n + 1)) / 6;
export const sumOfCubes = (n: number): number => ((n * (n + 1)) / 2) ** 2;
export const geometricSum = (a: number, r: number, n: number): number => (a * (r ** (n + 1) - 1)) / (r - 1);

interface SumMeta extends Record<string, unknown> {
  kind: 'sigmaLinear' | 'fromTerms' | 'geometric' | 'squares' | 'cubes' | 'squaresRange' | 'infinite';
  a: number;
  b: number;
  m: number;
  n: number;
}

const SUM_STRATEGY = [
  'Arithmetic series: the sum of N terms is N(first + last)/2. Geometric series: Σ_{i=0}^{n} a·rⁱ = a(r^(n+1) − 1)/(r − 1) for r ≠ 1, and when |r| < 1 the infinite sum is a/(1 − r).',
  'Useful closed forms: Σ_{i=1}^{n} i = n(n + 1)/2, Σ i² = n(n + 1)(2n + 1)/6 and Σ i³ = (n(n + 1)/2)². To sum from m to n, subtract the sum up to m − 1 from the sum up to n.',
];

const seriesSums = makeGenerator<SumMeta>({
  topic: TOPIC,
  id: 'seriesSums',
  label: 'Summations and Closed Forms',
  description: 'Evaluate arithmetic and geometric series, sums of squares and cubes, and infinite geometric series.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      if (rng() < 0.5) {
        const a = randomInt(rng, 1, 6);
        return { kind: 'sigmaLinear', a, b: randomInt(rng, -3, 7), m: randomInt(rng, 1, 5), n: randomInt(rng, 8, 40) };
      }
      return { kind: 'fromTerms', a: randomInt(rng, 1, 12), b: randomChoice(rng, [2, 3, 4, 5, 7]), m: 0, n: randomInt(rng, 10, 40) };
    }
    if (level === 'medium') {
      const roll = rng();
      if (roll < 0.4) return { kind: 'geometric', a: 1, b: randomInt(rng, 2, 4), m: 0, n: randomInt(rng, 4, 9) };
      return roll < 0.75 ? { kind: 'squares', a: 0, b: 0, m: 1, n: randomInt(rng, 5, 30) } : { kind: 'cubes', a: 0, b: 0, m: 1, n: randomInt(rng, 4, 20) };
    }
    const roll = rng();
    if (roll < 0.35) return { kind: 'squaresRange', a: 0, b: 0, m: randomInt(rng, 3, 12), n: randomInt(rng, 15, 40) };
    if (roll < 0.7) return { kind: 'geometric', a: randomInt(rng, 2, 5), b: randomChoice(rng, [2, 3, -2, -3]), m: 0, n: randomInt(rng, 5, 9) };
    return { kind: 'infinite', a: randomInt(rng, 1, 9), b: randomInt(rng, 2, 5), m: 0, n: 0 };
  },
  build({ kind, a, b, m, n }) {
    const strategy = SUM_STRATEGY;
    switch (kind) {
      case 'sigmaLinear': {
        const count = n - m + 1;
        const firstTerm = a * m + b;
        const lastTerm = a * n + b;
        const answer = (count * (firstTerm + lastTerm)) / 2;
        return {
          prompt: `Evaluate the sum of ${linearText(a, b)} as i runs from ${m} to ${n}.`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`The terms form an arithmetic sequence with ${count} terms, from ${minus(firstTerm)} (at i = ${m}) to ${minus(lastTerm)} (at i = ${n}).`, `Sum = ${count}·(${minus(firstTerm)} + ${minus(lastTerm)})/2 = ${minus(answer)}.`],
        };
      }
      case 'fromTerms': {
        const answer = (n * (2 * a + (n - 1) * b)) / 2;
        return {
          prompt: `What is the sum of the first ${n} terms of the arithmetic sequence ${a}, ${a + b}, ${a + 2 * b}, …?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`The common difference is ${b}, so the ${n}th term is ${a} + ${n - 1}·${b} = ${arithmeticTerm(a, b, n)}.`, `Sum = ${n}·(${a} + ${arithmeticTerm(a, b, n)})/2 = ${answer}.`],
        };
      }
      case 'geometric': {
        const answer = geometricSum(a, b, n);
        const text = a === 1 ? `${b < 0 ? `(${minus(b)})` : b}ⁱ` : `${a}·${b < 0 ? `(${minus(b)})` : b}ⁱ`;
        return {
          prompt: `Evaluate the sum of ${text} as i runs from 0 to ${n}.`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`This is a geometric series with first term ${a}, ratio r = ${minus(b)} and ${n + 1} terms.`, `Sum = ${a}·(${b < 0 ? `(${minus(b)})` : b}^${n + 1} − 1)/(${minus(b)} − 1) = ${a}·${minus(b ** (n + 1) - 1)}/${minus(b - 1)} = ${minus(answer)}.`],
        };
      }
      case 'squares': {
        const answer = sumOfSquares(n);
        return {
          prompt: `Evaluate 1² + 2² + 3² + … + ${n}².`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`Use Σ i² = n(n + 1)(2n + 1)/6 with n = ${n}.`, `${n}·${n + 1}·${2 * n + 1}/6 = ${answer}.`],
        };
      }
      case 'cubes': {
        const answer = sumOfCubes(n);
        return {
          prompt: `Evaluate 1³ + 2³ + 3³ + … + ${n}³.`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`Use Σ i³ = (n(n + 1)/2)² with n = ${n}.`, `(${n}·${n + 1}/2)² = ${(n * (n + 1)) / 2}² = ${answer}.`],
        };
      }
      case 'squaresRange': {
        const answer = sumOfSquares(n) - sumOfSquares(m - 1);
        return {
          prompt: `Evaluate ${m}² + ${m + 1}² + … + ${n}² (the sum of i² for i from ${m} to ${n}).`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`Sum from ${m} to ${n} = (sum from 1 to ${n}) − (sum from 1 to ${m - 1}).`, `${sumOfSquares(n)} − ${sumOfSquares(m - 1)} = ${answer}.`],
        };
      }
      default: {
        const [num, den] = reduceFraction(a * b, b - 1);
        return {
          prompt: `Evaluate the infinite sum of ${a}·(1/${b})ⁱ as i runs from 0 to ∞. (Give a whole number or a fraction.)`,
          answerDisplay: fractionText([num, den]),
          check: rationalCheckAnswer(num, den),
          strategy,
          steps: [`Geometric series with first term ${a} and ratio r = 1/${b}, and |r| < 1, so the sum is a/(1 − r).`, `${a}/(1 − 1/${b}) = ${a}/(${b - 1}/${b}) = ${a * b}/${b - 1}${num / den === a * b / (b - 1) && den !== b - 1 ? ` = ${fractionText([num, den])}` : ''}.`],
        };
      }
    }
  },
});

// --- Double sums, telescoping sums and products -------------------------------------------------------------------------------------------

interface AdvancedMeta extends Record<string, unknown> {
  kind: 'difference' | 'product' | 'linear' | 'triangular' | 'telescopeSum' | 'telescopeProduct' | 'squareProduct';
  a: number;
  b: number;
  m: number;
  n: number;
}

export function doubleSumLinear(a: number, b: number, m: number, n: number): number {
  let total = 0;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) total += a * i + b * j;
  return total;
}

const ADV_STRATEGY = [
  'A double sum is evaluated from the inside out: sum over j first (treating i as a constant), then sum the result over i. When the terms factor, Σᵢ Σⱼ f(i)g(j) = (Σ f(i))(Σ g(j)).',
  'A telescoping sum collapses because consecutive terms cancel: Σ_{i=a}^{n} (f(i+1) − f(i)) = f(n + 1) − f(a), and 1/(i(i+1)) = 1/i − 1/(i+1). A telescoping product cancels the same way, for example Π (i + 1)/i = (n + 1)/1.',
];

const advancedSums = makeGenerator<AdvancedMeta>({
  topic: TOPIC,
  id: 'advancedSums',
  label: 'Double Sums and Telescoping',
  description: 'Evaluate double sums, telescoping sums and telescoping products.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      return rng() < 0.5 ? { kind: 'difference', a: 0, b: 0, m: 1, n: randomInt(rng, 5, 30) } : { kind: 'product', a: 0, b: 0, m: randomInt(rng, 2, 6), n: randomInt(rng, 2, 6) };
    }
    if (level === 'medium') {
      return rng() < 0.55 ? { kind: 'linear', a: randomInt(rng, 1, 5), b: randomInt(rng, 1, 5), m: randomInt(rng, 2, 7), n: randomInt(rng, 2, 7) } : { kind: 'triangular', a: 0, b: 0, m: 1, n: randomInt(rng, 3, 15) };
    }
    const roll = rng();
    if (roll < 0.4) return { kind: 'telescopeSum', a: 0, b: 0, m: randomInt(rng, 1, 5), n: randomInt(rng, 6, 30) };
    if (roll < 0.7) return { kind: 'telescopeProduct', a: 0, b: 0, m: 1, n: randomInt(rng, 4, 30) };
    return { kind: 'squareProduct', a: 0, b: 0, m: 2, n: randomInt(rng, 3, 20) };
  },
  build({ kind, a, b, m, n }) {
    const strategy = ADV_STRATEGY;
    switch (kind) {
      case 'difference': {
        const answer = (n + 1) ** 2 - 1;
        return {
          prompt: `Evaluate the sum of ((i + 1)² − i²) as i runs from 1 to ${n}.`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: ['The sum telescopes: (2² − 1²) + (3² − 2²) + … + ((n + 1)² − n²), and everything cancels except the ends.', `It equals (n + 1)² − 1² = ${n + 1}² − 1 = ${answer}.`],
        };
      }
      case 'product': {
        const answer = ((m * (m + 1)) / 2) * ((n * (n + 1)) / 2);
        return {
          prompt: `Evaluate the double sum of i·j for i from 1 to ${m} and j from 1 to ${n}.`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`The terms factor: the sum is (1 + … + ${m})·(1 + … + ${n}).`, `${(m * (m + 1)) / 2} · ${(n * (n + 1)) / 2} = ${answer}.`],
        };
      }
      case 'linear': {
        const answer = doubleSumLinear(a, b, m, n);
        return {
          prompt: `Evaluate the double sum of (${a}i + ${b}j) for i from 1 to ${m} and j from 1 to ${n}.`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`Split it: ${a}·${n}·(1 + … + ${m}) + ${b}·${m}·(1 + … + ${n}), because each i appears ${n} times and each j appears ${m} times.`, `${a}·${n}·${(m * (m + 1)) / 2} + ${b}·${m}·${(n * (n + 1)) / 2} = ${a * n * ((m * (m + 1)) / 2)} + ${b * m * ((n * (n + 1)) / 2)} = ${answer}.`],
        };
      }
      case 'triangular': {
        const answer = (n * (n + 1) * (n + 2)) / 6;
        return {
          prompt: `Evaluate the double sum of j for i from 1 to ${n} and j from 1 to i (the inner sum runs up to i).`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: ['The inner sum is j = 1..i of j = i(i + 1)/2.', `The outer sum of i(i + 1)/2 for i = 1..${n} equals n(n + 1)(n + 2)/6 = ${n}·${n + 1}·${n + 2}/6 = ${answer}.`],
        };
      }
      case 'telescopeSum': {
        const [num, den] = reduceFraction(n + 1 - m, m * (n + 1));
        return {
          prompt: `Evaluate the sum of 1/(i(i + 1)) as i runs from ${m} to ${n}. (Give a fraction in lowest terms.)`,
          answerDisplay: fractionText([num, den]),
          check: rationalCheckAnswer(num, den),
          strategy,
          steps: ['Write 1/(i(i + 1)) = 1/i − 1/(i + 1). The sum telescopes to the first and last pieces.', `1/${m} − 1/${n + 1} = ${n + 1 - m}/${m * (n + 1)}${den !== m * (n + 1) ? ` = ${fractionText([num, den])}` : ''}.`],
        };
      }
      case 'telescopeProduct': {
        const answer = n + 1;
        return {
          prompt: `Evaluate the product of (i + 1)/i as i runs from 1 to ${n}.`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: ['The product is (2/1)(3/2)(4/3)⋯((n + 1)/n). Each numerator cancels the next denominator.', `Only ${n + 1} (the last numerator) over 1 (the first denominator) is left: ${answer}.`],
        };
      }
      default: {
        const [num, den] = reduceFraction(n + 1, 2 * n);
        return {
          prompt: `Evaluate the product of (1 − 1/i²) as i runs from 2 to ${n}. (Give a fraction in lowest terms.)`,
          answerDisplay: fractionText([num, den]),
          check: rationalCheckAnswer(num, den),
          strategy,
          steps: ['Write 1 − 1/i² = (i − 1)(i + 1)/i² = ((i − 1)/i)·((i + 1)/i). The product splits into two telescoping products.', `The first is 1/n and the second is (n + 1)/2, so the result is (n + 1)/(2n) = ${n + 1}/${2 * n}${den !== 2 * n ? ` = ${fractionText([num, den])}` : ''}.`],
        };
      }
    }
  },
});

export const generators: ProblemGeneratorModule[] = [sequenceTerms, seriesSums, advancedSums];

export const _internal = { linearText, fractionText };
