// Discrete Mathematics, chapter 12 (continued): adders, functional completeness, naming the Boolean laws
// and don't-care conditions.
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer, keywordCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'booleanAlgebra';

// --- Adders ------------------------------------------------------------------------------------------------------------------------------

/** A full adder: the sum bit is x ⊕ y ⊕ c and the carry out is 1 when at least two inputs are 1. */
export const fullAdder = (x: number, y: number, c: number): { sum: number; carry: number } => ({ sum: x ^ y ^ c, carry: (x & y) | (x & c) | (y & c) });

/** Adds two n-bit numbers with a ripple-carry adder. bits[i] is the result of the adder in position i (0 = least significant). */
export function rippleAdd(a: number, b: number, n: number): { sums: number[]; carries: number[]; carryIn: number[] } {
  const sums: number[] = [];
  const carries: number[] = [];
  const carryIn: number[] = [];
  let c = 0;
  for (let i = 0; i < n; i++) {
    carryIn.push(c);
    const r = fullAdder((a >> i) & 1, (b >> i) & 1, c);
    sums.push(r.sum);
    carries.push(r.carry);
    c = r.carry;
  }
  return { sums, carries, carryIn };
}

const bin = (v: number, n: number): string => v.toString(2).padStart(n, '0');

interface AdderMeta extends Record<string, unknown> {
  kind: 'carry' | 'sumBit' | 'carries';
  a: number;
  b: number;
  n: number;
  x: number;
  y: number;
  c: number;
  i: number;
}

const ADDER_STRATEGY = [
  'A half adder adds two bits: sum = x ⊕ y and carry = x ∧ y. A full adder also takes a carry-in c: sum = x ⊕ y ⊕ c, and carry-out = 1 exactly when at least two of x, y and c are 1 (carry = xy + xc + yc).',
  'A ripple-carry adder for n-bit numbers chains n full adders: the carry-out of the adder for bit i is the carry-in of the adder for bit i + 1, starting with carry-in 0 at the least significant bit.',
];

const adders = makeGenerator<AdderMeta>({
  topic: TOPIC,
  id: 'adders',
  label: 'Half Adders, Full Adders and Ripple-Carry Addition',
  description: 'Compute the outputs of a full adder, a single bit of a ripple-carry sum, or count how many carries occur.',
  makeMeta(level, rng) {
    const blank = { a: 0, b: 0, n: 0, x: 0, y: 0, c: 0, i: 0 };
    if (level === 'easy') return { ...blank, kind: 'carry', x: randomInt(rng, 0, 1), y: randomInt(rng, 0, 1), c: randomInt(rng, 0, 1) };
    const n = level === 'medium' ? 4 : randomInt(rng, 6, 8);
    const a = randomInt(rng, 1, (1 << n) - 1);
    const b = randomInt(rng, 1, (1 << n) - 1);
    if (level === 'medium') return { ...blank, kind: 'sumBit', a, b, n, i: randomInt(rng, 1, n - 1) };
    return { ...blank, kind: 'carries', a, b, n };
  },
  build({ kind, a, b, n, x, y, c, i }) {
    const strategy = ADDER_STRATEGY;
    if (kind === 'carry') {
      const r = fullAdder(x, y, c);
      return {
        prompt: `A full adder has inputs x = ${x}, y = ${y} and carry-in c = ${c}. What is its carry-out?`,
        answerDisplay: String(r.carry),
        check: integerCheckAnswer(r.carry),
        strategy,
        steps: [`The carry-out is 1 when at least two of the three inputs are 1. Here the inputs ${x}, ${y}, ${c} contain ${x + y + c} one${x + y + c === 1 ? '' : 's'}.`, `So the carry-out is ${r.carry} (and the sum bit is ${r.sum}).`],
      };
    }
    const result = rippleAdd(a, b, n);
    if (kind === 'sumBit') {
      return {
        prompt: `A ${n}-bit ripple-carry adder adds ${bin(a, n)} and ${bin(b, n)}. What is the sum bit produced in position ${i}? (Position 0 is the least significant bit.)`,
        answerDisplay: String(result.sums[i]),
        check: integerCheckAnswer(result.sums[i]),
        strategy,
        steps: [`Work from the right. The carry into position ${i} is ${result.carryIn[i]} (carries into positions 0 to ${i}: ${result.carryIn.slice(0, i + 1).join(', ')}).`, `Position ${i} has x = ${(a >> i) & 1}, y = ${(b >> i) & 1} and carry-in ${result.carryIn[i]}, so the sum bit is ${(a >> i) & 1} ⊕ ${(b >> i) & 1} ⊕ ${result.carryIn[i]} = ${result.sums[i]}.`],
      };
    }
    const total = result.carries.filter((x1) => x1 === 1).length;
    return {
      prompt: `A ${n}-bit ripple-carry adder adds ${bin(a, n)} and ${bin(b, n)}. How many of its ${n} full adders produce a carry-out of 1?`,
      answerDisplay: String(total),
      check: integerCheckAnswer(total),
      strategy,
      steps: [`Carry-outs from the least significant position to the most significant: ${result.carries.join(', ')}.`, `${total} of the ${n} full adders produce a carry of 1. (The sum is ${bin(a + b, n + 1)}.)`],
    };
  },
});

