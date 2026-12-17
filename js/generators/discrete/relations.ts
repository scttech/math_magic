// Discrete Mathematics, chapter 9: relations (properties, closures, composition, counting
// relations, equivalence relations and partial orders).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { CheckAnswer, Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, formatSet, integerCheckAnswer, setCheckAnswer } from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES } from './common.ts';

const TOPIC = 'relations';

type Level = 'easy' | 'medium' | 'hard';
export type Pair = [number, number];

// --- Relations as lists of pairs -----------------------------------------------------------------------

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const pairText = ([a, b]: Pair): string => `(${a}, ${b})`;
export const sortPairs = (relation: readonly Pair[]): Pair[] => [...relation].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
export const formatPairs = (relation: readonly Pair[]): string => formatSet(sortPairs(relation).map(pairText));
const has = (relation: readonly Pair[], a: number, b: number): boolean => relation.some((p) => p[0] === a && p[1] === b);
const unique = (relation: readonly Pair[]): Pair[] => sortPairs(relation).filter((p, i, all) => i === 0 || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
const yesNo = (value: boolean): string => (value ? 'Yes' : 'No');
const asPairs = (value: unknown): Pair[] => value as Pair[];

export interface Built {
  prompt: string;
  answerDisplay: string;
  check: CheckAnswer;
  strategy: string[];
  steps: string[];
}

export function makeGenerator<Meta extends Record<string, unknown>>(options: {
  /** The registry topic; defaults to relations. */
  topic?: string;
  id: string;
  label: string;
  description: string;
  makeMeta: (level: Level, rng: Rng) => Meta;
  build: (meta: Meta) => Built;
}): ProblemGeneratorModule {
  const module: ProblemGeneratorModule = {
    id: `discrete.${options.topic ?? TOPIC}.${options.id}`,
    grade: COURSE,
    topic: options.topic ?? TOPIC,
    label: options.label,
    description: options.description,
    difficulties: DIFFICULTIES,
    generate({ difficulty, rng }) {
      const meta = options.makeMeta(difficulty as Level, rng);
      const built = options.build(meta);
      return { promptText: built.prompt, answer: built.answerDisplay, answerDisplay: built.answerDisplay, checkAnswer: built.check, meta: { generatorId: module.id, difficulty, ...meta } };
    },
    explain(raw): Explanation {
      const built = options.build(raw as unknown as Meta);
      return { strategy: built.strategy, workedSteps: built.steps, finalAnswerDisplay: built.answerDisplay };
    },
  };
  return module;
}

const SET_HINT = 'Give your answer as a set of pairs, such as {(1, 2), (2, 3)}.';

function randomPairs(rng: Rng, n: number, count: number, allowDiagonal: boolean): Pair[] {
  const all: Pair[] = [];
  for (const a of range(n)) for (const b of range(n)) if (allowDiagonal || a !== b) all.push([a, b]);
  return sortPairs(shuffle(rng, all).slice(0, count));
}

// --- Properties ----------------------------------------------------------------------------------------------------

type Property = 'reflexive' | 'irreflexive' | 'symmetric' | 'antisymmetric' | 'transitive';

const PROPERTY_ORDER: Property[] = ['reflexive', 'irreflexive', 'symmetric', 'antisymmetric', 'transitive'];

const PROPERTY_DEFINITIONS: Record<Property, string> = {
  reflexive: 'Reflexive: (x, x) ∈ R for every element x.',
  irreflexive: 'Irreflexive: (x, x) ∉ R for every element x.',
  symmetric: 'Symmetric: whenever (a, b) ∈ R, also (b, a) ∈ R.',
  antisymmetric: 'Antisymmetric: whenever (a, b) ∈ R and (b, a) ∈ R, then a = b. (Two different elements are never related both ways.)',
  transitive: 'Transitive: whenever (a, b) ∈ R and (b, c) ∈ R, also (a, c) ∈ R.',
};

/** Why the property fails, or null when it holds. */
export function propertyWitness(property: Property, n: number, relation: readonly Pair[]): string | null {
  switch (property) {
    case 'reflexive': {
      const missing = range(n).find((x) => !has(relation, x, x));
      return missing === undefined ? null : `${pairText([missing, missing])} is missing`;
    }
    case 'irreflexive': {
      const found = range(n).find((x) => has(relation, x, x));
      return found === undefined ? null : `${pairText([found, found])} is in R`;
    }
    case 'symmetric': {
      const bad = sortPairs(relation).find(([a, b]) => !has(relation, b, a));
      return bad === undefined ? null : `${pairText(bad)} is in R but ${pairText([bad[1], bad[0]])} is not`;
    }
    case 'antisymmetric': {
      const bad = sortPairs(relation).find(([a, b]) => a !== b && has(relation, b, a));
      return bad === undefined ? null : `${pairText(bad)} and ${pairText([bad[1], bad[0]])} are both in R with ${bad[0]} ≠ ${bad[1]}`;
    }
    case 'transitive': {
      for (const [a, b] of sortPairs(relation)) for (const [b2, c] of sortPairs(relation)) if (b === b2 && !has(relation, a, c)) return `${pairText([a, b])} and ${pairText([b, c])} are in R but ${pairText([a, c])} is not`;
      return null;
    }
  }
}

export const holds = (property: Property, n: number, relation: readonly Pair[]): boolean => propertyWitness(property, n, relation) === null;

interface Rule {
  text: string;
  related: (x: number, y: number) => boolean;
}

const RULES: Rule[] = [
  { text: 'x divides y', related: (x, y) => y % x === 0 },
  { text: 'x ≤ y', related: (x, y) => x <= y },
  { text: 'x < y', related: (x, y) => x < y },
  { text: 'x + y is even', related: (x, y) => (x + y) % 2 === 0 },
  { text: 'x + y = 7', related: (x, y) => x + y === 7 },
  { text: 'x − y is a multiple of 3', related: (x, y) => (x - y) % 3 === 0 },
  { text: '|x − y| = 1', related: (x, y) => Math.abs(x - y) === 1 },
  { text: 'x ≠ y', related: (x, y) => x !== y },
  { text: 'x = y', related: (x, y) => x === y },
  { text: 'x ≥ y + 2', related: (x, y) => x >= y + 2 },
];

const RULE_DOMAIN = 6;
const ruleRelation = (rule: number): Pair[] => range(RULE_DOMAIN).flatMap((x) => range(RULE_DOMAIN).filter((y) => RULES[rule].related(x, y)).map((y): Pair => [x, y]));

function transitiveClosureRounds(n: number, relation: readonly Pair[]): { closure: Pair[]; rounds: Pair[][] } {
  let current = unique(relation);
  const rounds: Pair[][] = [];
  for (;;) {
    const added: Pair[] = [];
    for (const [a, b] of current) for (const [b2, c] of current) if (b === b2 && !has(current, a, c) && !added.some((p) => p[0] === a && p[1] === c)) added.push([a, c]);
    if (added.length === 0) return { closure: current, rounds };
    rounds.push(sortPairs(added));
    current = sortPairs([...current, ...added]);
  }
}

function listedRelation(rng: Rng, n: number, property: Property, want: boolean): Pair[] {
  let candidate: Pair[] = [];
  for (let tries = 0; tries < 600; tries++) {
    candidate = randomPairs(rng, n, randomInt(rng, 2, n + 2), true);
    if (rng() < 0.5) {
      if (property === 'reflexive') candidate = unique([...candidate, ...range(n).map((x): Pair => [x, x])]);
      else if (property === 'symmetric') candidate = unique([...candidate, ...candidate.map(([a, b]): Pair => [b, a])]);
      else if (property === 'transitive') candidate = transitiveClosureRounds(n, candidate).closure;
      else if (property === 'antisymmetric') candidate = candidate.filter(([a, b]) => a <= b || !has(candidate, b, a));
    }
    if (holds(property, n, candidate) === want && candidate.length > 0) return candidate;
  }
  return candidate;
}

const PROPERTY_STRATEGY = [
  'Check each property against its definition, and look for a single pair (or pair of pairs) that breaks it. One counterexample is enough to show a property fails.',
  ...PROPERTY_ORDER.map((p) => PROPERTY_DEFINITIONS[p]),
  'Antisymmetric is not the opposite of symmetric: a relation can be both (like equality) or neither.',
];

interface PropertyMeta extends Record<string, unknown> {
  kind: 'listed' | 'rule' | 'count';
  n: number;
  pairs: Pair[];
  rule: number;
  property: Property;
}

const relationProperties = makeGenerator<PropertyMeta>({
  id: 'relationProperties',
  label: 'Properties of Relations',
  description: 'Decide whether a relation is reflexive, symmetric, antisymmetric or transitive, or count which properties it has.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const property = randomChoice<Property>(rng, ['reflexive', 'symmetric']);
      return { kind: 'listed', n: 3, pairs: listedRelation(rng, 3, property, rng() < 0.5), rule: 0, property };
    }
    if (level === 'medium' && rng() < 0.5) {
      const property = randomChoice<Property>(rng, ['antisymmetric', 'transitive']);
      return { kind: 'listed', n: 4, pairs: listedRelation(rng, 4, property, rng() < 0.5), rule: 0, property };
    }
    const rule = randomInt(rng, 0, RULES.length - 1);
    return level === 'medium' ? { kind: 'rule', n: RULE_DOMAIN, pairs: [], rule, property: randomChoice(rng, PROPERTY_ORDER) } : { kind: 'count', n: RULE_DOMAIN, pairs: [], rule, property: 'reflexive' };
  },
  build({ kind, n, pairs, rule, property }) {
    const domainText = formatSet(range(n));
    const relation = kind === 'listed' ? asPairs(pairs) : ruleRelation(rule);
    const description = kind === 'listed' ? `Let R = ${formatPairs(relation)} be a relation on ${domainText}.` : `On the set ${domainText}, x R y means ${RULES[rule].text}.`;
    if (kind === 'count') {
      const results = PROPERTY_ORDER.map((p) => ({ p, witness: propertyWitness(p, n, relation) }));
      const total = results.filter((r) => r.witness === null).length;
      return {
        prompt: `${description} How many of these five properties does R have: reflexive, irreflexive, symmetric, antisymmetric, transitive?`,
        answerDisplay: String(total),
        check: integerCheckAnswer(total),
        strategy: PROPERTY_STRATEGY,
        steps: [...results.map(({ p, witness }) => `${p[0].toUpperCase()}${p.slice(1)}: ${witness === null ? 'yes' : `no, because ${witness}`}.`), `R has ${total} of the five properties.`],
      };
    }
    const witness = propertyWitness(property, n, relation);
    const answer = witness === null;
    return {
      prompt: `${description} Is R ${property}? Answer Yes or No.`,
      answerDisplay: yesNo(answer),
      check: booleanCheckAnswer(answer),
      strategy: PROPERTY_STRATEGY,
      steps: [PROPERTY_DEFINITIONS[property], ...(kind === 'rule' ? [`Written out, R = ${formatPairs(relation)}.`] : []), answer ? `Checking every case, nothing breaks the definition, so R is ${property}.` : `R is not ${property}: ${witness}.`],
    };
  },
});

