// Discrete Mathematics, sections 1.7–1.8: proof methods and strategy (choosing a technique, what to
// assume and what to reach, variants of a conditional, counterexamples, proof by cases on
// residues, parity reasoning and irrationality).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { CheckAnswer, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer, keywordCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'proofs';

const yesNo = (value: boolean): string => (value ? 'Yes' : 'No');
const LETTERS = ['a', 'b', 'c', 'd'];

/** Accepts a single option letter such as b, (b), B. or B). */
const letterCheck = (expected: string): CheckAnswer => (input) => {
  if (typeof input !== 'string') return false;
  const match = input.trim().toLowerCase().match(/^\(?([a-d])[).:]?$/);
  return match !== null && match[1] === expected;
};

export const isPrime = (n: number): boolean => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};

const smallestFactor = (n: number): number => {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return n;
};

// --- What to assume, what to reach ------------------------------------------------------------------------------------------------------

export interface Conditional {
  p: string;
  notP: string;
  q: string;
  notQ: string;
}

export const CONDITIONALS: Conditional[] = [
  { p: 'n² is even', notP: 'n² is odd', q: 'n is even', notQ: 'n is odd' },
  { p: '3n + 2 is even', notP: '3n + 2 is odd', q: 'n is even', notQ: 'n is odd' },
  { p: 'n² is divisible by 3', notP: 'n² is not divisible by 3', q: 'n is divisible by 3', notQ: 'n is not divisible by 3' },
  { p: 'a + b ≥ 100', notP: 'a + b < 100', q: 'a ≥ 50 or b ≥ 50', notQ: 'a < 50 and b < 50' },
  { p: 'n² is divisible by 5', notP: 'n² is not divisible by 5', q: 'n is divisible by 5', notQ: 'n is not divisible by 5' },
  { p: 'xy is irrational', notP: 'xy is rational', q: 'x is irrational or y is irrational', notQ: 'x and y are both rational' },
  { p: 'the sum of integers a and b is odd', notP: 'the sum of a and b is even', q: 'one of a and b is even and the other is odd', notQ: 'a and b are both even or both odd' },
];

export const METHODS = ['direct proof', 'proof by contrapositive', 'proof by contradiction'] as const;

interface SetupMeta extends Record<string, unknown> {
  statement: number;
  method: number;
  ask: 'assume' | 'reach';
  order: number[];
}

const SETUP_STRATEGY = [
  "To prove 'if p then q': a direct proof assumes p and shows q. A proof by contrapositive assumes ¬q and shows ¬p (the contrapositive ¬q → ¬p is logically equivalent). A proof by contradiction assumes p and ¬q together, and derives a contradiction, a statement that is both true and false.",
  'Negating "a or b" gives "not a and not b", and negating "a and b" gives "not a or not b" (De Morgan). Check carefully that your assumption is the exact negation.',
];

const proofSetup = makeGenerator<SetupMeta>({
  topic: TOPIC,
  id: 'proofSetup',
  label: 'Setting Up a Proof',
  description: 'For a conditional statement, say what a direct proof, a proof by contrapositive or a proof by contradiction assumes at the start and what it must reach.',
  makeMeta(level, rng) {
    const statement = randomInt(rng, 0, CONDITIONALS.length - 1);
    const order = shuffle(rng, [0, 1, 2, 3]);
    if (level === 'easy') return { statement, method: randomInt(rng, 0, 1), ask: 'assume', order };
    if (level === 'medium') return { statement, method: randomInt(rng, 0, 2), ask: 'assume', order };
    return { statement, method: randomInt(rng, 0, 2), ask: 'reach', order };
  },
  build({ statement, method, ask, order }) {
    const c = CONDITIONALS[statement];
    const text = `If ${c.p}, then ${c.q}.`;
    // Base options, indexed 0..3.
    const assumeOptions = [c.p, c.notQ, `${c.p}, and also ${c.notQ}`, c.q];
    const reachOptions = [c.q, c.notP, 'a contradiction (a statement that is both true and false)', c.p];
    const options = ask === 'assume' ? assumeOptions : reachOptions;
    const correctBase = ask === 'assume' ? [0, 1, 2][method] : [0, 1, 2][method];
    const shown = order.map((i) => options[i]);
    const letter = LETTERS[order.indexOf(correctBase)];
    const name = METHODS[method];
    const lines = shown.map((o, i) => `(${LETTERS[i]}) ${o}`).join('   ');
    const reason =
      ask === 'assume'
        ? [`A ${name} of "if p then q" starts by assuming ${['p', '¬q', 'p and ¬q'][method]}.`, `Here p is "${c.p}", q is "${c.q}", and ¬q is "${c.notQ}".`]
        : [`A ${name} of "if p then q" ends by reaching ${['q', '¬p', 'a contradiction'][method]}.`, `Here q is "${c.q}" and ¬p is "${c.notP}".`];
    return {
      prompt: `You want to prove the statement "${text}" using a ${name}. ${ask === 'assume' ? 'What do you assume at the start?' : 'What do you need to reach at the end?'} Answer with a letter. ${lines}`,
      answerDisplay: letter,
      check: letterCheck(letter),
      strategy: SETUP_STRATEGY,
      steps: [...reason, `That is option (${letter}): ${shown[order.indexOf(correctBase)]}.`],
    };
  },
});

