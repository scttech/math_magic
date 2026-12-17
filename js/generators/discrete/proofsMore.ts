// Discrete Mathematics, sections 1.7–1.8 (continued): the order of the steps in a proof, existence proofs
// (constructive or not), proofs of uniqueness (counting solutions) and "without loss of generality".
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';
import { makeCuratedGenerator } from './curated.ts';
import type { CuratedCase } from './curated.ts';

const TOPIC = 'proofs';

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

// --- Putting the steps of a proof in order ---------------------------------------------------------------------------------------------

export interface ProofSteps {
  tier: 'easy' | 'medium' | 'hard';
  claim: string;
  /** The steps in a correct order. */
  steps: string[];
}

export const PROOF_ORDERS: ProofSteps[] = [
  { tier: 'easy', claim: 'The sum of two even integers is even.', steps: ['Let a and b be even integers.', 'Then a = 2m and b = 2n for some integers m and n.', 'So a + b = 2m + 2n = 2(m + n).', 'Since m + n is an integer, a + b is even.'] },
  { tier: 'easy', claim: 'The product of two odd integers is odd.', steps: ['Let a and b be odd integers.', 'Then a = 2m + 1 and b = 2n + 1 for some integers m and n.', 'So ab = (2m + 1)(2n + 1) = 2(2mn + m + n) + 1.', 'Since 2mn + m + n is an integer, ab is odd.'] },
  { tier: 'easy', claim: 'If n is an integer, then n² + n is even.', steps: ['Consider the two cases: n is even or n is odd.', 'If n is even, then n² + n = n(n + 1) is a multiple of the even number n, so it is even.', 'If n is odd, then n + 1 is even, so n(n + 1) is even.', 'In both cases n² + n is even.'] },
  { tier: 'medium', claim: 'If n² is even, then n is even.', steps: ['We prove the contrapositive: if n is odd, then n² is odd.', 'Suppose n is odd, so n = 2k + 1 for some integer k.', 'Then n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1.', 'So n² is odd, which proves the contrapositive and hence the claim.'] },
  { tier: 'medium', claim: 'If 3n + 2 is odd, then n is odd.', steps: ['We prove the contrapositive: if n is even, then 3n + 2 is even.', 'Suppose n is even, so n = 2k for some integer k.', 'Then 3n + 2 = 6k + 2 = 2(3k + 1).', 'So 3n + 2 is even, which proves the contrapositive and hence the claim.'] },
  { tier: 'medium', claim: 'The sum of a rational number and an irrational number is irrational.', steps: ['Suppose, for contradiction, that r is rational, x is irrational and r + x is rational.', 'Then (r + x) − r = x would be a difference of two rational numbers.', 'A difference of rational numbers is rational, so x is rational.', 'This contradicts the assumption that x is irrational, so r + x is irrational.'] },
  { tier: 'hard', claim: '√2 is irrational.', steps: ['Suppose, for contradiction, that √2 = a/b with integers a and b that have no common factor.', 'Squaring gives 2b² = a², so a² is even, and therefore a is even.', 'Write a = 2c. Then 2b² = 4c², so b² = 2c², and b is even too.', 'Now a and b are both even, contradicting that they have no common factor.', 'So √2 is irrational.'] },
  { tier: 'hard', claim: 'There is no largest prime.', steps: ['Suppose, for contradiction, that p₁, …, pₙ are all the primes.', 'Let N = p₁p₂⋯pₙ + 1.', 'N leaves remainder 1 when divided by each pᵢ, so no pᵢ divides N.', 'But N is greater than 1, so it has a prime factor, which is a prime not on the list.', 'This contradicts the assumption, so there is no largest prime.'] },
  { tier: 'hard', claim: 'If a² is divisible by 3, then a is divisible by 3.', steps: ['We prove the contrapositive: if 3 does not divide a, then 3 does not divide a².', 'If 3 does not divide a, then a = 3k + 1 or a = 3k + 2 for some integer k.', 'If a = 3k + 1, then a² = 9k² + 6k + 1 = 3(3k² + 2k) + 1.', 'If a = 3k + 2, then a² = 9k² + 12k + 4 = 3(3k² + 4k + 1) + 1.', 'In both cases a² leaves remainder 1, so 3 does not divide a².'] },
];

interface OrderMeta extends Record<string, unknown> {
  idx: number;
  /** order[d] is the index (in the correct order) of the step shown on line d + 1. */
  order: number[];
}