// --- Functional completeness -------------------------------------------------------------------------------------------------------------------

// Functions of two variables x, y are 4-bit numbers: bit r (r = 0..3) is the value at (x, y) = (r >> 1, r & 1).
const X = 0b1100;
const Y = 0b1010;
const FULL = 0b1111;

export interface OperatorSet {
  tier: 'easy' | 'medium' | 'hard';
  text: string;
  binary: Array<(a: number, b: number) => number>;
  unary: Array<(a: number) => number>;
  constants: number[];
}

const AND = (a: number, b: number): number => a & b;
const OR = (a: number, b: number): number => a | b;
const XOR = (a: number, b: number): number => a ^ b;
const NAND = (a: number, b: number): number => ~(a & b) & FULL;
const NOR = (a: number, b: number): number => ~(a | b) & FULL;
const IMPLIES = (a: number, b: number): number => (~a | b) & FULL;
const IFF = (a: number, b: number): number => ~(a ^ b) & FULL;
const NOT = (a: number): number => ~a & FULL;

export const OPERATOR_SETS: OperatorSet[] = [
  { tier: 'easy', text: '{∧, ¬}', binary: [AND], unary: [NOT], constants: [] },
  { tier: 'easy', text: '{∨, ¬}', binary: [OR], unary: [NOT], constants: [] },
  { tier: 'easy', text: '{∧, ∨}', binary: [AND, OR], unary: [], constants: [] },
  { tier: 'easy', text: '{¬}', binary: [], unary: [NOT], constants: [] },
  { tier: 'easy', text: '{NAND}', binary: [NAND], unary: [], constants: [] },
  { tier: 'easy', text: '{NOR}', binary: [NOR], unary: [], constants: [] },
  { tier: 'medium', text: '{→, ¬}', binary: [IMPLIES], unary: [NOT], constants: [] },
  { tier: 'medium', text: '{→}', binary: [IMPLIES], unary: [], constants: [] },
  { tier: 'medium', text: '{∧, ∨, ⊕}', binary: [AND, OR, XOR], unary: [], constants: [] },
  { tier: 'medium', text: '{⊕, ∧}', binary: [XOR, AND], unary: [], constants: [] },
  { tier: 'medium', text: '{⊕, ∧} together with the constant 1', binary: [XOR, AND], unary: [], constants: [FULL] },
  { tier: 'hard', text: '{→} together with the constant 0 (false)', binary: [IMPLIES], unary: [], constants: [0] },
  { tier: 'hard', text: '{↔, ¬}', binary: [IFF], unary: [NOT], constants: [] },
  { tier: 'hard', text: '{↔, ⊕}', binary: [IFF, XOR], unary: [], constants: [FULL] },
  { tier: 'hard', text: '{∨, ⊕} together with the constant 1', binary: [OR, XOR], unary: [], constants: [FULL] },
  { tier: 'hard', text: '{∧, →}', binary: [AND, IMPLIES], unary: [], constants: [] },
];