// --- Choosing a technique ------------------------------------------------------------------------------------------------------------------------

export type Technique = 'direct' | 'contrapositive' | 'contradiction' | 'cases' | 'induction' | 'counterexample';

export const TECHNIQUE_NAMES: Record<Technique, string> = {
  direct: 'direct proof',
  contrapositive: 'proof by contrapositive',
  contradiction: 'proof by contradiction',
  cases: 'proof by cases',
  induction: 'mathematical induction',
  counterexample: 'a counterexample',
};

const TECHNIQUE_SPELLINGS: Record<Technique, string[]> = {
  direct: ['direct', 'direct proof', 'a direct proof'],
  contrapositive: ['contrapositive', 'proof by contrapositive', 'a proof by contrapositive', 'contraposition', 'by contrapositive'],
  contradiction: ['contradiction', 'proof by contradiction', 'a proof by contradiction', 'by contradiction', 'reductio ad absurdum'],
  cases: ['cases', 'proof by cases', 'a proof by cases', 'case analysis', 'by cases', 'proof by exhaustion'],
  induction: ['induction', 'mathematical induction', 'proof by induction', 'by induction'],
  counterexample: ['counterexample', 'a counterexample', 'by counterexample', 'disproof by counterexample'],
};

export interface Claim {
  text: string;
  technique: Technique;
  why: string;
}

export const CLAIMS: Claim[] = [
  { text: 'The sum of two even integers is even.', technique: 'direct', why: 'Write the two integers as 2a and 2b; their sum 2(a + b) is visibly even. No trick is needed.' },
  { text: 'The product of two odd integers is odd.', technique: 'direct', why: 'Write them as 2a + 1 and 2b + 1 and multiply out: 2(2ab + a + b) + 1, which is odd.' },
  { text: 'If the square of an integer is even, then the integer is even.', technique: 'contrapositive', why: 'Assuming n² even gives little to work with, but the contrapositive (n odd, so n² odd) is a short direct calculation.' },
  { text: 'If 3n + 2 is even, then n is even.', technique: 'contrapositive', why: 'Prove the contrapositive: if n is odd then 3n + 2 is odd, which follows at once from n = 2k + 1.' },
  { text: 'If n² is divisible by 5, then n is divisible by 5.', technique: 'contrapositive', why: 'Showing that n not divisible by 5 forces n² not divisible by 5 is easier than working backward from n².' },
  { text: '√2 is irrational.', technique: 'contradiction', why: 'Assume √2 = a/b in lowest terms and derive that a and b are both even, contradicting lowest terms.' },
  { text: 'There are infinitely many prime numbers.', technique: 'contradiction', why: 'Assume there are finitely many, multiply them all and add 1, and obtain a number with no prime factor, a contradiction.' },
  { text: 'The sum of a rational number and an irrational number is irrational.', technique: 'contradiction', why: 'If the sum were rational, subtracting the rational number would make the irrational number rational: a contradiction.' },
  { text: 'For every integer n, the number n² + n is even.', technique: 'cases', why: 'Split into n even and n odd. In both cases n(n + 1) is a product with an even factor.' },
  { text: 'For every real number x, |x| ≥ x.', technique: 'cases', why: 'Split into x ≥ 0 (then |x| = x) and x < 0 (then |x| > 0 > x).' },
  { text: 'For every integer n, n³ − n is divisible by 3.', technique: 'cases', why: 'Check the three cases n ≡ 0, 1 and 2 (mod 3): each gives n³ − n ≡ 0 (mod 3).' },
  { text: '1 + 2 + … + n = n(n + 1)/2 for every positive integer n.', technique: 'induction', why: 'A statement about every positive integer that builds on the previous one: check n = 1, then add n + 1 to both sides.' },
  { text: '7ⁿ − 1 is divisible by 6 for every positive integer n.', technique: 'induction', why: 'Write 7^(k+1) − 1 = 7(7^k − 1) + 6 and use the inductive hypothesis.' },
  { text: '2ⁿ > n for every positive integer n.', technique: 'induction', why: 'Check n = 1, then 2^(k+1) = 2·2^k > 2k ≥ k + 1.' },
  { text: 'Every prime number is odd.', technique: 'counterexample', why: 'The claim is false: 2 is a prime number that is even.' },
  { text: 'For every positive integer n, n² + n + 41 is prime.', technique: 'counterexample', why: 'The claim is false: n = 40 gives 40² + 40 + 41 = 1681 = 41².' },
  { text: 'If a² = b², then a = b.', technique: 'counterexample', why: 'The claim is false: a = 1 and b = −1 have equal squares but are not equal.' },
  { text: 'Every positive integer is the sum of two perfect squares.', technique: 'counterexample', why: 'The claim is false: 3 is not 0 + 0, 0 + 1, 1 + 1 or any other sum of two squares (0 and 1 are the only squares below 3).' },
];