const proofOrdering = makeGenerator<OrderMeta>({
  topic: TOPIC,
  id: 'proofOrdering',
  label: 'Put the Proof Steps in Order',
  description: 'Arrange the shuffled steps of a short proof in a correct logical order.',
  makeMeta(level, rng) {
    const pool = PROOF_ORDERS.map((p, i) => ({ p, i })).filter(({ p }) => p.tier === level);
    const { p, i } = randomChoice(rng, pool);
    let order = shuffle(rng, p.steps.map((_, k) => k));
    while (order.every((v, k) => v === k)) order = shuffle(rng, p.steps.map((_, k) => k));
    return { idx: i, order };
  },
  build({ idx, order }) {
    const proof = PROOF_ORDERS[idx];
    const answer = proof.steps.map((_, k) => order.indexOf(k) + 1).join(' ');
    const lines = order.map((k, d) => `${d + 1}. ${proof.steps[k]}`).join('  ');
    return {
      prompt: `These steps of a proof of "${proof.claim}" are out of order: ${lines}  Give the line numbers in a correct order, separated by spaces.`,
      answerDisplay: answer,
      check: (input) => typeof input === 'string' && input.replace(/[^0-9]/g, '') === answer.replace(/ /g, ''),
      strategy: ['A proof starts with what is assumed (the hypothesis, or the negation of the conclusion in a proof by contradiction or contrapositive) and each step must follow from the earlier ones.', 'Look for the step that sets up the assumption, then the step that unpacks a definition, then the calculation, and finally the conclusion that matches the claim.'],
      steps: [`The correct order starts with: ${proof.steps[0]}`, `Reading the lines in the order ${answer} gives the whole proof, ending with: ${proof.steps[proof.steps.length - 1]}`],
    };
  },
});

// --- Existence proofs ------------------------------------------------------------------------------------------------------------------

export const EXISTENCE_CASES: CuratedCase[] = [
  { tier: 'easy', text: 'To show that there is an even prime number, the proof points out that 2 is an even prime.', answer: 'constructive', why: 'The proof names an example, 2, so it constructs the object whose existence is claimed.' },
  { tier: 'easy', text: 'To show that some integer is a sum of two squares in two different ways, the proof shows 50 = 1² + 7² = 5² + 5².', answer: 'constructive', why: 'The proof exhibits a specific number and both ways of writing it.' },
  { tier: 'easy', text: 'To show that among 13 people two were born in the same month, the proof notes that 13 people cannot fit into 12 months without sharing a month.', answer: 'nonconstructive', why: 'The pigeonhole argument proves that two such people exist, but never says which two.' },
  { tier: 'medium', text: 'To show that there are arbitrarily long runs of consecutive composite numbers, the proof exhibits the run (n + 1)! + 2, (n + 1)! + 3, …, (n + 1)! + (n + 1).', answer: 'constructive', why: 'For each n the proof gives the actual run of numbers, so it is a construction.' },
  { tier: 'medium', text: 'To show that there are irrational numbers x and y with x^y rational, the proof considers √2^√2. If it is rational, take x = y = √2. If not, take x = √2^√2 and y = √2, so that x^y = 2. The proof never decides which case holds.', answer: 'nonconstructive', why: 'The proof shows that one of two pairs works without determining which one, so it does not produce a specific pair.' },
  { tier: 'medium', text: 'To show that a number that is a sum of two cubes in two ways exists, the proof gives 1729 = 1³ + 12³ = 9³ + 10³.', answer: 'constructive', why: 'The proof exhibits the number and both representations.' },
  { tier: 'hard', text: 'To show that x² ≡ 2 (mod 7) has a solution, the proof checks that 3² = 9 ≡ 2 (mod 7).', answer: 'constructive', why: 'It names a solution, x = 3.' },
  { tier: 'hard', text: 'To show that a continuous function that is negative at 0 and positive at 1 has a zero between 0 and 1, the proof applies the intermediate value theorem.', answer: 'nonconstructive', why: 'The theorem guarantees that a zero exists, but the proof does not find it.' },
  { tier: 'hard', text: 'To show that in a group of 30 people, two have the same number of friends in the group, the proof argues that the values 0 and 29 cannot both occur, leaving at most 29 possible counts for 30 people.', answer: 'nonconstructive', why: 'The pigeonhole argument proves that a matching pair exists without identifying it.' },
  { tier: 'hard', text: 'To show that among any n + 1 integers two have a difference divisible by n, the proof sorts them by remainder mod n and uses the pigeonhole principle.', answer: 'nonconstructive', why: 'The proof shows that two integers with the same remainder exist, but does not say which they are.' },
];

