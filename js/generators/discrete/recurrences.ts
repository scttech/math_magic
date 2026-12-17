// Discrete Mathematics, chapter 8: advanced counting (recurrence relations and how to solve them,
// divide-and-conquer recurrences, generating functions, derangements and onto functions).
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { combinations, factorial, integerGenerator } from './counting.ts';

const TOPIC = 'recurrences';

// --- Writing recurrences --------------------------------------------------------------------------------

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number): string => String(n).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)]);
const term = (c: number, v: string): string => (c === 1 ? v : c === -1 ? `−${v}` : c < 0 ? `−${-c}${v}` : `${c}${v}`);

/** "aₙ = 5aₙ₋₁ − 6aₙ₋₂", skipping zero coefficients. */
function recurrenceText(c1: number, c2: number, constant = 0): string {
  const pieces: string[] = [];
  const add = (c: number, text: string): void => {
    if (c === 0) return;
    pieces.push(pieces.length === 0 ? term(c, text) : `${c < 0 ? '−' : '+'} ${term(Math.abs(c), text)}`);
  };
  add(c1, 'aₙ₋₁');
  add(c2, 'aₙ₋₂');
  if (constant !== 0) pieces.push(pieces.length === 0 ? String(constant).replace('-', '−') : `${constant < 0 ? '−' : '+'} ${Math.abs(constant)}`);
  return `aₙ = ${pieces.join(' ')}`;
}

const signed = (n: number): string => (n < 0 ? `−${-n}` : String(n));
const paren = (n: number): string => (n < 0 ? `(−${-n})` : String(n));

// --- Setting up a recurrence from a problem -----------------------------------------------------------------------

interface Model {
  /** The question, for n. */
  prompt: (n: number) => string;
  /** The recurrence in words and symbols. */
  rule: string;
  /** The index of the first listed initial value. */
  start: number;
  initial: number[];
  next: (previous: number[], n: number) => number;
  /** The reason for the recurrence, shown as the first worked step. */
  reason: string;
  range: [number, number];
  level: 'easy' | 'medium' | 'hard';
}