/** All two-variable functions that can be built from x and y with the given operators (and constants). */
export function closure(set: OperatorSet): Set<number> {
  const have = new Set<number>([X, Y, ...set.constants]);
  for (let changed = true; changed; ) {
    changed = false;
    const now = [...have];
    const add = (v: number): void => {
      if (!have.has(v)) { have.add(v); changed = true; }
    };
    for (const f of set.unary) for (const a of now) add(f(a));
    for (const f of set.binary) for (const a of now) for (const b of now) add(f(a, b));
  }
  return have;
}

export const isComplete = (set: OperatorSet): boolean => closure(set).size === 16;

interface CompleteMeta extends Record<string, unknown> {
  idx: number;
}

const functionalCompleteness = makeGenerator<CompleteMeta>({
  topic: TOPIC,
  id: 'functionalCompleteness',
  label: 'Functionally Complete Sets of Operators',
  description: 'Decide whether every Boolean function can be built from a given set of operators.',
  makeMeta(level, rng) {
    const pool = OPERATOR_SETS.map((s, i) => ({ s, i })).filter(({ s }) => s.tier === level);
    return { idx: randomChoice(rng, pool).i };
  },
  build({ idx }) {
    const set = OPERATOR_SETS[idx];
    const reachable = closure(set);
    const complete = reachable.size === 16;
    return {
      prompt: `Is the set of operators ${set.text} functionally complete (can every Boolean function be written using only these operators)?`,
      answerDisplay: complete ? 'Yes' : 'No',
      check: booleanCheckAnswer(complete),
      strategy: ['A set of operators is functionally complete if every Boolean function can be built from it. Since every function is a sum of products, {∧, ∨, ¬} is complete, so a set is complete exactly when it can produce ¬ and one of ∧ or ∨ (or something that builds them).', 'The sets {NAND} and {NOR} are each complete on their own. A set fails if every function it builds shares a property that some function lacks, for example “outputs 0 when all inputs are 0”, which rules out ¬ x.'],
      steps: complete ? [`Starting from x and y, combining them with ${set.text} produces all 16 Boolean functions of two variables, including ¬x and x ∧ y.`, 'So every Boolean function can be built. Yes.'] : [`Starting from x and y, combining them with ${set.text} produces only ${reachable.size} of the 16 Boolean functions of two variables.`, !reachable.has(NOT(X)) ? 'For example ¬x can never be built, so the set is not functionally complete. No.' : 'Some function of two variables is missing, so the set is not functionally complete. No.'],
    };
  },
});

// --- Naming Boolean laws -----------------------------------------------------------------------------------------------------------------

export interface BooleanLaw {
  tier: 'easy' | 'medium' | 'hard';
  law: string;
  text: string;
  /** Evaluates both sides for 0/1 values of x, y, z. */
  sides: (x: number, y: number, z: number) => [number, number];
}

const n = (v: number): number => 1 - v;