// --- Closures -----------------------------------------------------------------------------------------------------------------

type ClosureKind = 'reflexive' | 'symmetric' | 'transitive' | 'transitiveCount';

interface ClosureMeta extends Record<string, unknown> {
  kind: ClosureKind;
  n: number;
  pairs: Pair[];
}

const reflexiveClosure = (n: number, relation: readonly Pair[]): Pair[] => unique([...relation, ...range(n).map((x): Pair => [x, x])]);
const symmetricClosure = (relation: readonly Pair[]): Pair[] => unique([...relation, ...relation.map(([a, b]): Pair => [b, a])]);

const CLOSURE_STRATEGY = [
  'The closure of R with respect to a property is the smallest relation containing R that has the property: add only the pairs that are forced.',
  'Reflexive closure: add (x, x) for every x. Symmetric closure: add (b, a) for every (a, b). Transitive closure: keep adding (a, c) whenever (a, b) and (b, c) are present, until nothing new appears.',
];

const closures = makeGenerator<ClosureMeta>({
  id: 'closures',
  label: 'Closures of Relations',
  description: 'Find the reflexive, symmetric or transitive closure of a small relation, or count the pairs in a transitive closure.',
  makeMeta(level, rng) {
    const kind: ClosureKind = level === 'easy' ? randomChoice<ClosureKind>(rng, ['reflexive', 'symmetric']) : level === 'medium' ? randomChoice<ClosureKind>(rng, ['symmetric', 'transitive']) : 'transitiveCount';
    const n = level === 'easy' ? 3 : level === 'medium' ? (kind === 'transitive' ? 3 : 4) : 5;
    for (let tries = 0; tries < 400; tries++) {
      const count = kind === 'transitiveCount' ? randomInt(rng, 4, 6) : randomInt(rng, 2, 4);
      const pairs = randomPairs(rng, n, count, kind === 'reflexive');
      const closure = kind === 'reflexive' ? reflexiveClosure(n, pairs) : kind === 'symmetric' ? symmetricClosure(pairs) : transitiveClosureRounds(n, pairs).closure;
      if (closure.length > pairs.length && closure.length <= (kind === 'transitiveCount' ? 25 : 9) && (kind !== 'transitive' || closure.length - pairs.length <= 3)) return { kind, n, pairs };
    }
    return { kind, n, pairs: [[1, 2], [2, 3]] };
  },
  build({ kind, n, pairs }) {
    const relation = asPairs(pairs);
    const domainText = formatSet(range(n));
    const base = `Let R = ${formatPairs(relation)} be a relation on ${domainText}.`;
    if (kind === 'reflexive') {
      const closure = reflexiveClosure(n, relation);
      const added = closure.filter((p) => !has(relation, p[0], p[1]));
      return { prompt: `${base} Find the reflexive closure of R. ${SET_HINT}`, answerDisplay: formatPairs(closure), check: setCheckAnswer(formatPairs(closure)), strategy: CLOSURE_STRATEGY, steps: [`Every pair (x, x) must be present. Missing: ${added.map(pairText).join(', ')}.`, `Reflexive closure = ${formatPairs(closure)}.`] };
    }
    if (kind === 'symmetric') {
      const closure = symmetricClosure(relation);
      const added = closure.filter((p) => !has(relation, p[0], p[1]));
      return { prompt: `${base} Find the symmetric closure of R. ${SET_HINT}`, answerDisplay: formatPairs(closure), check: setCheckAnswer(formatPairs(closure)), strategy: CLOSURE_STRATEGY, steps: [`For each (a, b) in R we need (b, a). Missing: ${added.map(pairText).join(', ')}.`, `Symmetric closure = ${formatPairs(closure)}.`] };
    }
    const { closure, rounds } = transitiveClosureRounds(n, relation);
    const steps = rounds.map((added, i) => `Round ${i + 1}: add ${added.map(pairText).join(', ')}.`);
    if (kind === 'transitive') {
      return { prompt: `${base} Find the transitive closure of R. ${SET_HINT}`, answerDisplay: formatPairs(closure), check: setCheckAnswer(formatPairs(closure)), strategy: CLOSURE_STRATEGY, steps: [...steps, 'No new pairs appear, so we are done.', `Transitive closure = ${formatPairs(closure)}.`] };
    }
    return {
      prompt: `${base} How many ordered pairs are in the transitive closure of R?`,
      answerDisplay: String(closure.length),
      check: integerCheckAnswer(closure.length),
      strategy: CLOSURE_STRATEGY,
      steps: [`R has ${relation.length} pairs.`, ...steps, `Transitive closure = ${formatPairs(closure)}, which has ${closure.length} pairs.`],
    };
  },
});