const MODELS: Model[] = [
  {
    prompt: (n) => `A staircase has ${n} steps. You climb 1 or 2 steps at a time. In how many different ways can you climb to the top?`,
    rule: 'aₙ = aₙ₋₁ + aₙ₋₂, with a₁ = 1 and a₂ = 2',
    start: 1,
    initial: [1, 2],
    next: (p) => p[p.length - 1] + p[p.length - 2],
    reason: 'The last move is either one step (leaving n − 1 steps) or two steps (leaving n − 2 steps).',
    range: [6, 12],
    level: 'easy',
  },
  {
    prompt: (n) => `How many bit strings of length ${n} have no two consecutive 0s?`,
    rule: 'aₙ = aₙ₋₁ + aₙ₋₂, with a₁ = 2 and a₂ = 3',
    start: 1,
    initial: [2, 3],
    next: (p) => p[p.length - 1] + p[p.length - 2],
    reason: 'A good string ends in 1 (the rest is any good string of length n − 1) or ends in 10 (the rest is any good string of length n − 2).',
    range: [6, 12],
    level: 'easy',
  },
  {
    prompt: (n) => `In how many ways can a 2 × ${n} board be completely covered with 2 × 1 dominoes (each placed either way)?`,
    rule: 'aₙ = aₙ₋₁ + aₙ₋₂, with a₁ = 1 and a₂ = 2',
    start: 1,
    initial: [1, 2],
    next: (p) => p[p.length - 1] + p[p.length - 2],
    reason: 'The last column is covered by one vertical domino (leaving a 2 × (n − 1) board) or by two horizontal dominoes (leaving 2 × (n − 2)).',
    range: [6, 12],
    level: 'easy',
  },
  {
    prompt: (n) => `A staircase has ${n} steps. You climb 1, 2 or 3 steps at a time. In how many different ways can you climb to the top?`,
    rule: 'aₙ = aₙ₋₁ + aₙ₋₂ + aₙ₋₃, with a₀ = 1, a₁ = 1 and a₂ = 2',
    start: 0,
    initial: [1, 1, 2],
    next: (p) => p[p.length - 1] + p[p.length - 2] + p[p.length - 3],
    reason: 'The last move is 1, 2 or 3 steps, leaving n − 1, n − 2 or n − 3 steps.',
    range: [5, 10],
    level: 'medium',
  },
  {
    prompt: (n) => `In the Tower of Hanoi puzzle with ${n} disks, what is the fewest number of moves needed to transfer the whole tower to another peg?`,
    rule: 'Hₙ = 2Hₙ₋₁ + 1, with H₁ = 1',
    start: 1,
    initial: [1],
    next: (p) => 2 * p[p.length - 1] + 1,
    reason: 'Move the top n − 1 disks away (Hₙ₋₁ moves), move the largest disk (1 move), then move the n − 1 disks back on top (Hₙ₋₁ moves).',
    range: [5, 12],
    level: 'medium',
  },
  {
    prompt: (n) => `Into how many regions do ${n} lines divide the plane, if no two lines are parallel and no three meet at a point?`,
    rule: 'Rₙ = Rₙ₋₁ + n, with R₀ = 1',
    start: 0,
    initial: [1],
    next: (p, n) => p[p.length - 1] + n,
    reason: 'The nth line crosses the n − 1 earlier lines in n − 1 points, which cuts it into n pieces, and each piece splits one old region in two.',
    range: [6, 15],
    level: 'medium',
  },
  {
    prompt: (n) => `How many ternary strings (using the digits 0, 1 and 2) of length ${n} have no two consecutive 0s?`,
    rule: 'aₙ = 2aₙ₋₁ + 2aₙ₋₂, with a₁ = 3 and a₂ = 8',
    start: 1,
    initial: [3, 8],
    next: (p) => 2 * p[p.length - 1] + 2 * p[p.length - 2],
    reason: 'A good string ends in 1 or 2 (2 choices, then any good string of length n − 1), or ends in 0 preceded by 1 or 2 (2 choices, then any good string of length n − 2).',
    range: [5, 9],
    level: 'hard',
  },
  {
    prompt: (n) => `How many bit strings of length ${n} have no three consecutive 0s?`,
    rule: 'aₙ = aₙ₋₁ + aₙ₋₂ + aₙ₋₃, with a₁ = 2, a₂ = 4 and a₃ = 7',
    start: 1,
    initial: [2, 4, 7],
    next: (p) => p[p.length - 1] + p[p.length - 2] + p[p.length - 3],
    reason: 'A good string ends in 1, 10 or 100, which leaves a good string of length n − 1, n − 2 or n − 3.',
    range: [6, 12],
    level: 'hard',
  },
];

/** The sequence for a model, as a list starting at index `start`, up to and including n. */
export function modelTerms(model: Model, n: number): number[] {
  const terms = [...model.initial];
  for (let i = model.start + terms.length; i <= n; i++) terms.push(model.next(terms, i));
  return terms.slice(0, n - model.start + 1);
}

interface ModelMeta extends Record<string, unknown> {
  model: number;
  n: number;
}

const setupRecurrence = integerGenerator<ModelMeta>({
  topic: TOPIC,
  id: 'setupRecurrence',
  label: 'Setting Up a Recurrence',
  description: 'Model a counting problem (climbing stairs, bit strings, tilings, Tower of Hanoi) with a recurrence and compute the answer.',
  makeMeta(level, rng) {
    const candidates = MODELS.map((m, index) => ({ m, index })).filter((e) => e.m.level === level);
    const { m, index } = randomChoice(rng, candidates);
    return { model: index, n: randomInt(rng, m.range[0], m.range[1]) };
  },
  build({ model, n }) {
    const m = MODELS[model];
    const terms = modelTerms(m, n);
    const answer = terms[terms.length - 1];
    return {
      prompt: m.prompt(n),
      answer,
      strategy: [
        'To set up a recurrence, look at the last choice made (the last move, the last bit, the last column) and ask what is left after each possibility.',
        'Add the counts of the cases. Then check the first few values by hand, since they are the initial conditions.',
        'Finally, apply the recurrence repeatedly until you reach n.',
      ],
      steps: [m.reason, `So ${m.rule}.`, `The terms from ${m.start} are ${terms.join(', ')}.`, `The value for n = ${n} is ${answer}.`],
    };
  },
});