export const BOOLEAN_LAWS: BooleanLaw[] = [
  { tier: 'easy', law: 'identity', text: 'x · 1 = x', sides: (x) => [x & 1, x] },
  { tier: 'easy', law: 'identity', text: 'x + 0 = x', sides: (x) => [x | 0, x] },
  { tier: 'easy', law: 'domination', text: 'x + 1 = 1', sides: (x) => [x | 1, 1] },
  { tier: 'easy', law: 'domination', text: 'x · 0 = 0', sides: (x) => [x & 0, 0] },
  { tier: 'easy', law: 'idempotent', text: 'x + x = x', sides: (x) => [x | x, x] },
  { tier: 'easy', law: 'idempotent', text: 'x · x = x', sides: (x) => [x & x, x] },
  { tier: 'easy', law: 'complement', text: "x + x' = 1", sides: (x) => [x | n(x), 1] },
  { tier: 'easy', law: 'complement', text: "x · x' = 0", sides: (x) => [x & n(x), 0] },
  { tier: 'medium', law: 'commutative', text: 'x + y = y + x', sides: (x, y) => [x | y, y | x] },
  { tier: 'medium', law: 'commutative', text: 'x · y = y · x', sides: (x, y) => [x & y, y & x] },
  { tier: 'medium', law: 'double complement', text: "(x')' = x", sides: (x) => [n(n(x)), x] },
  { tier: 'medium', law: 'associative', text: '(x + y) + z = x + (y + z)', sides: (x, y, z) => [(x | y) | z, x | (y | z)] },
  { tier: 'medium', law: 'associative', text: '(x · y) · z = x · (y · z)', sides: (x, y, z) => [(x & y) & z, x & (y & z)] },
  { tier: 'medium', law: 'absorption', text: 'x + xy = x', sides: (x, y) => [x | (x & y), x] },
  { tier: 'medium', law: 'absorption', text: 'x(x + y) = x', sides: (x, y) => [x & (x | y), x] },
  { tier: 'hard', law: 'distributive', text: 'x(y + z) = xy + xz', sides: (x, y, z) => [x & (y | z), (x & y) | (x & z)] },
  { tier: 'hard', law: 'distributive', text: 'x + yz = (x + y)(x + z)', sides: (x, y, z) => [x | (y & z), (x | y) & (x | z)] },
  { tier: 'hard', law: 'De Morgan', text: "(xy)' = x' + y'", sides: (x, y) => [n(x & y), n(x) | n(y)] },
  { tier: 'hard', law: 'De Morgan', text: "(x + y)' = x'y'", sides: (x, y) => [n(x | y), n(x) & n(y)] },
  { tier: 'hard', law: 'absorption', text: "x + x'y = x + y", sides: (x, y) => [x | (n(x) & y), x | y] },
  { tier: 'hard', law: 'complement', text: "(x + y) + (x + y)' = 1", sides: (x, y) => [(x | y) | n(x | y), 1] },
  { tier: 'hard', law: 'idempotent', text: '(x + y)(x + y) = x + y', sides: (x, y) => [(x | y) & (x | y), x | y] },
];

const LAW_WORDS: Record<string, string[]> = {
  identity: ['identity', 'identity law', 'identity laws'],
  domination: ['domination', 'domination law', 'domination laws'],
  idempotent: ['idempotent', 'idempotent law', 'idempotent laws'],
  complement: ['complement', 'complement law', 'complement laws', 'complementation', 'complementation law'],
  commutative: ['commutative', 'commutative law', 'commutative laws'],
  associative: ['associative', 'associative law', 'associative laws'],
  absorption: ['absorption', 'absorption law', 'absorption laws'],
  distributive: ['distributive', 'distributive law', 'distributive laws'],
  'double complement': ['double complement', 'double complement law', 'complementation', 'involution', 'double negation'],
  'De Morgan': ['de morgan', 'de morgans', 'de morgan law', 'de morgans law', 'de morgans laws', 'de morgan laws', 'demorgan'],
};

interface LawMeta extends Record<string, unknown> {
  idx: number;
}

const booleanLawName = makeGenerator<LawMeta>({
  topic: TOPIC,
  id: 'booleanLawName',
  label: 'Name the Boolean Algebra Law',
  description: 'Recognise which Boolean identity (identity, domination, idempotent, complement, commutative, associative, absorption, distributive, De Morgan) a statement illustrates.',
  makeMeta(level, rng) {
    const pool = BOOLEAN_LAWS.map((l, i) => ({ l, i })).filter(({ l }) => l.tier === level);
    return { idx: randomChoice(rng, pool).i };
  },
  build({ idx }) {
    const item = BOOLEAN_LAWS[idx];
    return {
      prompt: `Which law of Boolean algebra is the identity ${item.text}? (In Boolean notation + is OR, · or juxtaposition is AND, and ' is complement. Choose from: identity, domination, idempotent, complement, double complement, commutative, associative, absorption, distributive, De Morgan.)`,
      answerDisplay: item.law,
      check: keywordCheckAnswer(LAW_WORDS[item.law]),
      strategy: ['The laws mirror those for sets and for logic: identity (x·1 = x, x + 0 = x), domination (x + 1 = 1, x·0 = 0), idempotent (x + x = x, xx = x), complement (x + x′ = 1, xx′ = 0), double complement ((x′)′ = x), commutative, associative, absorption (x + xy = x, x(x + y) = x), distributive (in both directions) and De Morgan ((xy)′ = x′ + y′, (x + y)′ = x′y′).', 'Look at the shape of the equation to name the law.'],
      steps: [`Compare the two sides of ${item.text}.`, `This is the ${item.law} law.`],
    };
  },
});

