// Discrete Mathematics, chapter 2: sets and set operations.
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, canonicalizeElement, canonicalizeSet, formatSet, integerCheckAnswer, setCheckAnswer, sortElements } from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES, trueFalseWord } from './common.ts';

const TOPIC = 'sets';
const SET_HINT = 'Enter your answer as a set, such as {1, 2, 3}, or ∅ for the empty set.';

function randomSubset(rng: Rng, universe: readonly number[], minSize: number, maxSize: number): number[] {
  return sortElements(shuffle(rng, universe).slice(0, randomInt(rng, minSize, maxSize)));
}

const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const union = (a: readonly number[], b: readonly number[]): number[] => sortElements(Array.from(new Set([...a, ...b])));
const intersection = (a: readonly number[], b: readonly number[]): number[] => a.filter((x) => b.includes(x));
const difference = (a: readonly number[], b: readonly number[]): number[] => a.filter((x) => !b.includes(x));
const complement = (a: readonly number[], universe: readonly number[]): number[] => difference(universe, a);

// --- Set operations -----------------------------------------------------------------

interface SetOperationTemplate {
  difficulty: 'easy' | 'medium' | 'hard';
  text: string;
  /** Each step is a partial result; the last one is the answer. */
  steps: { text: string; value: (s: SetEnv) => number[] }[];
}

interface SetEnv {
  A: number[];
  B: number[];
  C: number[];
  U: number[];
}

const SET_OPERATION_TEMPLATES: SetOperationTemplate[] = [
  { difficulty: 'easy', text: 'A ∪ B', steps: [{ text: 'A ∪ B', value: ({ A, B }) => union(A, B) }] },
  { difficulty: 'easy', text: 'A ∩ B', steps: [{ text: 'A ∩ B', value: ({ A, B }) => intersection(A, B) }] },
  { difficulty: 'easy', text: 'A − B', steps: [{ text: 'A − B', value: ({ A, B }) => difference(A, B) }] },
  { difficulty: 'easy', text: 'B − A', steps: [{ text: 'B − A', value: ({ A, B }) => difference(B, A) }] },
  {
    difficulty: 'medium',
    text: 'A ⊕ B',
    steps: [
      { text: 'A − B', value: ({ A, B }) => difference(A, B) },
      { text: 'B − A', value: ({ A, B }) => difference(B, A) },
      { text: 'A ⊕ B = (A − B) ∪ (B − A)', value: ({ A, B }) => union(difference(A, B), difference(B, A)) },
    ],
  },
  {
    difficulty: 'medium',
    text: 'the complement of A (everything in U that is not in A)',
    steps: [{ text: 'Ā', value: ({ A, U }) => complement(A, U) }],
  },
  {
    difficulty: 'medium',
    text: 'the complement of A ∪ B',
    steps: [
      { text: 'A ∪ B', value: ({ A, B }) => union(A, B) },
      { text: 'complement of A ∪ B', value: ({ A, B, U }) => complement(union(A, B), U) },
    ],
  },
  {
    difficulty: 'hard',
    text: '(A ∪ B) ∩ C',
    steps: [
      { text: 'A ∪ B', value: ({ A, B }) => union(A, B) },
      { text: '(A ∪ B) ∩ C', value: ({ A, B, C }) => intersection(union(A, B), C) },
    ],
  },
  {
    difficulty: 'hard',
    text: 'A − (B ∩ C)',
    steps: [
      { text: 'B ∩ C', value: ({ B, C }) => intersection(B, C) },
      { text: 'A − (B ∩ C)', value: ({ A, B, C }) => difference(A, intersection(B, C)) },
    ],
  },
  {
    difficulty: 'hard',
    text: '(A ∩ B) ∪ (C − A)',
    steps: [
      { text: 'A ∩ B', value: ({ A, B }) => intersection(A, B) },
      { text: 'C − A', value: ({ A, C }) => difference(C, A) },
      { text: '(A ∩ B) ∪ (C − A)', value: ({ A, B, C }) => union(intersection(A, B), difference(C, A)) },
    ],
  },
  {
    difficulty: 'hard',
    text: 'the complement of (A ∩ B), together with C',
    steps: [
      { text: 'A ∩ B', value: ({ A, B }) => intersection(A, B) },
      { text: 'complement of A ∩ B', value: ({ A, B, U }) => complement(intersection(A, B), U) },
      { text: 'the complement of A ∩ B, together with C', value: ({ A, B, C, U }) => union(complement(intersection(A, B), U), C) },
    ],
  },
];