// --- Composition ----------------------------------------------------------------------------------------------------------------------

/** S ∘ R = {(a, c) : (a, b) ∈ R and (b, c) ∈ S for some b}. */
export function compose(r: readonly Pair[], s: readonly Pair[]): Pair[] {
  const result: Pair[] = [];
  for (const [a, b] of r) for (const [b2, c] of s) if (b === b2) result.push([a, c]);
  return unique(result);
}

interface CompositionMeta extends Record<string, unknown> {
  kind: 'compose' | 'square' | 'count';
  n: number;
  r: Pair[];
  s: Pair[];
}

const COMPOSITION_STRATEGY = [
  'The composite S ∘ R contains (a, c) exactly when you can go from a to some b by R, then from that b to c by S.',
  'For each pair (a, b) in R, look for pairs in S that start at b. Each one gives a pair (a, c) in S ∘ R.',
  'The square R² = R ∘ R uses R for both steps.',
];

const composition = makeGenerator<CompositionMeta>({
  id: 'composition',
  label: 'Composition of Relations',
  description: 'Find the composite S ∘ R of two relations, the square R², or count the pairs in a composite.',
  makeMeta(level, rng) {
    const n = 4;
    for (let tries = 0; tries < 400; tries++) {
      if (level === 'easy') {
        const r = randomPairs(rng, n, 3, true);
        const s = randomPairs(rng, n, 3, true);
        if (compose(r, s).length >= 2) return { kind: 'compose', n, r, s };
      } else if (level === 'medium') {
        const r = randomPairs(rng, n, randomInt(rng, 4, 5), true);
        const squared = compose(r, r);
        if (squared.length >= 2 && squared.length <= 7) return { kind: 'square', n, r, s: [] };
      } else {
        const r = randomPairs(rng, n, randomInt(rng, 6, 8), true);
        const s = randomPairs(rng, n, randomInt(rng, 6, 8), true);
        if (compose(r, s).length >= 5) return { kind: 'count', n, r, s };
      }
    }
    return { kind: 'compose', n, r: [[1, 2], [2, 3]], s: [[2, 4], [3, 1]] };
  },
  build({ kind, n, r, s }) {
    const first = asPairs(r);
    const second = kind === 'square' ? first : asPairs(s);
    const result = compose(first, second);
    const domainText = formatSet(range(n));
    const definition = 'where (a, c) ∈ S ∘ R means (a, b) ∈ R and (b, c) ∈ S for some b';
    const steps = sortPairs(first).map(([a, b]) => {
      const next = sortPairs(second).filter(([b2]) => b2 === b);
      return next.length === 0 ? `${pairText([a, b])} ∈ R: no pair in ${kind === 'square' ? 'R' : 'S'} starts at ${b}.` : `${pairText([a, b])} ∈ R: ${next.map(([, c]) => `${pairText([b, c])} ∈ ${kind === 'square' ? 'R' : 'S'}`).join(' and ')} give ${next.map(([, c]) => pairText([a, c])).join(', ')}.`;
    });
    if (kind === 'square') {
      return { prompt: `Let R = ${formatPairs(first)} be a relation on ${domainText}. Find R² = R ∘ R. ${SET_HINT}`, answerDisplay: formatPairs(result), check: setCheckAnswer(formatPairs(result)), strategy: COMPOSITION_STRATEGY, steps: [...steps, `R² = ${formatPairs(result)}.`] };
    }
    const setup = `Let R = ${formatPairs(first)} and S = ${formatPairs(second)} be relations on ${domainText}.`;
    if (kind === 'compose') {
      return { prompt: `${setup} Find S ∘ R, ${definition}. ${SET_HINT}`, answerDisplay: formatPairs(result), check: setCheckAnswer(formatPairs(result)), strategy: COMPOSITION_STRATEGY, steps: [...steps, `S ∘ R = ${formatPairs(result)}.`] };
    }
    return { prompt: `${setup} How many ordered pairs are in S ∘ R, ${definition}?`, answerDisplay: String(result.length), check: integerCheckAnswer(result.length), strategy: COMPOSITION_STRATEGY, steps: [...steps, `The distinct pairs are ${formatPairs(result)}, which is ${result.length}.`] };
  },
});