// --- Solving first-order recurrences ----------------------------------------------------------------------------------

interface FirstOrderMeta extends Record<string, unknown> {
  r: number;
  /** The shift K = c/(r − 1), an integer by construction (0 for r = 1 means constant c). */
  shift: number;
  c: number;
  a0: number;
  k: number;
}

function firstOrderValue({ r, c, a0, k }: FirstOrderMeta): number {
  let a = a0;
  for (let i = 0; i < k; i++) a = r * a + c;
  return a;
}

const solveFirstOrder = integerGenerator<FirstOrderMeta>({
  topic: TOPIC,
  id: 'solveFirstOrder',
  label: 'Solving aₙ = r·aₙ₋₁ + c',
  description: 'Find the closed form of a first-order linear recurrence by shifting away the constant, then evaluate it.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const geometric = rng() < 0.5;
      return geometric ? { r: randomChoice(rng, [2, 3]), shift: 0, c: 0, a0: randomInt(rng, 1, 5), k: randomInt(rng, 4, 8) } : { r: 1, shift: 0, c: randomInt(rng, 2, 7), a0: randomInt(rng, 1, 9), k: randomInt(rng, 6, 15) };
    }
    const r = level === 'medium' ? randomChoice(rng, [2, 3]) : randomChoice(rng, [-2, 4, 5]);
    const shift = randomChoice(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]);
    let a0 = randomInt(rng, 1, 4);
    if (a0 === -shift) a0 += 4;
    return { r, shift, c: shift * (r - 1), a0, k: level === 'medium' ? randomInt(rng, 4, 8) : randomInt(rng, 5, 7) };
  },
  build(meta) {
    const { r, shift, c, a0, k } = meta;
    const answer = firstOrderValue(meta);
    const rule = r === 1 ? `aₙ = aₙ₋₁ + ${c}` : recurrenceText(r, 0, c);
    const strategy = [
      'For aₙ = r·aₙ₋₁ + c with r ≠ 1, find the constant K that satisfies K = rK + c, so K = c/(1 − r). Then bₙ = aₙ − K satisfies the pure geometric recurrence bₙ = r·bₙ₋₁.',
      'That gives the closed form aₙ = rⁿ(a₀ − K) + K. When r = 1 the sequence is arithmetic: aₙ = a₀ + n·c.',
    ];
    let steps: string[];
    if (r === 1) {
      steps = [`Each step adds ${c}, so aₙ = ${a0} + ${c}n.`, `a${sub(k)} = ${a0} + ${c}·${k} = ${answer}.`];
    } else if (c === 0) {
      steps = [`Each step multiplies by ${r}, so aₙ = ${a0}·${paren(r)}ⁿ.`, `a${sub(k)} = ${a0}·${paren(r)}^${k} = ${answer}.`];
    } else {
      const K = -shift;
      const plus = (n: number): string => (n < 0 ? `− ${-n}` : `+ ${n}`);
      steps = [
        `Find K with K = ${term(r, 'K')} ${plus(c)}: K(1 − ${paren(r)}) = ${signed(c)}, so K = ${signed(K)}.`,
        `Then aₙ − ${paren(K)} = ${paren(r)}·(aₙ₋₁ − ${paren(K)}), so aₙ = ${paren(r)}ⁿ·(${a0} − ${paren(K)}) ${plus(K)}.`,
        `a${sub(k)} = ${paren(r)}^${k}·${signed(a0 - K)} ${plus(K)} = ${signed(r ** k * (a0 - K))} ${plus(K)} = ${answer}.`,
      ];
    }
    return {
      prompt: `A sequence has a₀ = ${a0} and ${rule} for n ≥ 1. Solve the recurrence, then find a${sub(k)}.`,
      answer,
      strategy,
      steps,
    };
  },
});

