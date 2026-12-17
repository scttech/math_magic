// Discrete Mathematics, chapter 1: predicates and quantifiers.
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, formatSet, symbolicCheckAnswer } from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES, trueFalseWord } from './common.ts';

const TOPIC = 'quantifiers';
const SYMBOL_HINT = "You can type 'forall' for ∀, 'exists' for ∃, and ~ or 'not' for ¬.";

type Quantifier = '∀' | '∃';

// --- Truth of quantified statements over a small domain ------------------------------------------

interface Predicate {
  id: string;
  arity: 1 | 2;
  /** The predicate written with its parameter n filled in. */
  text: (n: number) => string;
  test: (x: number, y: number, n: number) => boolean;
}

const isPrime = (n: number): boolean => n >= 2 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d !== 0);

const PREDICATES: Predicate[] = [
  { id: 'greater', arity: 1, text: (n) => `x > ${n}`, test: (x, _y, n) => x > n },
  { id: 'even', arity: 1, text: () => 'x is even', test: (x) => x % 2 === 0 },
  { id: 'square', arity: 1, text: (n) => `x² < ${n}`, test: (x, _y, n) => x * x < n },
  { id: 'prime', arity: 1, text: () => 'x is prime', test: (x) => isPrime(x) },
  { id: 'sum', arity: 2, text: (n) => `x + y = ${n}`, test: (x, y, n) => x + y === n },
  { id: 'less', arity: 2, text: () => 'x < y', test: (x, y) => x < y },
  { id: 'notEqual', arity: 2, text: () => 'x ≠ y', test: (x, y) => x !== y },
  { id: 'evenProduct', arity: 2, text: () => 'x · y is even', test: (x, y) => (x * y) % 2 === 0 },
  { id: 'divides', arity: 2, text: () => 'x divides y', test: (x, y) => x !== 0 && y % x === 0 },
  { id: 'sumAtLeast', arity: 2, text: (n) => `x + y ≥ ${n}`, test: (x, y, n) => x + y >= n },
];

interface QuantifierMeta {
  domain: number[];
  quantifiers: Quantifier[];
  predicateId: string;
  n: number;
}

const getPredicate = (id: string): Predicate => PREDICATES.find((p) => p.id === id) as Predicate;

function evaluateQuantified({ domain, quantifiers, predicateId, n }: QuantifierMeta): boolean {
  const predicate = getPredicate(predicateId);
  const test = (x: number, y: number) => predicate.test(x, y, n);
  const [first, second] = quantifiers;
  const inner = (x: number): boolean => {
    if (!second) return test(x, x);
    return second === '∀' ? domain.every((y) => test(x, y)) : domain.some((y) => test(x, y));
  };
  return first === '∀' ? domain.every(inner) : domain.some(inner);
}

const statementText = ({ quantifiers, predicateId, n }: QuantifierMeta): string => {
  const names = ['x', 'y'];
  return `${quantifiers.map((q, i) => `${q}${names[i]}`).join(' ')} (${getPredicate(predicateId).text(n)})`;
};

function explainQuantified(meta: QuantifierMeta): string[] {
  const { domain, quantifiers, predicateId, n } = meta;
  const predicate = getPredicate(predicateId);
  const show = (x: number, y: number) => predicate.text(n).replace(/x/g, `${x}`).replace(/y/g, `${y}`);
  const [first, second] = quantifiers;
  if (!second) {
    const holds = domain.filter((x) => predicate.test(x, x, n));
    const fails = domain.filter((x) => !predicate.test(x, x, n));
    return first === '∀'
      ? fails.length === 0
        ? [`The predicate is true for every x in the domain, so ∀ holds.`]
        : [`The predicate is false for x = ${fails[0]}. One counterexample is enough to make ∀ false.`]
      : holds.length > 0
        ? [`The predicate is true for x = ${holds[0]}. One example is enough to make ∃ true.`]
        : ['The predicate is false for every x in the domain, so ∃ fails.'];
  }
  const steps: string[] = [];
  for (const x of domain) {
    const witnesses = domain.filter((y) => predicate.test(x, y, n));
    const counterexamples = domain.filter((y) => !predicate.test(x, y, n));
    if (second === '∃') {
      steps.push(witnesses.length > 0 ? `x = ${x}: y = ${witnesses[0]} works (${show(x, witnesses[0])}).` : `x = ${x}: no y works.`);
    } else {
      steps.push(counterexamples.length === 0 ? `x = ${x}: every y works.` : `x = ${x}: y = ${counterexamples[0]} fails (${show(x, counterexamples[0])} is false).`);
    }
  }
  steps.push(first === '∀' ? 'For ∀x, the inner statement must hold for every x.' : 'For ∃x, the inner statement only has to hold for one x.');
  return steps;
}