// --- Counting relations ---------------------------------------------------------------------------------------------------------------------

type CountKind = 'total' | 'reflexive' | 'symmetric' | 'antisymmetric' | 'reflexiveSymmetric' | 'asymmetric';

export function relationCount(kind: CountKind, n: number): number {
  const offDiagonal = (n * (n - 1)) / 2;
  switch (kind) {
    case 'total':
      return 2 ** (n * n);
    case 'reflexive':
      return 2 ** (n * (n - 1));
    case 'symmetric':
      return 2 ** (n * (n + 1) / 2);
    case 'antisymmetric':
      return 2 ** n * 3 ** offDiagonal;
    case 'reflexiveSymmetric':
      return 2 ** offDiagonal;
    case 'asymmetric':
      return 3 ** offDiagonal;
  }
}

const COUNT_REASONS: Record<CountKind, (n: number) => string[]> = {
  total: (n) => [`A relation is a subset of the ${n}² = ${n * n} ordered pairs, and each pair is either in or out.`, `2^${n * n} = ${2 ** (n * n)}.`],
  reflexive: (n) => [`The ${n} pairs (x, x) must all be in R. Each of the other ${n * n} − ${n} = ${n * (n - 1)} pairs is free to be in or out.`, `2^${n * (n - 1)} = ${2 ** (n * (n - 1))}.`],
  symmetric: (n) => [`Group the pairs: ${n} diagonal pairs (x, x), each in or out, and ${(n * (n - 1)) / 2} unordered pairs {a, b}, where (a, b) and (b, a) are in or out together.`, `That is ${n} + ${(n * (n - 1)) / 2} = ${(n * (n + 1)) / 2} independent choices, so 2^${(n * (n + 1)) / 2} = ${relationCount('symmetric', n)}.`],
  antisymmetric: (n) => [`Each of the ${n} diagonal pairs is in or out: 2 choices.`, `For each of the ${(n * (n - 1)) / 2} unordered pairs {a, b} with a ≠ b there are 3 choices: only (a, b), only (b, a), or neither (not both).`, `2^${n} · 3^${(n * (n - 1)) / 2} = ${relationCount('antisymmetric', n)}.`],
  reflexiveSymmetric: (n) => [`The diagonal is forced, and each of the ${(n * (n - 1)) / 2} unordered pairs {a, b} is in or out as a pair.`, `2^${(n * (n - 1)) / 2} = ${relationCount('reflexiveSymmetric', n)}.`],
  asymmetric: (n) => [`Asymmetric means (a, b) ∈ R implies (b, a) ∉ R, which also rules out every pair (x, x). Each of the ${(n * (n - 1)) / 2} unordered pairs {a, b} has 3 choices: only (a, b), only (b, a), or neither.`, `3^${(n * (n - 1)) / 2} = ${relationCount('asymmetric', n)}.`],
};