interface SetOperationMeta {
  templateIndex: number;
  env: SetEnv;
}

const setOperation: ProblemGeneratorModule = {
  id: 'discrete.sets.setOperation',
  grade: COURSE,
  topic: TOPIC,
  label: 'Set Operations',
  description: 'Find the union, intersection, difference, symmetric difference or complement of sets.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const U = range(1, difficulty === 'easy' ? 8 : 10);
    const env: SetEnv = {
      U,
      A: randomSubset(rng, U, 3, 5),
      B: randomSubset(rng, U, 3, 5),
      C: randomSubset(rng, U, 3, 5),
    };
    const candidates = SET_OPERATION_TEMPLATES.map((template, index) => ({ template, index })).filter((e) => e.template.difficulty === difficulty);
    const { template, index } = randomChoice(rng, candidates);
    const answer = template.steps[template.steps.length - 1].value(env);
    const needsUniverse = template.text.includes('complement');
    const defs = [`A = ${formatSet(env.A)}`, `B = ${formatSet(env.B)}`];
    if (template.text.includes('C')) defs.push(`C = ${formatSet(env.C)}`);
    if (needsUniverse) defs.push(`the universal set U = ${formatSet(U)}`);
    return {
      promptText: `Let ${defs.join(', ')}. Find ${template.text}. ${SET_HINT}`,
      answer,
      answerDisplay: formatSet(answer),
      checkAnswer: setCheckAnswer(formatSet(answer)),
      meta: { generatorId: setOperation.id, difficulty, templateIndex: index, env },
    };
  },
  explain(meta): Explanation {
    const { templateIndex, env } = meta as unknown as SetOperationMeta;
    const template = SET_OPERATION_TEMPLATES[templateIndex];
    const answer = template.steps[template.steps.length - 1].value(env);
    return {
      strategy: [
        'A ∪ B holds everything in A or B (or both). A ∩ B holds what is in both. A − B holds what is in A but not in B.',
        'A ⊕ B holds what is in exactly one of A and B. The complement of A holds everything in the universal set U that is not in A.',
        'For a longer expression, work out the parts in parentheses first.',
      ],
      workedSteps: [...template.steps.map((step) => `${step.text} = ${formatSet(step.value(env))}`), `The answer is ${formatSet(answer)}.`],
      finalAnswerDisplay: formatSet(answer),
    };
  },
};

// --- Cardinality -------------------------------------------------------------------------

interface CardinalityMeta {
  kind: 'union' | 'powerSet' | 'product' | 'union3' | 'symmetricDifference';
  values: number[];
}

function cardinalityAnswer(kind: CardinalityMeta['kind'], values: number[]): number {
  switch (kind) {
    case 'union':
      return values[0] + values[1] - values[2];
    case 'powerSet':
      return 2 ** values[0];
    case 'product':
      return values[0] * values[1];
    case 'symmetricDifference':
      return values[0] + values[1] - 2 * values[2];
    case 'union3':
      // |A|, |B|, |C|, |A∩B|, |A∩C|, |B∩C|, |A∩B∩C|
      return values[0] + values[1] + values[2] - values[3] - values[4] - values[5] + values[6];
  }
}