interface MethodMeta extends Record<string, unknown> {
  claim: number;
}

const METHOD_STRATEGY = [
  'Direct proof: assume the hypothesis and calculate your way to the conclusion. Contrapositive: when the hypothesis gives you little to work with, prove "not q implies not p" instead. Contradiction: assume the statement is false and derive an impossibility; natural for "irrational", "no largest" and "infinitely many".',
  'Cases: split into a few exhaustive possibilities such as even/odd or the residues mod 3. Induction: for "for every positive integer n" statements where n + 1 builds on n. Counterexample: to refute "for all x", one example where it fails is enough. (If a claim looks too good to be true, test small cases.)',
];

const proofMethodChoice = makeGenerator<MethodMeta>({
  topic: TOPIC,
  id: 'proofMethodChoice',
  label: 'Choosing a Proof Technique',
  description: 'Pick the most natural technique (direct, contrapositive, contradiction, cases, induction or counterexample) for a statement.',
  makeMeta(level, rng) {
    const techniques: Technique[] = level === 'easy' ? ['direct', 'induction', 'counterexample'] : level === 'medium' ? ['contrapositive', 'cases', 'contradiction'] : ['direct', 'contrapositive', 'contradiction', 'cases', 'induction', 'counterexample'];
    const pool = CLAIMS.map((c, i) => ({ c, i })).filter(({ c }) => techniques.includes(c.technique));
    return { claim: randomChoice(rng, pool).i };
  },
  build({ claim }) {
    const c = CLAIMS[claim];
    return {
      prompt: `Which proof technique is the most natural for dealing with this statement? (Some statements are false, and then the technique shows that.) Statement: "${c.text}" Choose one: direct proof, contrapositive, contradiction, cases, induction, or counterexample.`,
      answerDisplay: TECHNIQUE_NAMES[c.technique],
      check: keywordCheckAnswer(TECHNIQUE_SPELLINGS[c.technique]),
      strategy: METHOD_STRATEGY,
      steps: [c.why, `So the natural technique is ${TECHNIQUE_NAMES[c.technique]}.`],
    };
  },
});

// --- The converse, inverse and contrapositive --------------------------------------------------------------------------------------------------

/** Does "if n is divisible by a then n is divisible by b" hold for every positive integer tested? */
export function divisibilityImplication(a: number, b: number, limit = 2000): { holds: boolean; counterexample: number | null } {
  for (let n = 1; n <= limit; n++) if (n % a === 0 && n % b !== 0) return { holds: false, counterexample: n };
  return { holds: true, counterexample: null };
}

/** The inverse "if n is not divisible by a then n is not divisible by b". */
export function inverseHolds(a: number, b: number, limit = 2000): { holds: boolean; counterexample: number | null } {
  for (let n = 1; n <= limit; n++) if (n % a !== 0 && n % b === 0) return { holds: false, counterexample: n };
  return { holds: true, counterexample: null };
}

type Variant = 'original' | 'converse' | 'inverse' | 'contrapositive';

interface VariantMeta extends Record<string, unknown> {
  variant: Variant;
  a: number;
  b: number;
}

const VARIANT_STRATEGY = [
  'For "if p then q": the converse is "if q then p", the inverse is "if ¬p then ¬q", and the contrapositive is "if ¬q then ¬p". A statement is logically equivalent to its contrapositive, and the converse is equivalent to the inverse, but the statement and its converse are not equivalent in general.',
  'For divisibility, "if n is divisible by a then n is divisible by b" holds for every n exactly when b divides a. To show a statement is false, give a single n that satisfies the hypothesis and not the conclusion.',
];