// --- Don't-care conditions ----------------------------------------------------------------------------------------------------------------

interface DontCareMeta extends Record<string, unknown> {
  kind: 'completions' | 'ones';
  vars: number;
  ones: number;
  dontCares: number;
  target: number;
}

export const rowsText = (k: number): string => `${k} ${k === 1 ? 'row' : 'rows'}`;

export const choose = (nn: number, k: number): number => (k < 0 || k > nn ? 0 : Array.from({ length: k }, (_, i) => i).reduce((r, i) => (r * (nn - i)) / (i + 1), 1));

const dontCares = makeGenerator<DontCareMeta>({
  topic: TOPIC,
  id: 'dontCares',
  label: 'Don’t-Care Conditions',
  description: 'Count the different functions a circuit specification with don’t-care inputs allows.',
  makeMeta(level, rng) {
    const vars = level === 'easy' ? 3 : 4;
    const rows = 1 << vars;
    const dontCares = level === 'easy' ? randomInt(rng, 1, 3) : randomInt(rng, 2, 5);
    const ones = randomInt(rng, 1, rows - dontCares - 1);
    if (level === 'hard') return { kind: 'ones', vars, ones, dontCares, target: ones + randomInt(rng, 1, dontCares) };
    return { kind: 'completions', vars, ones, dontCares, target: 0 };
  },
  build({ kind, vars, ones, dontCares: d, target }) {
    const rows = 1 << vars;
    const zeros = rows - ones - d;
    const strategy = ['A don’t-care condition is an input combination whose output does not matter, because it never occurs or its result is ignored. Each don’t-care row can be given output 0 or 1 independently, so a specification with d don’t-care rows allows 2^d different functions.', 'To count the completions with a given total number of ones, choose which of the don’t-care rows become 1: that is C(d, j) ways to choose j of them.'];
    if (kind === 'completions') {
      return {
        prompt: `A circuit with ${vars} inputs has ${rows} input rows. The output must be 1 on ${rowsText(ones)} and 0 on ${rowsText(zeros)}, and the other ${rowsText(d)} ${d === 1 ? 'is a don’t-care' : 'are don’t-cares'}. How many different Boolean functions meet the specification?`,
        answerDisplay: String(2 ** d),
        check: integerCheckAnswer(2 ** d),
        strategy,
        steps: [`The ${rowsText(d)} that ${d === 1 ? 'is a don’t-care' : 'are don’t-cares'} can each be set to 0 or 1 independently.`, `That gives 2^${d} = ${2 ** d} functions.`],
      };
    }
    const j = target - ones;
    return {
      prompt: `A circuit with ${vars} inputs must output 1 on ${rowsText(ones)} and 0 on ${rowsText(zeros)}; the other ${rowsText(d)} ${d === 1 ? 'is a don’t-care' : 'are don’t-cares'}. How many of the functions that meet the specification have exactly ${rowsText(target)} with output 1?`,
      answerDisplay: String(choose(d, j)),
      check: integerCheckAnswer(choose(d, j)),
      strategy,
      steps: [`${rowsText(ones)} ${ones === 1 ? 'is' : 'are'} already 1, so exactly ${j} of the ${d} don’t-care rows must be set to 1.`, `The number of ways to choose them is C(${d}, ${j}) = ${choose(d, j)}.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [adders, functionalCompleteness, booleanLawName, dontCares];