// --- Linear recurrences with constant coefficients ---------------------------------------------------------------------

type LinearKind = 'rootLarger' | 'coefficient' | 'repeated' | 'constant';

interface LinearMeta extends Record<string, unknown> {
  kind: LinearKind;
  r1: number;
  r2: number;
  alpha: number;
  beta: number;
}

const LINEAR_STRATEGY = [
  'For aₙ = c₁aₙ₋₁ + c₂aₙ₋₂, try aₙ = rⁿ. This works exactly when r² = c₁r + c₂, the characteristic equation.',
  'Two distinct roots r₁ and r₂ give aₙ = α·r₁ⁿ + β·r₂ⁿ. A repeated root r gives aₙ = (α + β·n)·rⁿ. The constants α and β come from the initial values.',
  'For aₙ = r·aₙ₋₁ + c, a constant K with K = rK + c is a particular solution.',
];

const linearRecurrence = integerGenerator<LinearMeta>({
  topic: TOPIC,
  id: 'linearRecurrence',
  label: 'Characteristic Roots',
  description: 'Solve linear recurrences with constant coefficients: find characteristic roots, solve for constants, and handle repeated roots.',
  makeMeta(level, rng) {
    const pickRoots = (pool: number[]): [number, number] => {
      const r1 = randomChoice(rng, pool);
      let r2 = randomChoice(rng, pool);
      while (r2 === r1 || r2 + r1 === 0) r2 = randomChoice(rng, pool);
      return r1 < r2 ? [r1, r2] : [r2, r1];
    };
    if (level === 'easy') {
      const [r1, r2] = pickRoots([-3, -2, -1, 1, 2, 3, 4, 5]);
      return { kind: 'rootLarger', r1, r2, alpha: 0, beta: 0 };
    }
    if (level === 'medium') {
      const [r1, r2] = pickRoots([-2, -1, 1, 2, 3, 4, 5]);
      return { kind: 'coefficient', r1, r2, alpha: randomChoice(rng, [-3, -2, -1, 1, 2, 3, 4]), beta: randomChoice(rng, [-3, -2, -1, 1, 2, 3, 4]) };
    }
    if (rng() < 0.5) {
      const r = randomChoice(rng, [-2, 2, 3, 4, 5]);
      return { kind: 'repeated', r1: r, r2: r, alpha: randomInt(rng, 1, 4), beta: randomChoice(rng, [-3, -2, -1, 1, 2, 3, 4]) };
    }
    return { kind: 'constant', r1: randomChoice(rng, [2, 3, 4, -2]), r2: 0, alpha: randomChoice(rng, [-5, -3, -2, -1, 1, 2, 3, 4, 6]), beta: 0 };
  },
  build({ kind, r1, r2, alpha, beta }) {
    switch (kind) {
      case 'rootLarger': {
        const c1 = r1 + r2;
        const c2 = -r1 * r2;
        return {
          prompt: `Find the larger root of the characteristic equation of ${recurrenceText(c1, c2)}.`,
          answer: r2,
          strategy: LINEAR_STRATEGY,
          steps: [`Replace aₙ by rⁿ and divide by rⁿ⁻²: r² = ${term(c1, 'r')}${c2 < 0 ? ' − ' : ' + '}${Math.abs(c2)}, that is r² ${c1 > 0 ? '−' : '+'} ${term(Math.abs(c1), 'r')} ${c2 > 0 ? '−' : '+'} ${Math.abs(c2)} = 0.`, `Factor: (r − ${paren(r1)})(r − ${paren(r2)}) = 0.`, `The roots are ${signed(r1)} and ${signed(r2)}, and the larger is ${signed(r2)}.`],
        };
      }
      case 'coefficient': {
        const c1 = r1 + r2;
        const c2 = -r1 * r2;
        const a0 = alpha + beta;
        const a1 = alpha * r1 + beta * r2;
        return {
          prompt: `A sequence satisfies ${recurrenceText(c1, c2)} with a₀ = ${a0} and a₁ = ${a1}. Its solution has the form aₙ = α·${paren(r1)}ⁿ + β·${paren(r2)}ⁿ. Find α.`,
          answer: alpha,
          strategy: LINEAR_STRATEGY,
          steps: [
            `The characteristic equation is r² ${c1 > 0 ? '−' : '+'} ${term(Math.abs(c1), 'r')} ${c2 > 0 ? '−' : '+'} ${Math.abs(c2)} = 0 with roots ${r1} and ${r2}, which are the bases in the given form.`,
            `n = 0: α + β = ${a0}. n = 1: ${term(r1, 'α')} + ${term(r2, 'β')} = ${a1}.`,
            `Subtract ${paren(r2)} times the first equation from the second: (${r1} − ${paren(r2)})α = ${a1} − ${paren(r2)}·${paren(a0)}, so α = ${signed(a1 - r2 * a0)}/${signed(r1 - r2)} = ${alpha}.`,
            `(Then β = ${a0} − ${paren(alpha)} = ${beta}.)`,
          ],
        };
      }
      case 'repeated': {
        const r = r1;
        const a0 = alpha;
        const a1 = (alpha + beta) * r;
        return {
          prompt: `A sequence satisfies ${recurrenceText(2 * r, -r * r)} with a₀ = ${a0} and a₁ = ${a1}. Its characteristic equation has a repeated root r, and the solution has the form aₙ = (α + β·n)·rⁿ. Find β.`,
          answer: beta,
          strategy: LINEAR_STRATEGY,
          steps: [
            `The characteristic equation r² ${r > 0 ? '−' : '+'} ${Math.abs(2 * r)}r + ${r * r} = 0 factors as (r − ${paren(r)})² = 0, so r = ${r} is a double root.`,
            `n = 0: α = ${a0}.`,
            `n = 1: (α + β)·${paren(r)} = ${a1}, so α + β = ${a1 / r} and β = ${a1 / r} − ${a0} = ${beta}.`,
          ],
        };
      }
      case 'constant': {
        const r = r1;
        const K = alpha;
        const c = K * (1 - r);
        return {
          prompt: `For ${recurrenceText(r, 0, c)}, find the constant K such that aₙ = K for every n is a solution.`,
          answer: K,
          strategy: LINEAR_STRATEGY,
          steps: [`If aₙ = aₙ₋₁ = K, then K = ${paren(r)}K + (${signed(c)}).`, `K(1 − ${paren(r)}) = ${signed(c)}, so K = ${signed(c)}/${signed(1 - r)} = ${K}.`, `Check: ${paren(r)}·${paren(K)} + (${signed(c)}) = ${r * K + c}.`],
        };
      }
    }
  },
});

