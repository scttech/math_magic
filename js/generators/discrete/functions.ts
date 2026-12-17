// Discrete Mathematics, chapter 2: functions (one-to-one, onto, composition, floor and ceiling).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { formatSet, integerCheckAnswer, keywordCheckAnswer, sortElements } from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES } from './common.ts';

const TOPIC = 'functions';

// --- One-to-one and onto -------------------------------------------------------------------

type FunctionKind = 'one-to-one' | 'onto' | 'both' | 'neither';

interface FunctionMeta {
  domain: string[];
  codomain: string[];
  /** mapping[i] is the codomain element that domain[i] maps to. */
  mapping: string[];
}

function classifyFunction({ domain, codomain, mapping }: FunctionMeta): FunctionKind {
  const oneToOne = new Set(mapping).size === domain.length;
  const onto = codomain.every((y) => mapping.includes(y));
  if (oneToOne && onto) return 'both';
  if (oneToOne) return 'one-to-one';
  return onto ? 'onto' : 'neither';
}

const KIND_ANSWERS: Record<FunctionKind, { display: string; accepted: string[] }> = {
  'one-to-one': { display: 'One-to-one only', accepted: ['one-to-one only', 'one to one', 'one-to-one', 'injective', 'injection', 'injective only'] },
  onto: { display: 'Onto only', accepted: ['onto only', 'onto', 'surjective', 'surjection', 'surjective only'] },
  both: { display: 'Both', accepted: ['both', 'bijective', 'bijection', 'one-to-one and onto', 'one to one and onto', 'a bijection'] },
  neither: { display: 'Neither', accepted: ['neither', 'none', 'neither one-to-one nor onto'] },
};

function randomMapping(rng: Rng, domainSize: number, codomain: readonly string[], want: FunctionKind): string[] {
  let mapping: string[] = [];
  for (let attempt = 0; attempt < 300; attempt++) {
    mapping = Array.from({ length: domainSize }, () => randomChoice(rng, codomain));
    if (classifyFunction({ domain: Array.from({ length: domainSize }, (_, i) => String(i)), codomain: [...codomain], mapping }) === want) return mapping;
  }
  return mapping;
}

const functionProperty: ProblemGeneratorModule = {
  id: 'discrete.functions.functionProperty',
  grade: COURSE,
  topic: TOPIC,
  label: 'One-to-One and Onto Functions',
  description: 'Decide whether a function between two small sets is one-to-one, onto, both, or neither.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const sizes = { easy: [3, 3], medium: [4, 3], hard: [3, 4] }[difficulty as 'easy' | 'medium' | 'hard'];
    const domain = Array.from({ length: sizes[0] }, (_, i) => String(i + 1));
    const codomain = ['a', 'b', 'c', 'd'].slice(0, sizes[1]);
    // A larger domain cannot be one-to-one, and a larger codomain cannot be onto.
    const possible: FunctionKind[] = sizes[0] > sizes[1] ? ['onto', 'neither'] : sizes[0] < sizes[1] ? ['one-to-one', 'neither'] : ['both', 'neither'];
    const wanted = randomChoice(rng, possible);
    const mapping = randomMapping(rng, domain.length, codomain, wanted);
    const kind = classifyFunction({ domain, codomain, mapping });
    const table = domain.map((x, i) => `f(${x}) = ${mapping[i]}`).join(', ');
    return {
      promptText: `The function f goes from A = ${formatSet(domain)} to B = ${formatSet(codomain)}, with ${table}. Is f one-to-one only, onto only, both, or neither?`,
      answer: kind,
      answerDisplay: KIND_ANSWERS[kind].display,
      checkAnswer: keywordCheckAnswer(KIND_ANSWERS[kind].accepted),
      meta: { generatorId: functionProperty.id, difficulty, domain, codomain, mapping },
    };
  },
  explain(meta): Explanation {
    const m = meta as unknown as FunctionMeta;
    const kind = classifyFunction(m);
    const repeated = m.codomain.filter((y) => m.mapping.filter((z) => z === y).length > 1);
    const missed = m.codomain.filter((y) => !m.mapping.includes(y));
    return {
      strategy: [
        'One-to-one (injective): no two different inputs share an output.',
        'Onto (surjective): every element of the codomain B is the output for at least one input.',
        'A function that is both is a bijection.',
      ],
      workedSteps: [
        `The outputs are ${m.mapping.join(', ')}.`,
        repeated.length === 0 ? 'No output is used twice, so f is one-to-one.' : `${repeated.join(' and ')} ${repeated.length === 1 ? 'is' : 'are'} used more than once, so f is not one-to-one.`,
        missed.length === 0 ? 'Every element of B is an output, so f is onto.' : `${missed.join(' and ')} ${missed.length === 1 ? 'is' : 'are'} never an output, so f is not onto.`,
        `So f is ${KIND_ANSWERS[kind].display.toLowerCase()}.`,
      ],
      finalAnswerDisplay: KIND_ANSWERS[kind].display,
    };
  },
};