const existenceProofs = makeCuratedGenerator({
  topic: TOPIC,
  id: 'existenceProofs',
  label: 'Constructive or Nonconstructive Proofs',
  description: 'Decide whether an existence proof gives an explicit example (constructive) or only shows one must exist.',
  cases: EXISTENCE_CASES,
  prompt: (text) => `${text} Is this proof constructive or nonconstructive?`,
  strategy: ['An existence proof shows that some object with a property exists. It is constructive if it finds or describes such an object, and nonconstructive if it only proves that one must exist (for example by the pigeonhole principle, by a contradiction, or by considering two cases without deciding between them).'],
  accepted: { constructive: ['constructive', 'constructive proof', 'explicit'], nonconstructive: ['nonconstructive', 'non constructive', 'nonconstructive proof', 'non constructive proof'] },
  conclusion: (answer) => `So the proof is ${answer}.`,
});

// --- Uniqueness: counting solutions ----------------------------------------------------------------------------------------------------

interface UniqueMeta extends Record<string, unknown> {
  kind: 'linear' | 'square';
  a: number;
  b: number;
  m: number;
}

export function solutionsOf(kind: 'linear' | 'square', a: number, b: number, m: number): number[] {
  return Array.from({ length: m }, (_, x) => x).filter((x) => (kind === 'linear' ? (a * x - b) % m === 0 || (((a * x - b) % m) + m) % m === 0 : (((x * x - a) % m) + m) % m === 0));
}

const uniqueSolutions = makeGenerator<UniqueMeta>({
  topic: TOPIC,
  id: 'uniqueSolutions',
  label: 'Existence and Uniqueness of Solutions',
  description: 'Count the solutions of a congruence in one complete set of residues: none, exactly one, or several.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const m = randomChoice(rng, [5, 7, 8, 9, 11, 12, 13]);
      // Mostly invertible coefficients (one solution), sometimes a shared factor so the answer can be 0 or more.
      const pool = Array.from({ length: m - 1 }, (_, i) => i + 1);
      const choices = rng() < 0.6 ? pool.filter((a) => gcd(a, m) === 1) : pool;
      return { kind: 'linear', a: randomChoice(rng, choices), b: randomInt(rng, 0, m - 1), m };
    }
    if (level === 'medium') {
      const m = randomChoice(rng, [6, 8, 9, 10, 12, 14, 15, 18]);
      const choices = Array.from({ length: m - 2 }, (_, i) => i + 2).filter((a) => gcd(a, m) > 1);
      return { kind: 'linear', a: randomChoice(rng, choices), b: randomInt(rng, 0, m - 1), m };
    }
    const m = randomChoice(rng, [7, 11, 13, 15, 21, 23, 35]);
    return { kind: 'square', a: randomInt(rng, 0, m - 1), b: 0, m };
  },
  build({ kind, a, b, m }) {
    const solutions = solutionsOf(kind, a, b, m);
    const answer = solutions.length;
    const g = gcd(a, m);
    const strategy = ['A solution is unique if exactly one value works, and it exists if at least one does. For ax ≡ b (mod m) let g = gcd(a, m): there are no solutions if g does not divide b, and exactly g solutions among 0, …, m − 1 if g divides b. If g = 1 the solution is unique.', 'For other congruences, such as x² ≡ a, test each residue 0, …, m − 1 and count.'];
    return {
      prompt: kind === 'linear' ? `How many integers x with 0 ≤ x < ${m} satisfy ${a === 1 ? '' : a}x ≡ ${b} (mod ${m})?` : `How many integers x with 0 ≤ x < ${m} satisfy x² ≡ ${a} (mod ${m})?`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy,
      steps: kind === 'linear' ? [`g = gcd(${a}, ${m}) = ${g}.`, g === 1 ? `Since g = 1, there is exactly one solution: x = ${solutions[0]}.` : b % g === 0 ? `${g} divides ${b}, so there are exactly ${g} solutions: ${solutions.join(', ')}.` : `${g} does not divide ${b}, so there are no solutions.`] : [`Square each residue mod ${m}: ${Array.from({ length: m }, (_, x) => `${x}→${(x * x) % m}`).join(', ')}.`, solutions.length === 0 ? `No residue has square ≡ ${a}, so there are no solutions.` : `The residues x with x² ≡ ${a} are ${solutions.join(', ')}, which is ${answer} ${answer === 1 ? 'solution' : 'solutions'}.`],
    };
  },
});

// --- Without loss of generality ----------------------------------------------------------------------------------------------------------------

