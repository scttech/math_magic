// Discrete Mathematics, section 2.5 (continued): how big an infinite set is (countable, the size of the reals,
// or larger) and the Schröder–Bernstein theorem.
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { makeCuratedGenerator } from './curated.ts';
import type { CuratedCase } from './curated.ts';

const TOPIC = 'cardinality';

export const SIZE_CASES: CuratedCase[] = [
  { tier: 'easy', text: 'the set of all integers ℤ', answer: 'countable', why: 'ℤ can be listed 0, 1, −1, 2, −2, …, so it is countably infinite.' },
  { tier: 'easy', text: 'the set of all rational numbers ℚ', answer: 'countable', why: 'The fractions p/q can be listed along diagonals, so ℚ is countably infinite.' },
  { tier: 'easy', text: 'the set of all real numbers ℝ', answer: 'continuum', why: 'ℝ is the standard example of a set with the cardinality of the continuum, which is larger than countable by the diagonal argument.' },
  { tier: 'easy', text: 'the interval (0, 1) of real numbers', answer: 'continuum', why: 'The function x ↦ tan(π(x − 1/2)) is a bijection from (0, 1) onto ℝ, so (0, 1) has the same size as ℝ.' },
  { tier: 'easy', text: 'the set of all pairs of positive integers', answer: 'countable', why: 'The pairs can be listed along diagonals of a grid, so this set is countably infinite.' },
  { tier: 'medium', text: 'the set of all infinite sequences of 0s and 1s', answer: 'continuum', why: 'Such a sequence is a binary expansion of a real number in [0, 1], so this set has the same size as ℝ.' },
  { tier: 'medium', text: 'the power set of the positive integers', answer: 'continuum', why: 'A subset of the positive integers corresponds to an infinite 0–1 sequence, so its size is that of ℝ.' },
  { tier: 'medium', text: 'the set of pairs (x, y) of real numbers, that is, ℝ²', answer: 'continuum', why: 'Interleaving the decimal digits of x and y gives a one-to-one correspondence between ℝ² and ℝ.' },
  { tier: 'medium', text: 'the set of all finite subsets of ℕ', answer: 'countable', why: 'For each N there are finitely many finite subsets with largest element N, so the whole collection can be listed in stages.' },
  { tier: 'medium', text: 'the set of all irrational numbers', answer: 'continuum', why: 'ℝ is the union of the countable set ℚ and the irrationals, so the irrationals must have the full size of ℝ.' },
  { tier: 'hard', text: 'the power set of ℝ', answer: 'larger', why: 'By Cantor’s theorem a power set always has strictly greater cardinality than the set itself, so P(ℝ) is larger than ℝ.' },
  { tier: 'hard', text: 'the set of all functions from ℝ to {0, 1}', answer: 'larger', why: 'Such a function picks out a subset of ℝ (where it equals 1), so this set has the size of P(ℝ), which is larger than ℝ.' },
  { tier: 'hard', text: 'the set of all functions from ℕ to ℕ', answer: 'continuum', why: 'Each function is an infinite sequence of natural numbers. There are as many of these as infinite binary sequences, namely the size of ℝ.' },
  { tier: 'hard', text: 'the set of all subsets of ℚ', answer: 'continuum', why: 'ℚ is countably infinite, so its power set has the same size as the power set of ℕ, namely the size of ℝ.' },
  { tier: 'hard', text: 'the power set of the power set of ℕ', answer: 'larger', why: 'P(ℕ) has the size of ℝ, and the power set of any set is strictly larger, so P(P(ℕ)) is larger than ℝ.' },
  { tier: 'hard', text: 'the set of all finite sequences of integers', answer: 'countable', why: 'There are finitely many sequences of each bounded length and size, so list them in stages by length plus the largest absolute value.' },
];

const cardinalityClass = makeCuratedGenerator({
  topic: TOPIC,
  id: 'cardinalityClass',
  label: 'How Big Is This Infinite Set?',
  description: 'Decide whether a set is countable, has the cardinality of the continuum (the size of ℝ), or is larger than ℝ.',
  cases: SIZE_CASES,
  prompt: (text) => `Compare ${text} with ℕ and ℝ. Is it countable, the size of the continuum (the same size as ℝ), or larger than ℝ?`,
  strategy: ['Three sizes cover most examples: countable (as big as ℕ), the continuum (as big as ℝ, equal to the size of the power set of ℕ and the set of infinite binary sequences) and larger than that. Cantor’s theorem says a set is always strictly smaller than its power set, so power sets of ℝ are in the third class.', 'To place a set, look for a list (countable), a bijection with ℝ or with binary sequences (continuum), or a way to see it as the power set or a set of functions on ℝ (larger).'],
  accepted: {
    countable: ['countable', 'countably infinite', 'aleph null', 'aleph zero', 'aleph 0', 'aleph0', 'denumerable'],
    continuum: ['continuum', 'the continuum', 'size of the continuum', 'same size as the reals', 'same as the reals', 'same as r', 'same size as r', 'same as reals', 'the size of the reals', 'c', 'uncountable'],
    larger: ['larger', 'larger than the reals', 'larger than r', 'bigger', 'bigger than the reals', 'greater', 'larger than the continuum'],
  },
  conclusion: (answer) => (answer === 'countable' ? 'So the set is countable.' : answer === 'continuum' ? 'So the set has the cardinality of the continuum.' : 'So the set is larger than ℝ.'),
});