const COUNT_NAMES: Record<CountKind, string> = {
  total: 'relations',
  reflexive: 'reflexive relations',
  symmetric: 'symmetric relations',
  antisymmetric: 'antisymmetric relations',
  reflexiveSymmetric: 'relations that are both reflexive and symmetric',
  asymmetric: 'asymmetric relations (where (a, b) ∈ R means (b, a) ∉ R)',
};

interface CountMeta extends Record<string, unknown> {
  kind: CountKind;
  n: number;
}

const countRelations = makeGenerator<CountMeta>({
  id: 'countRelations',
  label: 'Counting Relations',
  description: 'Count how many relations on an n-element set are reflexive, symmetric, antisymmetric and so on.',
  makeMeta(level, rng) {
    if (level === 'easy') return rng() < 0.5 ? { kind: 'total', n: randomInt(rng, 2, 3) } : { kind: 'reflexive', n: randomInt(rng, 2, 4) };
    if (level === 'medium') return rng() < 0.5 ? { kind: 'symmetric', n: randomInt(rng, 2, 4) } : { kind: 'antisymmetric', n: randomInt(rng, 2, 3) };
    const kind = randomChoice<CountKind>(rng, ['antisymmetric', 'reflexiveSymmetric', 'asymmetric']);
    return { kind, n: kind === 'antisymmetric' ? randomInt(rng, 4, 5) : kind === 'reflexiveSymmetric' ? randomInt(rng, 4, 6) : randomInt(rng, 3, 5) };
  },
  build({ kind, n }) {
    const answer = relationCount(kind, n);
    return {
      prompt: `How many ${COUNT_NAMES[kind]} are there on a set with ${n} elements?`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy: ['A relation on an n-element set is a subset of its n² ordered pairs. To count relations with a property, decide how many independent in-or-out choices there are, and how many options each choice has.', 'Pairs (a, b) and (b, a) with a ≠ b are linked by symmetry and antisymmetry; the diagonal pairs (x, x) stand alone.'],
      steps: COUNT_REASONS[kind](n),
    };
  },
});