const conditionalVariants = makeGenerator<VariantMeta>({
  topic: TOPIC,
  id: 'conditionalVariants',
  label: 'Converse, Inverse and Contrapositive',
  description: 'Decide whether a divisibility statement or one of its converse, inverse or contrapositive is true for every positive integer.',
  makeMeta(level, rng) {
    const pool = [2, 3, 4, 6, 8, 9, 12, 5, 10, 15];
    for (let tries = 0; tries < 200; tries++) {
      const a = randomChoice(rng, pool);
      const b = randomChoice(rng, pool);
      if (a === b) continue;
      const related = a % b === 0 || b % a === 0;
      if (level !== 'hard' && !related) continue;
      const variant = level === 'easy' ? 'original' : level === 'medium' ? randomChoice(rng, ['converse', 'inverse'] as const) : randomChoice(rng, ['inverse', 'contrapositive', 'converse', 'original'] as const);
      return { variant, a, b };
    }
    return { variant: 'converse', a: 6, b: 3 };
  },
  build({ variant, a, b }) {
    const hyp = (x: number, negate: boolean): string => `n is ${negate ? 'not ' : ''}divisible by ${x}`;
    const forms: Record<Variant, string> = {
      original: `If ${hyp(a, false)}, then ${hyp(b, false)}.`,
      converse: `If ${hyp(b, false)}, then ${hyp(a, false)}.`,
      inverse: `If ${hyp(a, true)}, then ${hyp(b, true)}.`,
      contrapositive: `If ${hyp(b, true)}, then ${hyp(a, true)}.`,
    };
    const original = divisibilityImplication(a, b);
    const inverse = inverseHolds(a, b);
    const converse = divisibilityImplication(b, a);
    const result = variant === 'original' || variant === 'contrapositive' ? original : variant === 'converse' ? converse : inverse;
    const witness = result.counterexample;
    const equivalence = variant === 'contrapositive' ? 'The contrapositive is equivalent to the original statement, so it is true exactly when "if divisible by a then divisible by b" is, which needs b to divide a.' : variant === 'inverse' ? 'The inverse is the contrapositive of the converse, so it is true exactly when the converse is true.' : variant === 'converse' ? `The converse is true exactly when ${a} divides ${b}.` : `The statement is true exactly when ${b} divides ${a}.`;
    return {
      prompt: `Is the following statement true for every positive integer n? "${forms[variant]}" (Yes or No)`,
      answerDisplay: yesNo(result.holds),
      check: booleanCheckAnswer(result.holds),
      strategy: VARIANT_STRATEGY,
      steps: [equivalence, result.holds ? `Here the divisibility works out, so the statement is true: Yes.` : `It fails for n = ${witness}, which makes the hypothesis true and the conclusion false. So the statement is false: No.`],
    };
  },
});

// --- Counterexamples --------------------------------------------------------------------------------------------------------------------------------

interface CounterMeta extends Record<string, unknown> {
  kind: 'quadratic' | 'linear' | 'power' | 'named';
  a: number;
  b: number;
  named: number;
}

const NAMED_CLAIMS: { text: string; fails: (n: number) => boolean; domain: string; note: (n: number) => string }[] = [
  { text: 'n² + n + 41 is prime for every positive integer n', fails: (n) => !isPrime(n * n + n + 41), domain: 'positive integers n', note: (n) => `n² + n + 41 = ${n * n + n + 41} = ${smallestFactor(n * n + n + 41)} · ${(n * n + n + 41) / smallestFactor(n * n + n + 41)}` },
  { text: '2ⁿ − 1 is prime for every prime n', fails: (n) => isPrime(n) && !isPrime(2 ** n - 1), domain: 'primes n', note: (n) => `2^${n} − 1 = ${2 ** n - 1} = ${smallestFactor(2 ** n - 1)} · ${(2 ** n - 1) / smallestFactor(2 ** n - 1)}` },
  { text: '2^(2ⁿ) + 1 is prime for every positive integer n', fails: (n) => n <= 5 && !isPrime(2 ** 2 ** n + 1), domain: 'positive integers n', note: (n) => `2^(2^${n}) + 1 = ${2 ** 2 ** n + 1} = ${smallestFactor(2 ** 2 ** n + 1)} · ${(2 ** 2 ** n + 1) / smallestFactor(2 ** 2 ** n + 1)}` },
  { text: 'n² < 2ⁿ for every positive integer n', fails: (n) => n * n >= 2 ** n, domain: 'positive integers n', note: (n) => `n² = ${n * n} is not less than 2^${n} = ${2 ** n}` },
];

/** The smallest positive n for which a "for all n" claim fails, or null if none is found. */
export function firstFailure(fails: (n: number) => boolean, limit = 100): number | null {
  for (let n = 1; n <= limit; n++) if (fails(n)) return n;
  return null;
}

const COUNTER_STRATEGY = [
  'A universal claim "for every n, P(n)" is disproved by a single counterexample, an n where P(n) is false. To find the smallest, test n = 1, 2, 3, … in order until the claim fails. A pattern that holds for many cases (like Euler’s n² + n + 41) can still fail.',
  'For primality, check small divisors; for inequalities, compare both sides directly. Remember that failing at one value is enough, even though the claim held for all smaller ones.',
];