function cardinalityPrompt(kind: CardinalityMeta['kind'], v: number[]): string {
  switch (kind) {
    case 'union':
      return `|A| = ${v[0]}, |B| = ${v[1]} and |A ∩ B| = ${v[2]}. What is |A ∪ B|?`;
    case 'powerSet':
      return `A set A has ${v[0]} elements. How many elements does its power set P(A) have?`;
    case 'product':
      return `|A| = ${v[0]} and |B| = ${v[1]}. How many ordered pairs are in A × B?`;
    case 'symmetricDifference':
      return `|A| = ${v[0]}, |B| = ${v[1]} and |A ∩ B| = ${v[2]}. What is |A ⊕ B|, the number of elements in exactly one of the two sets?`;
    case 'union3':
      return `|A| = ${v[0]}, |B| = ${v[1]}, |C| = ${v[2]}, |A ∩ B| = ${v[3]}, |A ∩ C| = ${v[4]}, |B ∩ C| = ${v[5]} and |A ∩ B ∩ C| = ${v[6]}. What is |A ∪ B ∪ C|?`;
  }
}

const cardinality: ProblemGeneratorModule = {
  id: 'discrete.sets.cardinality',
  grade: COURSE,
  topic: TOPIC,
  label: 'Counting Elements of Sets',
  description: 'Use inclusion–exclusion, power sets and Cartesian products to count the elements of a set.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    let kind: CardinalityMeta['kind'];
    let values: number[];
    if (difficulty === 'easy') {
      kind = randomChoice(rng, ['union', 'powerSet', 'product'] as const);
      const overlap = randomInt(rng, 1, 5);
      values = kind === 'union' ? [overlap + randomInt(rng, 2, 9), overlap + randomInt(rng, 2, 9), overlap] : kind === 'powerSet' ? [randomInt(rng, 2, 6)] : [randomInt(rng, 2, 9), randomInt(rng, 2, 9)];
    } else if (difficulty === 'medium') {
      kind = randomChoice(rng, ['union', 'symmetricDifference', 'powerSet', 'product'] as const);
      const overlap = randomInt(rng, 2, 12);
      values = kind === 'union' || kind === 'symmetricDifference' ? [overlap + randomInt(rng, 3, 20), overlap + randomInt(rng, 3, 20), overlap] : kind === 'powerSet' ? [randomInt(rng, 6, 10)] : [randomInt(rng, 10, 30), randomInt(rng, 10, 30)];
    } else {
      kind = 'union3';
      const triple = randomInt(rng, 1, 5);
      const ab = triple + randomInt(rng, 1, 6);
      const ac = triple + randomInt(rng, 1, 6);
      const bc = triple + randomInt(rng, 1, 6);
      // Each set must be large enough to contain its overlaps.
      values = [ab + ac - triple + randomInt(rng, 1, 8), ab + bc - triple + randomInt(rng, 1, 8), ac + bc - triple + randomInt(rng, 1, 8), ab, ac, bc, triple];
    }
    const answer = cardinalityAnswer(kind, values);
    return {
      promptText: cardinalityPrompt(kind, values),
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: cardinality.id, difficulty, kind, values },
    };
  },
  explain(meta): Explanation {
    const { kind, values: v } = meta as unknown as CardinalityMeta;
    const answer = cardinalityAnswer(kind, v);
    const work: Record<CardinalityMeta['kind'], { strategy: string[]; steps: string[] }> = {
      union: {
        strategy: ['Inclusion–exclusion: |A ∪ B| = |A| + |B| − |A ∩ B|. Elements in both sets get counted twice, so subtract them once.'],
        steps: [`${v[0]} + ${v[1]} − ${v[2]} = ${answer}.`],
      },
      symmetricDifference: {
        strategy: ['|A ⊕ B| = |A| + |B| − 2|A ∩ B|. The overlap is counted once in each set and does not belong in the answer at all.'],
        steps: [`${v[0]} + ${v[1]} − 2 × ${v[2]} = ${answer}.`],
      },
      powerSet: {
        strategy: ['Each element is either in a subset or not, giving 2 choices per element. A set with n elements has 2ⁿ subsets.'],
        steps: [`2^${v[0]} = ${answer}.`],
      },
      product: {
        strategy: ['An ordered pair picks one element of A and one of B, so |A × B| = |A| × |B|.'],
        steps: [`${v[0]} × ${v[1]} = ${answer}.`],
      },
      union3: {
        strategy: ['Add the three sets, subtract the three pairwise overlaps, then add back the triple overlap: |A ∪ B ∪ C| = |A| + |B| + |C| − |A ∩ B| − |A ∩ C| − |B ∩ C| + |A ∩ B ∩ C|.'],
        steps: [`${v[0]} + ${v[1]} + ${v[2]} = ${v[0] + v[1] + v[2]}.`, `Subtract the pairwise overlaps: ${v[0] + v[1] + v[2]} − ${v[3]} − ${v[4]} − ${v[5]} = ${v[0] + v[1] + v[2] - v[3] - v[4] - v[5]}.`, `Add back the triple overlap: + ${v[6]} = ${answer}.`],
      },
    };
    return { strategy: work[kind].strategy, workedSteps: work[kind].steps, finalAnswerDisplay: String(answer) };
  },
};