// --- Divide-and-conquer recurrences ----------------------------------------------------------------------------------------

type DivideKind = 'evaluate' | 'masterCase' | 'masterExponent';

interface DivideMeta extends Record<string, unknown> {
  kind: DivideKind;
  a: number;
  b: number;
  c: number;
  d: number;
  s: number;
  k: number;
}

function costText(c: number, d: number): string {
  if (d === 0) return String(c);
  const power = d === 1 ? 'n' : `n^${d}`;
  return c === 1 ? power : `${c}${power}`;
}

function divideValues({ a, b, c, d, s, k }: DivideMeta): number[] {
  const values = [s];
  for (let i = 1; i <= k; i++) values.push(a * values[i - 1] + c * (b ** i) ** d);
  return values;
}

const MASTER_STRATEGY = [
  'A divide-and-conquer algorithm splits a problem of size n into a subproblems of size n/b and does c·n^d extra work to split and combine: f(n) = a·f(n/b) + c·n^d.',
  'To evaluate f at n = b^k, unroll from f(1) upward: f(b) = a·f(1) + c·b^d, then f(b²), and so on.',
  'Master theorem: compare a with b^d. Case 1 (a < b^d): f = Θ(n^d). Case 2 (a = b^d): f = Θ(n^d·log n). Case 3 (a > b^d): f = Θ(n^(log_b a)).',
];