const counterexamples = makeGenerator<CounterMeta>({
  topic: TOPIC,
  id: 'counterexamples',
  label: 'Finding Counterexamples',
  description: 'Find the smallest value of n that disproves a claim about primes or inequalities.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      if (rng() < 0.5) {
        for (let tries = 0; tries < 200; tries++) {
          const a = randomInt(rng, 2, 9);
          const b = randomInt(rng, 1, 9);
          const first = firstFailure((n) => !isPrime(a * n + b));
          if (first !== null && first <= 8 && first >= 2) return { kind: 'linear', a, b, named: 0 };
        }
      }
      for (let tries = 0; tries < 300; tries++) {
        const k = randomInt(rng, 2, 5);
        const a = randomInt(rng, 1, 40);
        const first = firstFailure((n) => n ** k > a * 2 ** n, 60);
        if (first !== null && first >= 3 && first <= 40) return { kind: 'power', a, b: k, named: 0 };
      }
      return { kind: 'power', a: 3, b: 3, named: 0 };
    }
    if (level === 'medium') {
      for (let tries = 0; tries < 300; tries++) {
        const a = randomInt(rng, 1, 7);
        const b = randomChoice(rng, [3, 5, 7, 11, 13, 17, 19, 23]);
        const first = firstFailure((n) => !isPrime(n * n + a * n + b));
        if (first !== null && first >= 3 && first <= 40) return { kind: 'quadratic', a, b, named: 0 };
      }
    }
    return { kind: 'named', a: 0, b: 0, named: randomInt(rng, 0, NAMED_CLAIMS.length - 1) };
  },
  build({ kind, a, b, named }) {
    let claimText: string;
    let fails: (n: number) => boolean;
    let note: (n: number) => string;
    if (kind === 'linear') {
      claimText = `${a}n + ${b} is prime for every positive integer n`;
      fails = (n) => !isPrime(a * n + b);
      note = (n) => `${a}·${n} + ${b} = ${a * n + b} = ${smallestFactor(a * n + b)} · ${(a * n + b) / smallestFactor(a * n + b)}`;
    } else if (kind === 'quadratic') {
      claimText = `n² + ${a === 1 ? '' : a}n + ${b} is prime for every positive integer n`;
      fails = (n) => !isPrime(n * n + a * n + b);
      note = (n) => `n² + ${a === 1 ? '' : a}n + ${b} = ${n * n + a * n + b} = ${smallestFactor(n * n + a * n + b)} · ${(n * n + a * n + b) / smallestFactor(n * n + a * n + b)}`;
    } else if (kind === 'power') {
      const sup = ['', '', '²', '³', '⁴', '⁵'][b];
      claimText = `n${sup} ≤ ${a === 1 ? '' : a + '·'}2ⁿ for every positive integer n`;
      fails = (n) => n ** b > a * 2 ** n;
      note = (n) => `n${sup} = ${n ** b} is larger than ${a}·2^${n} = ${a * 2 ** n}`;
    } else {
      const c = NAMED_CLAIMS[named];
      claimText = c.text;
      fails = c.fails;
      note = c.note;
    }
    const first = firstFailure(fails) as number;
    const checked = Array.from({ length: Math.min(first - 1, 4) }, (_, i) => i + 1);
    return {
      prompt: `The claim "${claimText}" is false. What is the smallest positive integer that is a counterexample?`,
      answerDisplay: String(first),
      check: integerCheckAnswer(first),
      strategy: COUNTER_STRATEGY,
      steps: [first > 1 ? `Test in order: the claim holds for ${checked.join(', ')}${first - 1 > 4 ? ', … up to ' + (first - 1) : ''}.` : 'Test n = 1 first.', `At n = ${first} it fails: ${note(first)}.`, `So the smallest counterexample is n = ${first}.`],
    };
  },
});

// --- Proof by cases on residues ---------------------------------------------------------------------------------------------------------------------------

interface ResidueMeta extends Record<string, unknown> {
  kind: 'count' | 'always';
  coefs: number[];
  m: number;
}

const polyValue = (coefs: readonly number[], n: number): number => coefs.reduce((acc, c) => acc * n + c, 0);
const polyString = (coefs: readonly number[]): string => {
  const top = coefs.length - 1;
  const power = (d: number): string => (d === 0 ? '' : d === 1 ? 'n' : `n${['', '', '²', '³', '⁴', '⁵'][d]}`);
  let text = '';
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const d = top - i;
    const mag = Math.abs(c);
    const body = d === 0 ? String(mag) : `${mag === 1 ? '' : mag}${power(d)}`;
    text += text === '' ? `${c < 0 ? '−' : ''}${body}` : ` ${c < 0 ? '−' : '+'} ${body}`;
  });
  return text;
};

/** The residues r in [0, m) for which f(r) is divisible by m. */
export function goodResidues(coefs: readonly number[], m: number): number[] {
  return Array.from({ length: m }, (_, r) => r).filter((r) => ((polyValue(coefs, r) % m) + m) % m === 0);
}

const KNOWN_ALWAYS: [number[], number][] = [
  [[1, 0, -1, 0], 6],
  [[1, 1, 0], 2],
  [[1, 0, 0, 0, -1, 0], 5],
  [[1, 0, -1, 0], 3],
  [[2, 3, 1, 0], 6],
  [[1, 0, -1, 0], 2],
];

const RESIDUE_STRATEGY = [
  'To show that f(n) is divisible by m for every integer n, split into cases by the remainder of n modulo m. If n ≡ r (mod m), then f(n) ≡ f(r) (mod m), so only the m values f(0), f(1), …, f(m − 1) need checking.',
  'If f(r) ≡ 0 (mod m) for every residue r, the claim holds for all integers. If any one residue fails, that case gives a counterexample: n = r.',
];