// --- Power sets ----------------------------------------------------------------------------

interface ListMeta {
  elements: string[];
}

function powerSetOf(elements: readonly string[]): string[][] {
  let subsets: string[][] = [[]];
  for (const element of elements) subsets = [...subsets, ...subsets.map((s) => [...s, element])];
  return subsets.sort((a, b) => a.length - b.length || a.join(',').localeCompare(b.join(','), 'en', { numeric: true }));
}

const formatPowerSet = (elements: readonly string[]): string => `{${powerSetOf(elements).map((s) => formatSet(s)).join(', ')}}`;

const powerSet: ProblemGeneratorModule = {
  id: 'discrete.sets.powerSet',
  grade: COURSE,
  topic: TOPIC,
  label: 'Power Sets',
  description: 'List every subset of a small set.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const elements = difficulty === 'easy' ? sortElements(shuffle(rng, range(1, 9)).slice(0, 2).map(String)) : difficulty === 'medium' ? sortElements(shuffle(rng, range(1, 9)).slice(0, 3).map(String)) : sortElements(shuffle(rng, ['a', 'b', 'c', 'd', 'e', 'x', 'y', 'z']).slice(0, 3));
    const answer = formatPowerSet(elements);
    return {
      promptText: `List the power set P(A) of A = ${formatSet(elements)}. Write it as a set of sets, using ∅ for the empty set, for example {∅, {1}}.`,
      answer,
      answerDisplay: answer,
      checkAnswer: setCheckAnswer(answer),
      meta: { generatorId: powerSet.id, difficulty, elements },
    };
  },
  explain(meta): Explanation {
    const { elements } = meta as unknown as ListMeta;
    const subsets = powerSetOf(elements);
    return {
      strategy: ['The power set P(A) is the set of all subsets of A, including ∅ and A itself.', `A set with n elements has 2ⁿ subsets, so you should find ${2 ** elements.length}.`],
      workedSteps: [
        `Start with the empty subset: ∅.`,
        ...elements.map((_, size) => `Subsets with ${size + 1} element${size === 0 ? '' : 's'}: ${subsets.filter((s) => s.length === size + 1).map((s) => formatSet(s)).join(', ')}.`),
        `That is ${subsets.length} subsets in all: ${formatPowerSet(elements)}.`,
      ],
      finalAnswerDisplay: formatPowerSet(elements),
    };
  },
};

// --- Cartesian products ---------------------------------------------------------------------

interface ProductMeta {
  sets: string[][];
}

function productOf(sets: readonly (readonly string[])[]): string[] {
  return sets.reduce<string[][]>((tuples, set) => tuples.flatMap((tuple) => set.map((x) => [...tuple, x])), [[]]).map((tuple) => `(${tuple.join(', ')})`);
}