interface WlogCase {
  tier: 'easy' | 'medium' | 'hard';
  text: string;
  test: (a: number, b: number) => boolean;
}

const isPrimeNum = (n: number): boolean => n > 1 && Array.from({ length: Math.max(0, Math.floor(Math.sqrt(n)) - 1) }, (_, i) => i + 2).every((d) => n % d !== 0);
const isSquare = (n: number): boolean => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;

export const WLOG_CASES: WlogCase[] = [
  { tier: 'easy', text: 'a + b is even', test: (a, b) => (a + b) % 2 === 0 },
  { tier: 'easy', text: 'ab is odd', test: (a, b) => (a * b) % 2 === 1 },
  { tier: 'easy', text: 'a − b is positive', test: (a, b) => a - b > 0 },
  { tier: 'easy', text: 'a divides b', test: (a, b) => a !== 0 && b % a === 0 },
  { tier: 'medium', text: 'gcd(a, b) = 1', test: (a, b) => gcd(a, b) === 1 },
  { tier: 'medium', text: 'a² + b² = 25', test: (a, b) => a * a + b * b === 25 },
  { tier: 'medium', text: 'a ≡ b (mod 5)', test: (a, b) => (a - b) % 5 === 0 },
  { tier: 'medium', text: 'a mod b = 1', test: (a, b) => b !== 0 && a % b === 1 },
  { tier: 'medium', text: 'a² + 2b is odd', test: (a, b) => (a * a + 2 * b) % 2 === 1 },
  { tier: 'hard', text: 'a + b is prime', test: (a, b) => isPrimeNum(a + b) },
  { tier: 'hard', text: 'a³ − b³ is even', test: (a, b) => (a ** 3 - b ** 3) % 2 === 0 },
  { tier: 'hard', text: 'a divides b or b divides a', test: (a, b) => (a !== 0 && b % a === 0) || (b !== 0 && a % b === 0) },
  { tier: 'hard', text: 'a² + b is a perfect square', test: (a, b) => isSquare(a * a + b) },
  { tier: 'hard', text: 'a divides b + 1', test: (a, b) => a !== 0 && (b + 1) % a === 0 },
  { tier: 'hard', text: 'a·b² is even', test: (a, b) => (a * b * b) % 2 === 0 },
];

/** The first pair (a, b) from 0..30 whose two orders disagree, or null if the statement is symmetric. */
export function asymmetryWitness(test: (a: number, b: number) => boolean): [number, number] | null {
  for (let a = 0; a <= 30; a++) for (let b = 0; b <= 30; b++) if (test(a, b) !== test(b, a)) return [a, b];
  return null;
}

interface WlogMeta extends Record<string, unknown> {
  idx: number;
}

const wlogSymmetry = makeGenerator<WlogMeta>({
  topic: TOPIC,
  id: 'wlogSymmetry',
  label: 'Without Loss of Generality',
  description: 'Decide whether a statement about integers a and b is symmetric, so one may assume a ≤ b without loss of generality.',
  makeMeta(level, rng) {
    const pool = WLOG_CASES.map((c, i) => ({ c, i })).filter(({ c }) => c.tier === level);
    return { idx: randomChoice(rng, pool).i };
  },
  build({ idx }) {
    const item = WLOG_CASES[idx];
    const witness = asymmetryWitness(item.test);
    return {
      prompt: `A proof is about integers a and b with the condition "${item.text}". Can you assume a ≤ b without loss of generality?`,
      answerDisplay: witness === null ? 'Yes' : 'No',
      check: booleanCheckAnswer(witness === null),
      strategy: ['“Without loss of generality” (WLOG) lets you assume a ≤ b when the roles of a and b are interchangeable: swapping them gives an equivalent statement, so the case a > b is the same argument with the names exchanged.', 'To decide, swap a and b in the condition. If the new condition is always equivalent to the old one, WLOG applies. If some values make them differ, the cases a ≤ b and a ≥ b must be treated separately.'],
      steps: witness === null ? [`Swapping a and b in “${item.text}” gives an equivalent condition for every pair of integers.`, 'The condition is symmetric, so yes, you can assume a ≤ b without loss of generality.'] : [`Swapping a and b gives a different condition: for a = ${witness[0]} and b = ${witness[1]} the condition is ${item.test(witness[0], witness[1]) ? 'true' : 'false'}, but with a and b exchanged it is ${item.test(witness[1], witness[0]) ? 'true' : 'false'}.`, 'The condition is not symmetric, so you cannot assume a ≤ b without treating both cases. No.'],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [proofOrdering, existenceProofs, uniqueSolutions, wlogSymmetry];