const residueCases = makeGenerator<ResidueMeta>({
  topic: TOPIC,
  id: 'residueCases',
  label: 'Proof by Cases (Residues)',
  description: 'Check an expression modulo m, case by case, to count the good residues or to decide whether it is always divisible.',
  makeMeta(level, rng) {
    const randomPoly = (): number[] => [randomInt(rng, 1, 2), randomInt(rng, -3, 3), randomInt(rng, -3, 3), randomInt(rng, 0, 3)];
    if (level === 'easy') return { kind: 'count', coefs: randomPoly(), m: randomInt(rng, 3, 4) };
    if (level === 'medium') return { kind: 'count', coefs: randomPoly(), m: randomInt(rng, 5, 8) };
    if (rng() < 0.5) {
      const [coefs, m] = randomChoice(rng, KNOWN_ALWAYS);
      return { kind: 'always', coefs, m };
    }
    for (let tries = 0; tries < 200; tries++) {
      const coefs = randomPoly();
      const m = randomInt(rng, 3, 7);
      const good = goodResidues(coefs, m).length;
      if (good >= m - 2 && good < m) return { kind: 'always', coefs, m };
    }
    return { kind: 'always', coefs: [1, 0, 0, 0], m: 3 };
  },
  build({ kind, coefs, m }) {
    const strategy = RESIDUE_STRATEGY;
    const text = polyString(coefs);
    const rows = Array.from({ length: m }, (_, r) => `n ≡ ${r}: ${polyValue(coefs, r)} ≡ ${((polyValue(coefs, r) % m) + m) % m} (mod ${m})`);
    const good = goodResidues(coefs, m);
    if (kind === 'count') {
      return {
        prompt: `For how many of the residues r = 0, 1, …, ${m - 1} is ${text} divisible by ${m} when n ≡ r (mod ${m})? (That is, count the r with f(r) ≡ 0 mod ${m}.)`,
        answerDisplay: String(good.length),
        check: integerCheckAnswer(good.length),
        strategy,
        steps: ['Evaluate the expression at each residue and reduce:', ...rows, `The residues that give 0 are ${good.length === 0 ? 'none' : good.join(', ')}: ${good.length} of ${m}.`],
      };
    }
    const always = good.length === m;
    const bad = Array.from({ length: m }, (_, r) => r).find((r) => !good.includes(r));
    return {
      prompt: `Is ${text} divisible by ${m} for every integer n? (Yes or No)`,
      answerDisplay: yesNo(always),
      check: booleanCheckAnswer(always),
      strategy,
      steps: ['Check each case n ≡ r (mod m):', ...rows, always ? `Every case gives 0, so the claim holds for all n: Yes.` : `The case n ≡ ${bad} fails, so n = ${bad} is a counterexample: No.`],
    };
  },
});

// --- Parity reasoning --------------------------------------------------------------------------------------------------------------------------------------------

export type ParityExpr = { k: 'var'; v: string } | { k: 'num'; n: number } | { k: 'add'; a: ParityExpr; b: ParityExpr } | { k: 'mul'; a: ParityExpr; b: ParityExpr } | { k: 'sq'; a: ParityExpr };

export function printParity(e: ParityExpr, parent = 0): string {
  switch (e.k) {
    case 'var':
      return e.v;
    case 'num':
      return String(e.n);
    case 'sq':
      return e.a.k === 'var' ? `${e.a.v}²` : `(${printParity(e.a)})²`;
    case 'add': {
      const text = `${printParity(e.a, 1)} + ${printParity(e.b, 1)}`;
      return parent > 1 ? `(${text})` : text;
    }
    default: {
      const left = printParity(e.a, 2);
      const right = printParity(e.b, 2);
      const joiner = e.b.k === 'num' ? '·' : '';
      return parent > 2 ? `(${left}${joiner}${right})` : `${left}${joiner}${right}`;
    }
  }
}

/** Parity (0 even, 1 odd) of an expression, using the rules for sums and products. */
export function parityOf(e: ParityExpr, env: Readonly<Record<string, number>>): number {
  switch (e.k) {
    case 'var':
      return env[e.v] % 2;
    case 'num':
      return e.n % 2;
    case 'sq':
      return parityOf(e.a, env);
    case 'add':
      return (parityOf(e.a, env) + parityOf(e.b, env)) % 2;
    default:
      return (parityOf(e.a, env) * parityOf(e.b, env)) % 2;
  }
}

/** The value of the expression when the variables are given actual integers. */
export function valueOf(e: ParityExpr, env: Readonly<Record<string, number>>): number {
  switch (e.k) {
    case 'var':
      return env[e.v];
    case 'num':
      return e.n;
    case 'sq':
      return valueOf(e.a, env) ** 2;
    case 'add':
      return valueOf(e.a, env) + valueOf(e.b, env);
    default:
      return valueOf(e.a, env) * valueOf(e.b, env);
  }
}