export const BERNSTEIN_CASES: CuratedCase[] = [
  { tier: 'easy', text: 'there is a one-to-one function from A to B and a one-to-one function from B to A', answer: 'Yes', why: 'This is exactly the Schröder–Bernstein theorem: one-to-one functions in both directions guarantee a bijection.' },
  { tier: 'easy', text: 'A and B are both countably infinite', answer: 'Yes', why: 'Each can be matched with the positive integers, and matchings compose into a bijection between A and B.' },
  { tier: 'easy', text: 'A is a proper subset of B and nothing else is known', answer: 'No', why: 'Nothing forces them to have the same size: for instance A = {1} and B = {1, 2}. (For infinite sets they sometimes do, as with the even integers inside ℤ.)' },
  { tier: 'easy', text: 'there is a one-to-one function from A to B and nothing else is known', answer: 'No', why: 'One injection only shows |A| ≤ |B|. For example ℕ injects into ℝ, but there is no bijection between them.' },
  { tier: 'medium', text: 'A is a subset of B and B is a subset of A', answer: 'Yes', why: 'Then A = B, and the identity function is a bijection. The inclusions are one-to-one functions in both directions.' },
  { tier: 'medium', text: 'A = [0, 1] and B = (0, 1)', answer: 'Yes', why: 'The inclusion of (0, 1) in [0, 1] is one-to-one, and x ↦ (x + 1)/3 maps [0, 1] one-to-one into (0, 1). By Schröder–Bernstein there is a bijection.' },
  { tier: 'medium', text: 'A is the set of even integers and B is the set of odd integers', answer: 'Yes', why: 'The function n ↦ n + 1 is a bijection from A to B.' },
  { tier: 'medium', text: 'A = ℕ and B = ℝ', answer: 'No', why: 'ℕ is countable and ℝ is not, so no bijection exists. A one-to-one function from ℕ into ℝ exists, but none goes the other way.' },
  { tier: 'hard', text: 'A = P(ℕ) and B = ℝ', answer: 'Yes', why: 'Binary expansions give an injection from P(ℕ) into ℝ, and a map from ℝ into P(ℕ) (for example by listing the rationals below each real) is one-to-one, so Schröder–Bernstein gives a bijection.' },
  { tier: 'hard', text: 'A = ℝ and B = P(ℝ)', answer: 'No', why: 'Cantor’s theorem says no function from ℝ onto P(ℝ) exists, so there is no bijection even though x ↦ {x} is a one-to-one function from ℝ to P(ℝ).' },
  { tier: 'hard', text: 'A = ℝ² and B = ℝ', answer: 'Yes', why: 'x ↦ (x, 0) is one-to-one from ℝ to ℝ², and interleaving digits is a one-to-one function from ℝ² to ℝ. Schröder–Bernstein gives a bijection.' },
  { tier: 'hard', text: 'A is a finite set and B is a proper subset of A', answer: 'No', why: 'A finite set is never in one-to-one correspondence with a proper subset of itself, because B has fewer elements.' },
];

const schroederBernstein = makeCuratedGenerator({
  topic: TOPIC,
  id: 'schroederBernstein',
  label: 'Schröder–Bernstein: Is There a Bijection?',
  description: 'Decide from the given information whether sets A and B are guaranteed to have a bijection between them.',
  cases: BERNSTEIN_CASES,
  prompt: (text) => `Suppose ${text}. Is there guaranteed to be a bijection between A and B?`,
  strategy: ['The Schröder–Bernstein theorem: if there is a one-to-one function from A to B and a one-to-one function from B to A, then there is a bijection between A and B (so |A| = |B|).', 'One injection alone only gives |A| ≤ |B|. To rule out a bijection, find a size argument such as countable versus uncountable, or Cantor’s theorem.'],
  conclusion: (answer) => (answer === 'Yes' ? 'So a bijection exists. Yes.' : 'So a bijection is not guaranteed. No.'),
});

export const generators: ProblemGeneratorModule[] = [cardinalityClass, schroederBernstein];