const divideAndConquer = integerGenerator<DivideMeta>({
  topic: TOPIC,
  id: 'divideAndConquer',
  label: 'Divide-and-Conquer Recurrences',
  description: 'Evaluate f(n) = a·f(n/b) + c·nᵈ at n = bᵏ, and apply the master theorem to find the growth rate.',
  makeMeta(level, rng) {
    const none = { a: 0, b: 2, c: 1, d: 0, s: 0, k: 0 };
    if (level === 'easy') return { ...none, kind: 'evaluate', a: randomInt(rng, 1, 3), b: 2, c: randomInt(rng, 1, 3), d: 0, s: randomInt(rng, 1, 3), k: randomInt(rng, 3, 5) };
    if (level === 'medium') return { ...none, kind: 'evaluate', a: randomInt(rng, 2, 4), b: randomChoice(rng, [2, 3]), c: randomInt(rng, 1, 2), d: randomInt(rng, 1, 2), s: randomInt(rng, 0, 2), k: randomInt(rng, 2, 4) };
    if (rng() < 0.5) {
      const b = randomChoice(rng, [2, 3, 4]);
      const d = randomInt(rng, 1, 3);
      const caseNumber = randomInt(rng, 1, 3);
      const power = b ** d;
      const a = caseNumber === 1 ? randomInt(rng, 1, power - 1) : caseNumber === 2 ? power : power + randomInt(rng, 1, power);
      return { ...none, kind: 'masterCase', a, b, c: randomInt(rng, 1, 5), d };
    }
    const b = randomChoice(rng, [2, 3]);
    const e = randomInt(rng, 2, 4);
    return { ...none, kind: 'masterExponent', a: b ** e, b, c: randomInt(rng, 1, 5), d: randomInt(rng, 0, e - 1) };
  },
  build(meta) {
    const { kind, a, b, c, d, s, k } = meta;
    const formula = `f(n) = ${a === 1 ? '' : `${a}·`}f(n/${b}) + ${costText(c, d)}`;
    if (kind === 'evaluate') {
      const values = divideValues(meta);
      return {
        prompt: `Let ${formula} for n = ${b}, ${b ** 2}, …, with f(1) = ${s}. Find f(${b ** k}).`,
        answer: values[k],
        strategy: MASTER_STRATEGY,
        steps: values.slice(1).map((value, index) => {
          const i = index + 1;
          return `f(${b ** i}) = ${a === 1 ? '' : `${a}·`}f(${b ** (i - 1)}) + ${c * (b ** i) ** d} = ${a === 1 ? '' : `${a}·`}${values[i - 1]} + ${c * (b ** i) ** d} = ${value}.`;
        }),
      };
    }
    const power = b ** d;
    const relation = a < power ? `${a} < ${b}^${d} = ${power}` : a === power ? `${a} = ${b}^${d} = ${power}` : `${a} > ${b}^${d} = ${power}`;
    if (kind === 'masterCase') {
      const caseNumber = a < power ? 1 : a === power ? 2 : 3;
      return {
        prompt: `Apply the master theorem to ${formula}. Case 1 is a < b^d, case 2 is a = b^d and case 3 is a > b^d, where d is the exponent in the cost term. Which case (1, 2 or 3) applies?`,
        answer: caseNumber,
        strategy: MASTER_STRATEGY,
        steps: [`Here a = ${a}, b = ${b} and d = ${d}, so b^d = ${power}.`, `${relation}, so case ${caseNumber} applies.`],
      };
    }
    const e = Math.round(Math.log(a) / Math.log(b));
    return {
      prompt: `For ${formula}, the master theorem gives f(n) = Θ(n^e) for a whole number e. Find e.`,
      answer: e,
      strategy: MASTER_STRATEGY,
      steps: [`Here a = ${a}, b = ${b} and d = ${d}, so b^d = ${power}, and a = ${a} > ${power}, which is case 3.`, `The exponent is log_${b}(${a}) = ${e}, since ${b}^${e} = ${a}.`, `So f(n) = Θ(n^${e}).`],
    };
  },
});