// --- Equivalence relations ----------------------------------------------------------------------------------------------------------------------

type EquivalenceKind = 'classCount' | 'classSize' | 'partitionPairs' | 'bell';

interface EquivalenceMeta extends Record<string, unknown> {
  kind: EquivalenceKind;
  m: number;
  size: number;
  a: number;
  blocks: number[];
}

/** Stirling numbers of the second kind: partitions of n items into exactly k blocks. */
export function stirling(n: number, k: number): number {
  if (n === k) return 1;
  if (k === 0 || k > n) return 0;
  return k * stirling(n - 1, k) + stirling(n - 1, k - 1);
}

/** The Bell number: the number of equivalence relations on an n-element set. */
export const bell = (n: number): number => Array.from({ length: n }, (_, i) => stirling(n, i + 1)).reduce((total, x) => total + x, 0);

const EQUIVALENCE_STRATEGY = [
  'An equivalence relation is reflexive, symmetric and transitive. It splits the set into equivalence classes: groups of elements that are all related to each other, with no overlap.',
  'Conversely, every partition of a set into nonempty blocks gives an equivalence relation, so the number of equivalence relations on an n-element set equals the number of partitions (the Bell number Bₙ).',
  'The number of ordered pairs in the relation from a partition with block sizes s₁, s₂, … is s₁² + s₂² + ⋯, since every element of a block is related to every element of the block, itself included.',
];

const equivalenceRelations = makeGenerator<EquivalenceMeta>({
  id: 'equivalenceRelations',
  label: 'Equivalence Relations and Classes',
  description: 'Count equivalence classes, find the size of a class, count related pairs from a partition, and count equivalence relations.',
  makeMeta(level, rng) {
    const none = { m: 0, size: 0, a: 0, blocks: [] as number[] };
    if (level === 'easy') {
      const m = randomInt(rng, 3, 7);
      return { ...none, kind: 'classCount', m, size: randomInt(rng, 2 * m, 4 * m) };
    }
    if (level === 'medium') {
      if (rng() < 0.5) {
        const m = randomInt(rng, 3, 7);
        const size = randomInt(rng, 3 * m, 5 * m + 3);
        return { ...none, kind: 'classSize', m, size, a: randomInt(rng, 1, m) };
      }
      const k = randomInt(rng, 2, 4);
      return { ...none, kind: 'partitionPairs', blocks: Array.from({ length: k }, () => randomInt(rng, 1, 5)).sort((x, y) => y - x) };
    }
    return { ...none, kind: 'bell', size: randomInt(rng, 3, 6) };
  },
  build({ kind, m, size, a, blocks }) {
    switch (kind) {
      case 'classCount':
        return {
          prompt: `On the set {1, 2, …, ${size}}, define a ~ b to mean that a ≡ b (mod ${m}). This is an equivalence relation. How many equivalence classes does it have?`,
          answerDisplay: String(m),
          check: integerCheckAnswer(m),
          strategy: EQUIVALENCE_STRATEGY,
          steps: [`a ~ b means a and b have the same remainder when divided by ${m}. The possible remainders are 0, 1, …, ${m - 1}: that is ${m} values.`, `Each remainder actually occurs among 1, …, ${size} (since ${size} ≥ ${m}), so there are ${m} classes.`],
        };
      case 'classSize': {
        const members = range(size).filter((x) => x % m === a % m);
        return {
          prompt: `On the set {1, 2, …, ${size}}, define x ~ y to mean that x ≡ y (mod ${m}). How many elements are in the equivalence class of ${a}?`,
          answerDisplay: String(members.length),
          check: integerCheckAnswer(members.length),
          strategy: EQUIVALENCE_STRATEGY,
          steps: [`The class of ${a} is every x in the set with remainder ${a % m} mod ${m}.`, `That is ${members.length <= 12 ? members.join(', ') : `${members.slice(0, 4).join(', ')}, …, ${members[members.length - 1]}`}.`, `Count: ${members.length}.`],
        };
      }
      case 'partitionPairs': {
        const total = blocks.reduce((s, b) => s + b, 0);
        const pairs = blocks.reduce((s, b) => s + b * b, 0);
        return {
          prompt: `A set with ${total} elements is partitioned into blocks of sizes ${blocks.join(', ')}. Two elements are related when they lie in the same block. How many ordered pairs (a, b) are in this equivalence relation?`,
          answerDisplay: String(pairs),
          check: integerCheckAnswer(pairs),
          strategy: EQUIVALENCE_STRATEGY,
          steps: [`A block of size s contributes s · s ordered pairs (every element with every element, including itself).`, `${blocks.map((b) => `${b}² = ${b * b}`).join(', ')}.`, `Sum: ${blocks.map((b) => b * b).join(' + ')} = ${pairs}.`],
        };
      }
      case 'bell': {
        const row = Array.from({ length: size }, (_, i) => stirling(size, i + 1));
        return {
          prompt: `How many different equivalence relations are there on a set with ${size} elements?`,
          answerDisplay: String(bell(size)),
          check: integerCheckAnswer(bell(size)),
          strategy: EQUIVALENCE_STRATEGY,
          steps: [`Equivalence relations correspond to partitions, so count partitions by the number of blocks k: S(${size}, k).`, `${row.map((count, i) => `S(${size}, ${i + 1}) = ${count}`).join(', ')}.`, `Total: ${row.join(' + ')} = ${bell(size)}.`],
        };
      }
    }
  },
});