const quantifierTruth: ProblemGeneratorModule = {
  id: 'discrete.quantifiers.quantifierTruth',
  grade: COURSE,
  topic: TOPIC,
  label: 'Truth of Quantified Statements',
  description: 'Decide whether a statement with ∀ and ∃ is true when the domain is a small set of integers.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const domain = difficulty === 'easy' ? [1, 2, 3, 4, 5] : difficulty === 'medium' ? [1, 2, 3, 4] : [-2, -1, 0, 1, 2, 3];
    const wantTrue = rng() < 0.5;
    let meta: QuantifierMeta | null = null;
    for (let attempt = 0; attempt < 60; attempt++) {
      const predicate = randomChoice(rng, PREDICATES.filter((p) => (difficulty === 'easy' ? p.arity === 1 : p.arity === 2)));
      const quantifiers: Quantifier[] =
        predicate.arity === 1 ? [randomChoice(rng, ['∀', '∃'] as const)] : difficulty === 'medium' ? [randomChoice(rng, ['∀', '∃'] as const), randomChoice(rng, ['∀', '∃'] as const)] : [randomChoice(rng, ['∀', '∃'] as const), randomChoice(rng, ['∀', '∃'] as const)];
      const candidate: QuantifierMeta = { domain, quantifiers, predicateId: predicate.id, n: randomInt(rng, 2, difficulty === 'hard' ? 4 : 6) };
      meta = candidate;
      if (evaluateQuantified(candidate) === wantTrue) break;
    }
    const m = meta as QuantifierMeta;
    const answer = evaluateQuantified(m);
    return {
      promptText: `The domain is ${formatSet(m.domain)}. Is ${statementText(m)} true or false?`,
      answer,
      answerDisplay: trueFalseWord(answer),
      checkAnswer: booleanCheckAnswer(answer),
      meta: { generatorId: quantifierTruth.id, difficulty, ...m },
    };
  },
  explain(meta): Explanation {
    const m = meta as unknown as QuantifierMeta;
    const answer = evaluateQuantified(m);
    return {
      strategy: [
        '∀x P(x) is true only if P holds for every x in the domain. A single counterexample makes it false.',
        '∃x P(x) is true if P holds for at least one x. A single example (a witness) makes it true.',
        'With two quantifiers, read left to right: for ∀x ∃y, pick any x and then look for a y that may depend on x.',
      ],
      workedSteps: [...explainQuantified(m), `The statement is ${trueFalseWord(answer).toLowerCase()}.`],
      finalAnswerDisplay: trueFalseWord(answer),
    };
  },
};

// --- Negating quantified statements ---------------------------------------------------------------------

interface NegationMeta {
  quantifiers: Quantifier[];
  /** The predicate and its negation as plain text, such as "x < y" and "x ≥ y". */
  predicate: string;
  negated: string;
  alternatives: string[];
}

const CONCRETE_NEGATIONS: [string, string][] = [
  ['x < y', 'x ≥ y'],
  ['x > y', 'x ≤ y'],
  ['x = y', 'x ≠ y'],
  ['x ≤ y', 'x > y'],
];

const flip = (q: Quantifier): Quantifier => (q === '∀' ? '∃' : '∀');
const prefix = (quantifiers: readonly Quantifier[], start = 0): string => quantifiers.map((q, i) => `${q}${['x', 'y'][start + i]}`).join(' ');

const quantifierNegation: ProblemGeneratorModule = {
  id: 'discrete.quantifiers.quantifierNegation',
  grade: COURSE,
  topic: TOPIC,
  label: 'Negating Quantified Statements',
  description: 'Push a negation through ∀ and ∃ using the quantifier forms of De Morgan’s laws.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const count = difficulty === 'easy' ? 1 : 2;
    const quantifiers = Array.from({ length: count }, () => randomChoice(rng, ['∀', '∃'] as const));
    const abstract = difficulty !== 'hard';
    const names = count === 1 ? 'x' : 'x, y';
    const predicate = abstract ? `P(${names})` : randomChoice(rng, CONCRETE_NEGATIONS)[0];
    const negated = abstract ? `¬P(${names})` : (CONCRETE_NEGATIONS.find((pair) => pair[0] === predicate) as [string, string])[1];
    const statement = `${prefix(quantifiers)} ${abstract ? predicate : `(${predicate})`}`;
    const expected = `${prefix(quantifiers.map(flip))} ${abstract ? negated : `(${negated})`}`;
    const alternatives = abstract ? [expected] : [expected, `${prefix(quantifiers.map(flip))} ¬(${predicate})`];
    const concrete = abstract ? '' : ' Your answer should not use the symbol ¬ in front of the whole statement.';
    return {
      promptText: `Write the negation of ${statement} so that the ¬ is applied only to the predicate.${concrete} ${SYMBOL_HINT}`,
      answer: expected,
      answerDisplay: expected,
      checkAnswer: (input) => alternatives.some((alt) => symbolicCheckAnswer(alt)(input)),
      meta: { generatorId: quantifierNegation.id, difficulty, quantifiers, predicate, negated, alternatives },
    };
  },
  explain(meta): Explanation {
    const m = meta as unknown as NegationMeta;
    const flipped = m.quantifiers.map(flip);
    const abstract = m.predicate.startsWith('P');
    const wrap = (text: string) => (abstract ? text : `(${text})`);
    const steps = [`Start with ¬${prefix(m.quantifiers)} ${wrap(m.predicate)}.`];
    for (let i = 0; i < m.quantifiers.length; i++) {
      const rest = m.quantifiers.slice(i + 1);
      const after = i + 1 === m.quantifiers.length ? `${prefix(flipped)} ${abstract ? m.negated : wrap(m.negated)}` : `${prefix(flipped.slice(0, i + 1))} ¬${prefix(rest, i + 1)} ${wrap(m.predicate)}`;
      steps.push(`Move the ¬ past ${m.quantifiers[i]}${['x', 'y'][i]} and change it to ${flipped[i]}${i + 1 === m.quantifiers.length ? ', negating the predicate' : ''}: ${after}.`);
    }
    const answer = `${prefix(flipped)} ${wrap(m.negated)}`;
    return {
      strategy: ['¬∀x P(x) ≡ ∃x ¬P(x): if "everything has the property" is false, something lacks it.', '¬∃x P(x) ≡ ∀x ¬P(x): if "something has the property" is false, everything lacks it.', 'With nested quantifiers, flip each quantifier in turn from left to right and negate the predicate at the end.'],
      workedSteps: [...steps, `The negation is ${answer}.`],
      finalAnswerDisplay: answer,
    };
  },
};

export const generators: ProblemGeneratorModule[] = [quantifierTruth, quantifierNegation];