// --- Generating functions -----------------------------------------------------------------------------------------------------

type GeneratingKind = 'bounded' | 'unbounded' | 'dice';

interface GeneratingMeta extends Record<string, unknown> {
  kind: GeneratingKind;
  j: number;
  m: number;
  k: number;
}

/** The coefficients of (x^low + x^(low+1) + … + x^high)^power, up to x^limit. */
export function powerSeries(low: number, high: number, power: number, limit: number): number[] {
  let result: number[] = [1];
  for (let p = 0; p < power; p++) {
    const next: number[] = new Array(Math.min(limit, result.length - 1 + high) + 1).fill(0);
    result.forEach((value, i) => {
      for (let e = low; e <= high && i + e < next.length; e++) next[i + e] += value;
    });
    result = next;
  }
  return result;
}

const GENERATING_STRATEGY = [
  'The generating function of a sequence is the power series whose coefficient of xᵏ is the kth term. Multiplying generating functions counts combinations: the coefficient of xᵏ in A(x)B(x) is Σ aᵢ·bₖ₋ᵢ.',
  'A choice of eᵢ items from 0 to m has generating function 1 + x + … + xᵐ. A choice with no limit has 1/(1 − x) = 1 + x + x² + ….',
  'The coefficient of xᵏ in 1/(1 − x)^j is C(k + j − 1, j − 1), the number of nonnegative solutions of e₁ + … + e_j = k.',
];

const generatingFunction = integerGenerator<GeneratingMeta>({
  topic: TOPIC,
  id: 'generatingFunction',
  label: 'Generating Functions',
  description: 'Count solutions with limits on each variable, and ways to roll a total, using coefficients of products of polynomials.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const j = randomInt(rng, 2, 3);
      const m = randomInt(rng, 2, 4);
      return { kind: 'bounded', j, m, k: randomInt(rng, 2, j * m - 1) };
    }
    if (level === 'medium') return { kind: 'unbounded', j: randomInt(rng, 2, 4), m: 0, k: randomInt(rng, 3, 9) };
    const j = randomInt(rng, 2, 4);
    return { kind: 'dice', j, m: 6, k: randomInt(rng, j + 1, 6 * j - 1) };
  },
  build({ kind, j, m, k }) {
    switch (kind) {
      case 'bounded': {
        const series = powerSeries(0, m, j, k);
        const poly = Array.from({ length: m + 1 }, (_, i) => (i === 0 ? '1' : i === 1 ? 'x' : `x^${i}`)).join(' + ');
        return {
          prompt: `How many solutions does e₁ + … + e${sub(j)} = ${k} have in integers with 0 ≤ eᵢ ≤ ${m} for every i? (This is the coefficient of x^${k} in (${poly})^${j}.)`,
          answer: series[k],
          strategy: GENERATING_STRATEGY,
          steps: [`Each variable contributes the factor ${poly}, and we multiply ${j} of them.`, `Multiplying out gives the coefficients ${series.map((c, i) => `x^${i}: ${c}`).join(', ')} (up to x^${k}).`, `The coefficient of x^${k} is ${series[k]}.`],
        };
      }
      case 'unbounded':
        return {
          prompt: `Find the coefficient of x^${k} in 1/(1 − x)^${j}.`,
          answer: combinations(k + j - 1, j - 1),
          strategy: GENERATING_STRATEGY,
          steps: [`1/(1 − x)^${j} = (1 + x + x² + …)^${j}, so the coefficient of x^${k} counts nonnegative solutions of e₁ + … + e${sub(j)} = ${k}.`, `That is C(${k} + ${j} − 1, ${j} − 1) = C(${k + j - 1}, ${j - 1}) = ${combinations(k + j - 1, j - 1)}.`],
        };
      case 'dice': {
        const series = powerSeries(1, 6, j, k);
        return {
          prompt: `${j} distinguishable six-sided dice are rolled. In how many ways can the total be ${k}? (This is the coefficient of x^${k} in (x + x² + … + x⁶)^${j}.)`,
          answer: series[k],
          strategy: GENERATING_STRATEGY,
          steps: [`Each die contributes x + x² + x³ + x⁴ + x⁵ + x⁶, one term for each face.`, `Multiplying ${j} copies, the coefficient of x^${k} counts the outcomes with that total.`, `${series.map((c, i) => (c ? `x^${i}: ${c}` : '')).filter(Boolean).join(', ')}.`, `The coefficient of x^${k} is ${series[k]}.`],
        };
      }
    }
  },
});