// --- Partial orders ----------------------------------------------------------------------------------------------------------------------------------

type OrderKind = 'extremal' | 'bound' | 'covers' | 'chain' | 'antichain';

interface OrderMeta extends Record<string, unknown> {
  kind: OrderKind;
  n: number;
  elements: number[];
  a: number;
  b: number;
  mode: string;
}

const divisorsOf = (n: number): number[] => range(n).filter((d) => n % d === 0);
const divides = (x: number, y: number): boolean => y % x === 0;

export function maximalElements(elements: readonly number[]): number[] {
  return elements.filter((x) => !elements.some((y) => y !== x && divides(x, y)));
}

export function minimalElements(elements: readonly number[]): number[] {
  return elements.filter((x) => !elements.some((y) => y !== x && divides(y, x)));
}

export function coverCount(n: number, a: number): number[] {
  const divisors = divisorsOf(n);
  return divisors.filter((d) => d !== a && divides(a, d) && !divisors.some((e) => e !== a && e !== d && divides(a, e) && divides(e, d)));
}

export function longestChainLength(n: number): number {
  const divisors = divisorsOf(n);
  const best = new Map<number, number>();
  for (const d of divisors) best.set(d, 1 + Math.max(0, ...divisors.filter((e) => e !== d && divides(e, d)).map((e) => best.get(e) as number)));
  return Math.max(...best.values());
}