// --- Evaluating functions ----------------------------------------------------------------------

interface ValueTemplate {
  difficulty: 'easy' | 'medium' | 'hard';
  /** Describes the functions and the question, with the value of x filled in. */
  describe: (x: number) => string;
  steps: (x: number) => string[];
  value: (x: number) => number;
}

const floorDiv = (a: number, b: number): number => Math.floor(a / b);
const ceilDiv = (a: number, b: number): number => Math.ceil(a / b);

const VALUE_TEMPLATES: ValueTemplate[] = [
  {
    difficulty: 'easy',
    describe: (x) => `f(x) = 3x − 2. Find f(${x}).`,
    steps: (x) => [`f(${x}) = 3(${x}) − 2 = ${3 * x - 2}.`],
    value: (x) => 3 * x - 2,
  },
  {
    difficulty: 'easy',
    describe: (x) => `f(x) = x² + 1. Find f(${x}).`,
    steps: (x) => [`f(${x}) = ${x}² + 1 = ${x * x} + 1 = ${x * x + 1}.`],
    value: (x) => x * x + 1,
  },
  {
    difficulty: 'easy',
    describe: (x) => `Find ⌊${x}/3⌋, the largest integer that is at most ${x}/3.`,
    steps: (x) => [`${x}/3 = ${x / 3}.`, `The floor rounds down: ⌊${x}/3⌋ = ${floorDiv(x, 3)}.`],
    value: (x) => floorDiv(x, 3),
  },
  {
    difficulty: 'medium',
    describe: (x) => `f(x) = 2x + 1 and g(x) = x² − 3. Find (f ∘ g)(${x}).`,
    steps: (x) => [`(f ∘ g)(${x}) = f(g(${x})): apply g first.`, `g(${x}) = ${x}² − 3 = ${x * x - 3}.`, `f(${x * x - 3}) = 2(${x * x - 3}) + 1 = ${2 * (x * x - 3) + 1}.`],
    value: (x) => 2 * (x * x - 3) + 1,
  },
  {
    difficulty: 'medium',
    describe: (x) => `f(x) = 2x + 1 and g(x) = x² − 3. Find (g ∘ f)(${x}).`,
    steps: (x) => [`(g ∘ f)(${x}) = g(f(${x})): apply f first.`, `f(${x}) = 2(${x}) + 1 = ${2 * x + 1}.`, `g(${2 * x + 1}) = ${2 * x + 1}² − 3 = ${(2 * x + 1) ** 2 - 3}.`],
    value: (x) => (2 * x + 1) ** 2 - 3,
  },
  {
    difficulty: 'medium',
    describe: (x) => `Find ⌈${x}/4⌉ + ⌊${x}/4⌋.`,
    steps: (x) => [`${x}/4 = ${x / 4}.`, `⌈${x}/4⌉ = ${ceilDiv(x, 4)} (round up) and ⌊${x}/4⌋ = ${floorDiv(x, 4)} (round down).`, `Their sum is ${ceilDiv(x, 4) + floorDiv(x, 4)}.`],
    value: (x) => ceilDiv(x, 4) + floorDiv(x, 4),
  },
  {
    difficulty: 'hard',
    describe: (x) => `f(x) = ⌈x/2⌉ and g(x) = 3x − ${x % 5}. Find (f ∘ g)(${x}).`,
    steps: (x) => [`g(${x}) = 3(${x}) − ${x % 5} = ${3 * x - (x % 5)}.`, `f(${3 * x - (x % 5)}) = ⌈${3 * x - (x % 5)}/2⌉ = ${ceilDiv(3 * x - (x % 5), 2)}.`],
    value: (x) => ceilDiv(3 * x - (x % 5), 2),
  },
  {
    difficulty: 'hard',
    describe: (x) => `f(x) = ⌊x/3⌋ and g(x) = ⌈x/2⌉. Find (g ∘ f)(${x}) + (f ∘ g)(${x}).`,
    steps: (x) => [
      `f(${x}) = ⌊${x}/3⌋ = ${floorDiv(x, 3)}, so (g ∘ f)(${x}) = g(${floorDiv(x, 3)}) = ⌈${floorDiv(x, 3)}/2⌉ = ${ceilDiv(floorDiv(x, 3), 2)}.`,
      `g(${x}) = ⌈${x}/2⌉ = ${ceilDiv(x, 2)}, so (f ∘ g)(${x}) = f(${ceilDiv(x, 2)}) = ⌊${ceilDiv(x, 2)}/3⌋ = ${floorDiv(ceilDiv(x, 2), 3)}.`,
      `The sum is ${ceilDiv(floorDiv(x, 3), 2)} + ${floorDiv(ceilDiv(x, 2), 3)} = ${ceilDiv(floorDiv(x, 3), 2) + floorDiv(ceilDiv(x, 2), 3)}.`,
    ],
    value: (x) => ceilDiv(floorDiv(x, 3), 2) + floorDiv(ceilDiv(x, 2), 3),
  },
];