function randomParityExpr(rng: Rng, vars: readonly string[], ops: number): ParityExpr {
  if (ops === 0) {
    const roll = rng();
    if (roll < 0.2) return { k: 'num', n: randomChoice(rng, [1, 2, 3, 4, 5]) };
    return { k: 'var', v: randomChoice(rng, vars) };
  }
  const roll = rng();
  if (roll < 0.15) return { k: 'sq', a: randomParityExpr(rng, vars, ops - 1) };
  const left = randomInt(rng, 0, ops - 1);
  const a = randomParityExpr(rng, vars, left);
  const b = randomParityExpr(rng, vars, ops - 1 - left);
  return { k: roll < 0.6 ? 'add' : 'mul', a, b };
}

const parityName = (p: number): string => (p === 0 ? 'even' : 'odd');

interface ParityMeta extends Record<string, unknown> {
  expr: ParityExpr;
  vars: string[];
  parities: number[];
}

const PARITY_STRATEGY = [
  'Parity rules: even + even = even, odd + odd = even, even + odd = odd; even × anything = even, and odd × odd = odd. A square has the same parity as the number: x² is even exactly when x is even.',
  'Work from the inside out, replacing each variable by its parity (even or odd), and simplify each subexpression using these rules. A constant is even or odd according to its value.',
];

const parityReasoning = makeGenerator<ParityMeta>({
  topic: TOPIC,
  id: 'parityReasoning',
  label: 'Parity Arguments',
  description: 'Decide whether an algebraic expression is even or odd given the parity of its variables.',
  makeMeta(level, rng) {
    const vars = level === 'easy' ? ['a', 'b'] : ['a', 'b', 'c'];
    const ops = level === 'easy' ? randomInt(rng, 2, 3) : level === 'medium' ? randomInt(rng, 3, 4) : randomInt(rng, 4, 6);
    for (let tries = 0; tries < 300; tries++) {
      const expr = randomParityExpr(rng, vars, ops);
      const parities = vars.map(() => randomInt(rng, 0, 1));
      const used = new Set<string>();
      const walk = (e: ParityExpr): void => {
        if (e.k === 'var') used.add(e.v);
        else if (e.k === 'sq') walk(e.a);
        else if (e.k === 'add' || e.k === 'mul') {
          walk(e.a);
          walk(e.b);
        }
      };
      walk(expr);
      if (used.size >= 2) return { expr, vars, parities };
    }
    return { expr: { k: 'add', a: { k: 'mul', a: { k: 'var', v: 'a' }, b: { k: 'var', v: 'b' } }, b: { k: 'num', n: 1 } }, vars: ['a', 'b'], parities: [0, 1] };
  },
  build({ expr, vars, parities }) {
    const env: Record<string, number> = {};
    vars.forEach((v, i) => {
      env[v] = parities[i];
    });
    const answer = parityOf(expr, env);
    const steps: string[] = [];
    const walk = (e: ParityExpr): void => {
      if (e.k === 'sq') walk(e.a);
      else if (e.k === 'add' || e.k === 'mul') {
        walk(e.a);
        walk(e.b);
      }
      if (e.k === 'sq' || e.k === 'add' || e.k === 'mul') steps.push(`${printParity(e)} is ${parityName(parityOf(e, env))}.`);
    };
    walk(expr);
    const given = vars.map((v, i) => `${v} is ${parityName(parities[i])}`).join(', ');
    return {
      prompt: `Suppose the integers satisfy: ${given}. Is ${printParity(expr)} even or odd?`,
      answerDisplay: parityName(answer),
      check: keywordCheckAnswer([parityName(answer)]),
      strategy: PARITY_STRATEGY,
      steps: [`Given: ${given}.`, ...steps, `So the expression is ${parityName(answer)}.`],
    };
  },
});

// --- Irrational numbers ----------------------------------------------------------------------------------------------------------------------------------------------

export const isPerfectSquare = (n: number): boolean => Number.isInteger(Math.sqrt(n)) && Math.sqrt(n) ** 2 === n;

interface FactItem {
  question: string;
  answer: boolean;
  why: string;
}