export function largestAntichainSize(n: number): number {
  const divisors = divisorsOf(n);
  let best = 0;
  for (let mask = 0; mask < 1 << divisors.length; mask++) {
    const chosen = divisors.filter((_, i) => mask & (1 << i));
    if (chosen.length > best && chosen.every((x) => chosen.every((y) => x === y || (!divides(x, y) && !divides(y, x))))) best = chosen.length;
  }
  return best;
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const ORDER_STRATEGY = [
  'A partial order is reflexive, antisymmetric and transitive. In the poset (S, |), x ≤ y means x divides y.',
  'An element is maximal if nothing else in the set is above it (no other element is a multiple of it), and minimal if nothing is below it. y covers x if x < y with nothing strictly between them.',
  'In the divisors of n, the least upper bound of a and b is lcm(a, b) and the greatest lower bound is gcd(a, b). A chain is a set of elements all comparable with each other; an antichain is a set where none are comparable.',
];

const partialOrders = makeGenerator<OrderMeta>({
  id: 'partialOrders',
  label: 'Partial Orders and Posets',
  description: 'Work with divisibility posets: maximal and minimal elements, bounds, covering elements, chains and antichains.',
  makeMeta(level, rng) {
    const none = { n: 0, elements: [] as number[], a: 0, b: 0, mode: '' };
    if (level === 'easy') {
      const elements = sortPairsOfNumbers(shuffle(rng, range(12)).slice(0, randomInt(rng, 6, 8)));
      return { ...none, kind: 'extremal', elements, mode: rng() < 0.5 ? 'maximal' : 'minimal' };
    }
    if (level === 'medium') {
      const n = randomChoice(rng, [12, 18, 20, 24, 30, 36, 40, 45, 48, 60]);
      const divisors = divisorsOf(n);
      if (rng() < 0.5) {
        const kind: OrderKind = 'bound';
        let a = randomChoice(rng, divisors);
        let b = randomChoice(rng, divisors);
        while (a === b || divides(a, b) || divides(b, a)) {
          a = randomChoice(rng, divisors);
          b = randomChoice(rng, divisors);
          if (divisors.length < 4) break;
        }
        return { ...none, kind, n, a, b, mode: rng() < 0.5 ? 'lub' : 'glb' };
      }
      const candidates = divisors.filter((d) => d !== n && coverCount(n, d).length >= 2);
      return { ...none, kind: 'covers', n, a: randomChoice(rng, candidates.length > 0 ? candidates : [1]) };
    }
    return { ...none, kind: rng() < 0.5 ? 'chain' : 'antichain', n: randomChoice(rng, [24, 30, 36, 48, 60, 72, 84, 90]) };
  },
  build({ kind, n, elements, a, b, mode }) {
    switch (kind) {
      case 'extremal': {
        const result = mode === 'maximal' ? maximalElements(elements) : minimalElements(elements);
        return {
          prompt: `Consider the poset (${formatSet(elements)}, |), where x ≤ y means that x divides y. How many ${mode} elements does it have?`,
          answerDisplay: String(result.length),
          check: integerCheckAnswer(result.length),
          strategy: ORDER_STRATEGY,
          steps: [
            ...elements.map((x) => {
              const others = elements.filter((y) => y !== x && (mode === 'maximal' ? divides(x, y) : divides(y, x)));
              const noun = mode === 'maximal' ? 'multiple' : 'divisor';
              return others.length > 0 ? `${x}: ${others.join(', ')} ${others.length === 1 ? `is a ${noun}` : `are ${noun}s`} in the set, so ${x} is not ${mode}.` : `${x}: no other element of the set is a ${noun} of ${x}, so it is ${mode}.`;
            }),
            `The ${mode} elements are ${result.join(', ')}: ${result.length}.`,
          ],
        };
      }
      case 'bound': {
        const answer = mode === 'lub' ? (a / gcd(a, b)) * b : gcd(a, b);
        return {
          prompt: `In the poset of the positive divisors of ${n}, ordered by divisibility, find the ${mode === 'lub' ? 'least upper bound' : 'greatest lower bound'} of ${a} and ${b}.`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy: ORDER_STRATEGY,
          steps: mode === 'lub' ? [`An upper bound is a divisor of ${n} that both ${a} and ${b} divide. The least one is lcm(${a}, ${b}).`, `lcm(${a}, ${b}) = ${a}·${b} ÷ gcd(${a}, ${b}) = ${a * b} ÷ ${gcd(a, b)} = ${answer}.`] : [`A lower bound is a number that divides both ${a} and ${b}. The greatest one is gcd(${a}, ${b}).`, `gcd(${a}, ${b}) = ${answer}.`],
        };
      }
      case 'covers': {
        const covering = coverCount(n, a);
        return {
          prompt: `In the poset of the positive divisors of ${n}, ordered by divisibility, how many elements cover ${a}? (y covers x when x < y and no element lies strictly between them.)`,
          answerDisplay: String(covering.length),
          check: integerCheckAnswer(covering.length),
          strategy: ORDER_STRATEGY,
          steps: [`The divisors of ${n} that ${a} divides, other than ${a} itself: ${divisorsOf(n).filter((d) => d !== a && divides(a, d)).join(', ')}.`, `Keep those with nothing strictly between: these are ${a} times a prime. They are ${covering.join(', ')}.`, `That is ${covering.length} elements.`],
        };
      }
      case 'chain': {
        const length = longestChainLength(n);
        return {
          prompt: `In the poset of the positive divisors of ${n}, ordered by divisibility, how many elements are in a longest chain (a set in which any two elements are comparable)?`,
          answerDisplay: String(length),
          check: integerCheckAnswer(length),
          strategy: ORDER_STRATEGY,
          steps: [`A longest chain starts at 1 and multiplies by one prime at a time up to ${n}.`, `${n} has ${length - 1} prime factors counted with multiplicity, so the chain has ${length - 1} steps.`, `The chain has ${length} elements.`],
        };
      }
      case 'antichain': {
        const size = largestAntichainSize(n);
        return {
          prompt: `In the poset of the positive divisors of ${n}, ordered by divisibility, what is the size of the largest antichain (a set in which no element divides another)?`,
          answerDisplay: String(size),
          check: integerCheckAnswer(size),
          strategy: ORDER_STRATEGY,
          steps: [`The divisors of ${n} are ${divisorsOf(n).join(', ')}.`, `Search for the largest subset where no element divides another. The largest has ${size} elements.`, `For example: ${bestAntichain(n).join(', ')}.`],
        };
      }
    }
  },
});

function sortPairsOfNumbers(values: number[]): number[] {
  return [...values].sort((x, y) => x - y);
}

function bestAntichain(n: number): number[] {
  const divisors = divisorsOf(n);
  let best: number[] = [];
  for (let mask = 0; mask < 1 << divisors.length; mask++) {
    const chosen = divisors.filter((_, i) => mask & (1 << i));
    if (chosen.length > best.length && chosen.every((x) => chosen.every((y) => x === y || (!divides(x, y) && !divides(y, x))))) best = chosen;
  }
  return best;
}

export const generators: ProblemGeneratorModule[] = [relationProperties, closures, composition, countRelations, equivalenceRelations, partialOrders];

// Exposed for tests.
export const _internal = { RULES, ruleRelation, transitiveClosureRounds, reflexiveClosure, symmetricClosure, divisorsOf };