interface ValueMeta {
  templateIndex: number;
  x: number;
}

const functionValue: ProblemGeneratorModule = {
  id: 'discrete.functions.functionValue',
  grade: COURSE,
  topic: TOPIC,
  label: 'Composition, Floor and Ceiling',
  description: 'Evaluate functions, compositions of functions, and floor and ceiling expressions.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const candidates = VALUE_TEMPLATES.map((template, index) => ({ template, index })).filter((e) => e.template.difficulty === difficulty);
    const { template, index } = randomChoice(rng, candidates);
    const x = difficulty === 'easy' ? randomInt(rng, 2, 12) : randomInt(rng, 3, 17);
    const answer = template.value(x);
    return {
      promptText: template.describe(x),
      answer,
      answerDisplay: String(answer),
      checkAnswer: integerCheckAnswer(answer),
      meta: { generatorId: functionValue.id, difficulty, templateIndex: index, x },
    };
  },
  explain(meta): Explanation {
    const { templateIndex, x } = meta as unknown as ValueMeta;
    const template = VALUE_TEMPLATES[templateIndex];
    return {
      strategy: [
        '(f ∘ g)(x) means f(g(x)): work from the inside out, applying g first and then f.',
        '⌊y⌋ (floor) rounds down to the nearest integer and ⌈y⌉ (ceiling) rounds up. For whole numbers both leave y unchanged.',
      ],
      workedSteps: template.steps(x),
      finalAnswerDisplay: String(template.value(x)),
    };
  },
};

export const generators: ProblemGeneratorModule[] = [functionProperty, functionValue];

// Exposed for tests.
export const _internal = { classifyFunction, sortElements, shuffle };