// --- Derangements and onto functions (inclusion–exclusion) -----------------------------------------------------------

type DerangementKind = 'derangements' | 'onto';

interface DerangementMeta extends Record<string, unknown> {
  kind: DerangementKind;
  n: number;
  m: number;
}

export function derangements(n: number): number {
  let total = 0;
  for (let k = 0; k <= n; k++) total += ((k % 2 === 0 ? 1 : -1) * factorial(n)) / factorial(k);
  return Math.round(total);
}

export function ontoFunctions(m: number, n: number): number {
  let total = 0;
  for (let k = 0; k <= n; k++) total += (k % 2 === 0 ? 1 : -1) * combinations(n, k) * (n - k) ** m;
  return total;
}

const INCLUSION_STRATEGY = [
  'Inclusion–exclusion counts the objects that avoid every "bad" property: start with all objects, subtract those with each bad property, add back those with two, and so on.',
  'Derangements (no object in its original place): Dₙ = n!·(1 − 1/1! + 1/2! − … ± 1/n!).',
  'Onto functions from an m-element set to an n-element set: Σ (−1)^k C(n, k)(n − k)^m, subtracting the functions that miss k chosen elements.',
];

const derangementsAndOnto = integerGenerator<DerangementMeta>({
  topic: TOPIC,
  id: 'derangementsAndOnto',
  label: 'Derangements and Onto Functions',
  description: 'Use inclusion–exclusion to count permutations with no fixed point and functions that hit every element of the codomain.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'derangements', n: randomInt(rng, 3, 5), m: 0 };
    if (level === 'medium') return { kind: 'derangements', n: randomInt(rng, 6, 8), m: 0 };
    return { kind: 'onto', n: randomInt(rng, 2, 4), m: randomInt(rng, 4, 7) };
  },
  build({ kind, n, m }) {
    if (kind === 'derangements') {
      const terms = Array.from({ length: n + 1 }, (_, k) => ((k % 2 === 0 ? 1 : -1) * factorial(n)) / factorial(k));
      return {
        prompt: `${n} people each leave a hat at a party, and the hats are handed back at random. In how many ways can the hats be returned so that nobody gets their own hat?`,
        answer: derangements(n),
        strategy: INCLUSION_STRATEGY,
        steps: [`Dₙ = Σ (−1)^k·n!/k! for k = 0 to ${n}.`, `The terms are ${terms.map((t) => signed(t)).join(', ')}.`, `Their sum is ${derangements(n)}.`],
      };
    }
    const terms = Array.from({ length: n + 1 }, (_, k) => (k % 2 === 0 ? 1 : -1) * combinations(n, k) * (n - k) ** m);
    return {
      prompt: `How many functions from a set with ${m} elements onto a set with ${n} elements are there? (Every element of the ${n}-element set must be used.)`,
      answer: ontoFunctions(m, n),
      strategy: INCLUSION_STRATEGY,
      steps: [`There are ${n}^${m} = ${n ** m} functions in all. Subtract those that miss at least one element, using inclusion–exclusion.`, `Σ (−1)^k·C(${n}, k)·(${n} − k)^${m} = ${terms.map((t) => signed(t)).join(' + ').replace(/\+ −/g, '− ')}.`, `The total is ${ontoFunctions(m, n)}.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [setupRecurrence, solveFirstOrder, linearRecurrence, divideAndConquer, generatingFunction, derangementsAndOnto];

// Exposed for tests.
export const _internal = { MODELS, modelTerms, firstOrderValue, divideValues, powerSeries, derangements, ontoFunctions };