const cartesianProduct: ProblemGeneratorModule = {
  id: 'discrete.sets.cartesianProduct',
  grade: COURSE,
  topic: TOPIC,
  label: 'Cartesian Products',
  description: 'List the ordered pairs (or triples) in a Cartesian product.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const numbers = (n: number) => sortElements(shuffle(rng, range(1, 6)).slice(0, n).map(String));
    const letters = (n: number) => sortElements(shuffle(rng, ['a', 'b', 'c', 'd']).slice(0, n));
    const sets = difficulty === 'easy' ? [numbers(2), letters(2)] : difficulty === 'medium' ? [numbers(3), letters(2)] : [numbers(2), letters(2), ['0', '1']];
    const names = sets.length === 2 ? ['A', 'B'] : ['A', 'B', 'C'];
    const definitions = sets.map((set, i) => `${names[i]} = ${formatSet(set)}`).join(', ');
    const answer = formatSet(productOf(sets));
    return {
      promptText: `Let ${definitions}. List ${names.join(' × ')}. Write each element as a ${sets.length === 2 ? 'pair' : 'triple'} such as (1, a).`,
      answer,
      answerDisplay: answer,
      checkAnswer: setCheckAnswer(answer),
      meta: { generatorId: cartesianProduct.id, difficulty, sets },
    };
  },
  explain(meta): Explanation {
    const { sets } = meta as unknown as ProductMeta;
    const product = productOf(sets);
    return {
      strategy: ['A × B is the set of all ordered pairs (a, b) with a in A and b in B. Order matters: the first entry always comes from the first set.', `Expect |A| × |B| ${sets.length > 2 ? '× |C| ' : ''}= ${sets.map((s) => s.length).join(' × ')} = ${product.length} elements.`],
      workedSteps: [...sets[0].map((first) => `Pair ${first} with everything that follows: ${product.filter((t) => t.startsWith(`(${first},`)).join(', ')}.`), `${product.length} elements in all.`],
      finalAnswerDisplay: formatSet(product),
    };
  },
};

// --- Membership and subsets ---------------------------------------------------------------------

interface MembershipMeta {
  kind: 'element' | 'subset' | 'properSubset';
  setA: string[];
  query: string;
}

const canonicalItem = (item: string): string => canonicalizeElement(item) ?? item.trim();
const elementsOfSet = (text: string): string[] => {
  const canonical = canonicalizeSet(text) ?? '{}';
  return canonical === '{}' ? [] : splitCanonical(canonical.slice(1, -1));
};