export const IRRATIONAL_FACTS: FactItem[] = [
  { question: 'Must the sum of two rational numbers be rational?', answer: true, why: 'a/b + c/d = (ad + bc)/(bd), a ratio of integers.' },
  { question: 'Must the sum of two irrational numbers be irrational?', answer: false, why: 'Counterexample: √2 + (−√2) = 0, which is rational.' },
  { question: 'Must the sum of a rational number and an irrational number be irrational?', answer: true, why: 'If the sum s were rational, then the irrational number would equal s minus a rational number, which is rational: a contradiction.' },
  { question: 'Must the product of two irrational numbers be irrational?', answer: false, why: 'Counterexample: √2 · √2 = 2.' },
  { question: 'Must the product of a nonzero rational number and an irrational number be irrational?', answer: true, why: 'If r·x = s were rational with r ≠ 0, then x = s/r would be rational: a contradiction.' },
  { question: 'Must the product of a rational number and an irrational number be irrational?', answer: false, why: 'Counterexample: 0 · √2 = 0, which is rational (the zero rational is the exception).' },
  { question: 'If x is irrational and not zero, must 1/x be irrational?', answer: true, why: 'If 1/x were rational then x, its reciprocal, would be rational too.' },
  { question: 'If x is irrational, must x² be irrational?', answer: false, why: 'Counterexample: x = √2 gives x² = 2.' },
  { question: 'Must the quotient of two nonzero irrational numbers be irrational?', answer: false, why: 'Counterexample: √2/√2 = 1.' },
  { question: 'If x is irrational, must −x be irrational?', answer: true, why: 'If −x were rational then x = −(−x) would be rational.' },
  { question: 'Is log₂ 3 irrational?', answer: true, why: 'If log₂ 3 = p/q with positive integers p and q, then 2^p = 3^q. The left side is even and the right side is odd, a contradiction.' },
  { question: 'Can an irrational number be written as a repeating decimal?', answer: false, why: 'A repeating decimal is a rational number (a geometric series sums to a ratio of integers).' },
];

interface IrrationalMeta extends Record<string, unknown> {
  kind: 'sqrt' | 'product' | 'fact';
  a: number;
  b: number;
}

const IRRATIONAL_STRATEGY = [
  'For a positive integer n, √n is rational exactly when n is a perfect square, and irrational otherwise. (If √n = a/b in lowest terms then n·b² = a², and counting prime factors forces n to be a square.)',
  'For general claims about sums and products of rationals and irrationals, try the standard counterexamples √2 + (−√2) = 0 and √2·√2 = 2, and the "assume rational, derive a contradiction" argument for claims that are true.',
];

const irrationality = makeGenerator<IrrationalMeta>({
  topic: TOPIC,
  id: 'irrationality',
  label: 'Rational and Irrational Numbers',
  description: 'Decide whether square roots are irrational and whether sums and products of rational and irrational numbers must be irrational.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'sqrt', a: randomInt(rng, 2, 99), b: 0 };
    if (level === 'medium') {
      if (rng() < 0.5) {
        const a = randomInt(rng, 2, 18);
        const b = rng() < 0.5 ? a * randomChoice(rng, [1, 4, 9]) * 1 : randomInt(rng, 2, 18);
        return { kind: 'product', a, b };
      }
      return { kind: 'fact', a: randomInt(rng, 0, IRRATIONAL_FACTS.length - 1), b: 0 };
    }
    if (rng() < 0.5) return { kind: 'fact', a: randomInt(rng, 0, IRRATIONAL_FACTS.length - 1), b: 0 };
    const a = randomInt(rng, 2, 40);
    const b = randomInt(rng, 2, 40);
    return { kind: 'product', a, b };
  },
  build({ kind, a, b }) {
    const strategy = IRRATIONAL_STRATEGY;
    if (kind === 'sqrt') {
      const square = isPerfectSquare(a);
      const root = Math.floor(Math.sqrt(a));
      return {
        prompt: `Is √${a} irrational? (Yes or No)`,
        answerDisplay: yesNo(!square),
        check: booleanCheckAnswer(!square),
        strategy,
        steps: square ? [`${a} = ${root}², a perfect square, so √${a} = ${root}, a rational number.`, 'So it is not irrational: No.'] : [`${root}² = ${root * root} < ${a} < ${(root + 1) ** 2} = ${root + 1}², so ${a} is not a perfect square.`, `So √${a} is irrational: Yes.`],
      };
    }
    if (kind === 'product') {
      const product = a * b;
      const square = isPerfectSquare(product);
      return {
        prompt: `Is the product √${a} · √${b} irrational? (Yes or No)`,
        answerDisplay: yesNo(!square),
        check: booleanCheckAnswer(!square),
        strategy,
        steps: [`√${a} · √${b} = √${product}.`, square ? `${product} = ${Math.sqrt(product)}² is a perfect square, so the product equals ${Math.sqrt(product)}, which is rational: No.` : `${product} is not a perfect square (${Math.floor(Math.sqrt(product))}² = ${Math.floor(Math.sqrt(product)) ** 2} < ${product} < ${(Math.floor(Math.sqrt(product)) + 1) ** 2}), so the product is irrational: Yes.`],
      };
    }
    const fact = IRRATIONAL_FACTS[a];
    const asked = fact.question;
    return {
      prompt: `${asked} (Yes or No)`,
      answerDisplay: yesNo(fact.answer),
      check: booleanCheckAnswer(fact.answer),
      strategy,
      steps: [fact.why, `So the answer is ${yesNo(fact.answer)}.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [proofSetup, proofMethodChoice, conditionalVariants, counterexamples, residueCases, parityReasoning, irrationality];

export const _internal = { letterCheck, TECHNIQUE_SPELLINGS, NAMED_CLAIMS, KNOWN_ALWAYS, polyValue, randomParityExpr };