function splitCanonical(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    if ('({'.includes(body[i])) depth += 1;
    else if (')}'.includes(body[i])) depth -= 1;
    else if (body[i] === ',' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  return parts;
}

function membershipAnswer({ kind, setA, query }: MembershipMeta): boolean {
  const members = new Set(setA.map(canonicalItem));
  if (kind === 'element') return members.has(canonicalItem(query));
  const queryElements = elementsOfSet(query);
  const subset = queryElements.every((x) => members.has(canonicalItem(x)));
  return kind === 'subset' ? subset : subset && queryElements.length < members.size;
}

const membershipText = ({ kind, query }: MembershipMeta): string => `${kind === 'element' ? `${query} ∈ A` : kind === 'subset' ? `${query} ⊆ A` : `${query} ⊂ A (a proper subset)`}`;

/** Sets that contain other sets, with things worth asking about: any item for ∈, and set literals for ⊆. */
const NESTED_FAMILIES = [
  { set: ['1', '{1}', '{1, 2}'], items: ['1', '2', '{1}', '{2}', '{1, 2}', '∅'], sets: ['{1}', '{2}', '{1, 2}', '∅', '{1, {1}}', '{{1}}', '{{1}, {1, 2}}'] },
  { set: ['1', '2', '{1, 2}'], items: ['1', '3', '{1}', '{1, 2}', '{2, 1}', '∅'], sets: ['{1, 2}', '{1}', '∅', '{{1, 2}}', '{1, 3}', '{1, 2, {1, 2}}'] },
  { set: ['∅', '1', '{1}'], items: ['∅', '1', '{1}', '{∅}', '2'], sets: ['∅', '{∅}', '{1}', '{{1}}', '{∅, 1}', '{1, {1}}', '{2}'] },
  { set: ['a', '{a}', '{a, b}'], items: ['a', 'b', '{a}', '{b}', '{a, b}', '∅'], sets: ['{a}', '{b}', '{a, b}', '∅', '{a, {a}}', '{{a}}', '{{a, b}, a}'] },
  { set: ['1', '{2}', '{1, 2}', '3'], items: ['1', '2', '{2}', '{1, 2}', '3', '∅'], sets: ['{1, 3}', '{2}', '{{2}, 3}', '∅', '{1, 2}', '{{1, 2}}'] },
];

const subsetRelations: ProblemGeneratorModule = {
  id: 'discrete.sets.subsetRelations',
  grade: COURSE,
  topic: TOPIC,
  label: 'Elements and Subsets',
  description: 'Tell ∈ (is an element of) apart from ⊆ (is a subset of).',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    let setA: string[];
    let query: string;
    let kind: MembershipMeta['kind'];
    if (difficulty === 'easy') {
      setA = sortElements(shuffle(rng, range(1, 9)).slice(0, 4).map(String));
      kind = randomChoice(rng, ['element', 'subset'] as const);
      const pool = shuffle(rng, range(1, 9).map(String));
      query = kind === 'element' ? randomChoice(rng, pool) : formatSet(sortElements(shuffle(rng, rng() < 0.5 ? setA : pool).slice(0, 2)));
    } else {
      // A set that contains other sets, so ∈ and ⊆ give different answers.
      const family = randomChoice(rng, NESTED_FAMILIES);
      setA = family.set;
      kind = randomChoice(rng, difficulty === 'hard' ? (['element', 'subset', 'properSubset'] as const) : (['element', 'subset'] as const));
      query = randomChoice(rng, kind === 'element' ? family.items : family.sets);
    }
    const meta: MembershipMeta = { kind, setA, query };
    const answer = membershipAnswer(meta);
    return {
      promptText: `Let A = ${formatSet(setA)}. Is ${membershipText(meta)} true or false?`,
      answer,
      answerDisplay: trueFalseWord(answer),
      checkAnswer: booleanCheckAnswer(answer),
      meta: { generatorId: subsetRelations.id, difficulty, ...meta },
    };
  },
  explain(meta): Explanation {
    const m = meta as unknown as MembershipMeta;
    const answer = membershipAnswer(m);
    const members = m.setA.map(canonicalItem);
    const steps =
      m.kind === 'element'
        ? [`The elements of A are exactly: ${m.setA.join('; ')}. (A set inside A counts as one element.)`, `${m.query} ${answer ? 'is' : 'is not'} one of them.`]
        : [
            `${m.query} ⊆ A means every element of ${m.query} is an element of A.`,
            `The elements of ${m.query} are: ${elementsOfSet(m.query).join('; ') || 'none'}.`,
            ...elementsOfSet(m.query).map((x) => `${x} ${members.includes(canonicalItem(x)) ? 'is' : 'is not'} an element of A.`),
            ...(m.kind === 'properSubset' ? [`A proper subset must also be smaller than A (${m.setA.length} elements), so it cannot equal A.`] : []),
          ];
    return {
      strategy: ['x ∈ A asks whether x itself is one of the elements listed in A. X ⊆ A asks whether every element of X is also an element of A.', 'The empty set ∅ is a subset of every set, but it is an element of A only if it is listed.'],
      workedSteps: [...steps, `So the statement is ${trueFalseWord(answer).toLowerCase()}.`],
      finalAnswerDisplay: trueFalseWord(answer),
    };
  },
};

export const generators: ProblemGeneratorModule[] = [setOperation, cardinality, powerSet, cartesianProduct, subsetRelations];
