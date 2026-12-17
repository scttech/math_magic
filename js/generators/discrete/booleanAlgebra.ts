// Discrete Mathematics, chapter 12: Boolean algebra (expressions and truth tables, sum-of-products
// and product-of-sums, duals and complements, counting Boolean functions, logic circuits and
// minimization of sums of products).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { CheckAnswer, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { formatSet, integerCheckAnswer, setCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'booleanAlgebra';

// --- Boolean expressions ---------------------------------------------------------------------------------------------------------

export type BoolNode =
  | { t: 'var'; v: string }
  | { t: 'const'; v: 0 | 1 }
  | { t: 'not'; a: BoolNode }
  | { t: 'bin'; op: 'and' | 'or' | 'xor'; a: BoolNode; b: BoolNode };

const PREC = { or: 1, xor: 2, and: 3 } as const;

export function printNode(node: BoolNode, parent = 0): string {
  switch (node.t) {
    case 'var':
      return node.v;
    case 'const':
      return String(node.v);
    case 'not':
      return node.a.t === 'var' || node.a.t === 'const' ? `${printNode(node.a)}'` : `(${printNode(node.a)})'`;
    default: {
      const prec = PREC[node.op];
      const symbol = node.op === 'and' ? '·' : node.op === 'or' ? ' + ' : ' ⊕ ';
      const text = `${printNode(node.a, prec)}${symbol}${printNode(node.b, prec + 1)}`;
      return prec < parent ? `(${text})` : text;
    }
  }
}

export function evalNode(node: BoolNode, env: Readonly<Record<string, number>>): number {
  switch (node.t) {
    case 'var':
      return env[node.v];
    case 'const':
      return node.v;
    case 'not':
      return 1 - evalNode(node.a, env);
    default: {
      const a = evalNode(node.a, env);
      const b = evalNode(node.b, env);
      return node.op === 'and' ? a & b : node.op === 'or' ? a | b : a ^ b;
    }
  }
}

export const literalCount = (node: BoolNode): number => (node.t === 'var' ? 1 : node.t === 'const' ? 0 : node.t === 'not' ? literalCount(node.a) : literalCount(node.a) + literalCount(node.b));

/** Reads an expression such as x y' + x'z, (x + y)', x ⊕ y, ¬x ∧ y. Returns null if it is not well formed. */
export function parseBool(text: unknown, allowed: readonly string[]): BoolNode | null {
  if (typeof text !== 'string') return null;
  const normalized = text.replace(/[′’´‘]/g, "'");
  const tokens: string[] = [];
  for (const ch of normalized) {
    if (/\s/.test(ch)) continue;
    if (!/[a-zA-Z01+∨|·*.∧&⊕^'¬~!()]/.test(ch)) return null;
    tokens.push(ch);
  }
  if (tokens.length === 0) return null;
  let pos = 0;
  const startsFactor = (t: string | undefined): boolean => t !== undefined && (/[a-zA-Z01]/.test(t) || t === '(' || t === '¬' || t === '~' || t === '!');
  const parseOr = (): BoolNode | null => {
    let left = parseXor();
    while (left !== null && (tokens[pos] === '+' || tokens[pos] === '∨' || tokens[pos] === '|')) {
      pos++;
      const right = parseXor();
      left = right === null ? null : { t: 'bin', op: 'or', a: left, b: right };
    }
    return left;
  };
  const parseXor = (): BoolNode | null => {
    let left = parseAnd();
    while (left !== null && (tokens[pos] === '⊕' || tokens[pos] === '^')) {
      pos++;
      const right = parseAnd();
      left = right === null ? null : { t: 'bin', op: 'xor', a: left, b: right };
    }
    return left;
  };
  const parseAnd = (): BoolNode | null => {
    let left = parseFactor();
    while (left !== null) {
      const t = tokens[pos];
      if (t === '·' || t === '*' || t === '.' || t === '∧' || t === '&') pos++;
      else if (!startsFactor(t)) break;
      const right = parseFactor();
      left = right === null ? null : { t: 'bin', op: 'and', a: left, b: right };
    }
    return left;
  };
  const parseFactor = (): BoolNode | null => {
    const t = tokens[pos];
    let node: BoolNode | null;
    if (t === '¬' || t === '~' || t === '!') {
      pos++;
      const inner = parseFactor();
      node = inner === null ? null : { t: 'not', a: inner };
    } else if (t === '(') {
      pos++;
      node = parseOr();
      if (node === null || tokens[pos] !== ')') return null;
      pos++;
    } else if (t === '0' || t === '1') {
      pos++;
      node = { t: 'const', v: t === '1' ? 1 : 0 };
    } else if (t !== undefined && /[a-zA-Z]/.test(t)) {
      if (!allowed.includes(t.toLowerCase())) return null;
      pos++;
      node = { t: 'var', v: t.toLowerCase() };
    } else return null;
    while (node !== null && tokens[pos] === "'") {
      pos++;
      node = { t: 'not', a: node };
    }
    return node;
  };
  const result = parseOr();
  return result !== null && pos === tokens.length ? result : null;
}

const VAR_NAMES = ['x', 'y', 'z'];
const varsFor = (n: number): string[] => (n === 4 ? ['w', 'x', 'y', 'z'] : n === 2 ? ['x', 'y'] : VAR_NAMES);

/** The assignment for row `index`: the first variable is the most significant bit. */
export function rowEnv(vars: readonly string[], index: number): Record<string, number> {
  const env: Record<string, number> = {};
  vars.forEach((v, i) => {
    env[v] = (index >> (vars.length - 1 - i)) & 1;
  });
  return env;
}

export const rowBits = (n: number, index: number): string => index.toString(2).padStart(n, '0');

export function truthTable(node: BoolNode, vars: readonly string[]): number[] {
  return Array.from({ length: 2 ** vars.length }, (_, i) => evalNode(node, rowEnv(vars, i)));
}

/** Accepts any expression that computes the same function (optionally with a literal budget). */
export function functionCheck(vars: readonly string[], table: readonly number[], maxLiterals = Infinity): CheckAnswer {
  return (input) => {
    const node = parseBool(input, vars);
    if (node === null || literalCount(node) > maxLiterals) return false;
    return truthTable(node, vars).every((value, i) => value === table[i]);
  };
}

const v = (name: string): BoolNode => ({ t: 'var', v: name });
const neg = (a: BoolNode): BoolNode => ({ t: 'not', a });
const bin = (op: 'and' | 'or' | 'xor', a: BoolNode, b: BoolNode): BoolNode => ({ t: 'bin', op, a, b });

function randomNode(rng: Rng, vars: readonly string[], ops: number, allowXor: boolean): BoolNode {
  // Hand out the variables in a shuffled round-robin so that a formula rarely repeats one pointlessly.
  const queue = shuffle(rng, vars);
  let next = 0;
  const build = (count: number): BoolNode => {
    if (count === 0) {
      const leaf = v(queue[next++ % queue.length]);
      return rng() < 0.4 ? neg(leaf) : leaf;
    }
    const leftOps = randomInt(rng, 0, count - 1);
    const op = randomChoice(rng, allowXor ? (['and', 'or', 'and', 'or', 'xor'] as const) : (['and', 'or'] as const));
    const node = bin(op, build(leftOps), build(count - 1 - leftOps));
    return rng() < 0.12 && count > 1 ? neg(node) : node;
  };
  return build(ops);
}

/** A random expression whose truth table is not constant. */
function interestingNode(rng: Rng, vars: readonly string[], ops: number, allowXor: boolean): BoolNode {
  for (let tries = 0; tries < 200; tries++) {
    const node = randomNode(rng, vars, ops, allowXor);
    const ones = truthTable(node, vars).reduce((s, x) => s + x, 0);
    const used = new Set<string>();
    const walk = (n: BoolNode): void => {
      if (n.t === 'var') used.add(n.v);
      else if (n.t === 'not') walk(n.a);
      else if (n.t === 'bin') {
        walk(n.a);
        walk(n.b);
      }
    };
    walk(node);
    if (ones > 0 && ones < 2 ** vars.length && used.size >= Math.min(vars.length, 3)) return node;
  }
  return bin('or', bin('and', v(vars[0]), neg(v(vars[1]))), v(vars[vars.length - 1]));
}

// --- Evaluating expressions ------------------------------------------------------------------------------------------------------------

interface EvalMeta extends Record<string, unknown> {
  kind: 'value' | 'countOnes';
  n: number;
  expr: string;
  row: number;
}

const EVAL_STRATEGY = [
  'A Boolean expression combines variables with + (OR), · (AND) and ′ (complement). Complement binds tightest, then ·, then +. Their values are 0 and 1: 1 + 1 = 1, 1·1 = 1, 0′ = 1, 1′ = 0. x ⊕ y (exclusive or) is 1 exactly when x and y differ.',
  'To evaluate, substitute the values and work from the innermost parentheses outward. To count the rows where an expression is 1, build its truth table with one row for each of the 2ⁿ assignments.',
];

const evaluateExpression = makeGenerator<EvalMeta>({
  topic: TOPIC,
  id: 'evaluateExpression',
  label: 'Evaluating Boolean Expressions',
  description: 'Evaluate a Boolean expression at a given assignment, or count the truth-table rows where it equals 1.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const vars = varsFor(3);
      return { kind: 'value', n: 3, expr: printNode(interestingNode(rng, vars, randomInt(rng, 2, 3), false)), row: randomInt(rng, 0, 7) };
    }
    if (level === 'medium') {
      const vars = varsFor(3);
      return { kind: 'countOnes', n: 3, expr: printNode(interestingNode(rng, vars, randomInt(rng, 3, 4), true)), row: 0 };
    }
    const vars = varsFor(4);
    return { kind: 'countOnes', n: 4, expr: printNode(interestingNode(rng, vars, randomInt(rng, 4, 6), true)), row: 0 };
  },
  build({ kind, n, expr, row }) {
    const vars = varsFor(n);
    const node = parseBool(expr, vars) as BoolNode;
    if (kind === 'value') {
      const env = rowEnv(vars, row);
      const assignment = vars.map((name) => `${name} = ${env[name]}`).join(', ');
      const steps: string[] = [];
      const walk = (n2: BoolNode): void => {
        if (n2.t === 'not') walk(n2.a);
        else if (n2.t === 'bin') {
          walk(n2.a);
          walk(n2.b);
        }
        if (n2.t === 'not' || n2.t === 'bin') steps.push(`${printNode(n2)} = ${evalNode(n2, env)}`);
      };
      walk(node);
      const answer = evalNode(node, env);
      return {
        prompt: `Find the value of ${expr} when ${assignment}. (Here + is OR, · is AND, ′ is complement and ⊕ is exclusive or.)`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy: EVAL_STRATEGY,
        steps: [`Substitute ${assignment}. Evaluate the parts, innermost first:`, ...steps, `The expression equals ${answer}.`],
      };
    }
    const table = truthTable(node, vars);
    const ones = table.map((x, i) => (x === 1 ? i : -1)).filter((i) => i >= 0);
    return {
      prompt: `For how many of the ${2 ** n} assignments of ${vars.join(', ')} does ${expr} equal 1? (Here + is OR, · is AND, ′ is complement and ⊕ is exclusive or.)`,
      answerDisplay: String(ones.length),
      check: integerCheckAnswer(ones.length),
      strategy: EVAL_STRATEGY,
      steps: [`Evaluate the expression on every row of the truth table (${vars.join('')}).`, `It equals 1 on the rows ${ones.map((i) => rowBits(n, i)).join(', ')}.`, `That is ${ones.length} of the ${2 ** n} assignments.`],
    };
  },
});

// --- Quine–McCluskey style analysis ------------------------------------------------------------------------------------------------------

/** A cube is a string over '0', '1', '-' (one character per variable). */
export const cubeCovers = (cube: string, index: number, n: number): boolean => rowBits(n, index).split('').every((bit, i) => cube[i] === '-' || cube[i] === bit);
export const cubeLiterals = (cube: string): number => cube.split('').filter((c) => c !== '-').length;

export function cubeText(cube: string, vars: readonly string[]): string {
  const parts = cube.split('').map((c, i) => (c === '-' ? '' : c === '1' ? vars[i] : `${vars[i]}'`));
  const text = parts.join('');
  return text === '' ? '1' : text;
}

export interface Analysis {
  primes: string[];
  essentials: string[];
  minTerms: number;
  minLiterals: number;
  /** A cover with the fewest literals (ties broken by fewest terms). */
  bestCover: string[];
}

function allCubes(n: number): string[] {
  let cubes = [''];
  for (let i = 0; i < n; i++) cubes = cubes.flatMap((c) => [`${c}0`, `${c}1`, `${c}-`]);
  return cubes;
}

const contains = (big: string, small: string): boolean => big.split('').every((c, i) => c === '-' || c === small[i]);

/** Prime implicants are the largest cubes lying entirely inside the set of rows where F = 1. */
export function analyze(n: number, onset: readonly number[]): Analysis {
  const ones = new Set(onset);
  const inside = allCubes(n).filter((cube) => Array.from({ length: 2 ** n }, (_, i) => i).filter((i) => cubeCovers(cube, i, n)).every((i) => ones.has(i)));
  const primes = inside.filter((cube) => !inside.some((other) => other !== cube && contains(other, cube))).sort();
  const essentials = primes.filter((p) => onset.some((m) => cubeCovers(p, m, n) && primes.filter((q) => cubeCovers(q, m, n)).length === 1));
  let minTerms = Infinity;
  let minLiterals = Infinity;
  let bestCover: string[] = [];
  for (let mask = 1; mask < 2 ** primes.length; mask++) {
    const chosen = primes.filter((_, i) => mask & (1 << i));
    if (!onset.every((m) => chosen.some((p) => cubeCovers(p, m, n)))) continue;
    const literals = chosen.reduce((s, p) => s + cubeLiterals(p), 0);
    minTerms = Math.min(minTerms, chosen.length);
    if (literals < minLiterals || (literals === minLiterals && chosen.length < bestCover.length)) {
      minLiterals = literals;
      bestCover = chosen;
    }
  }
  return { primes, essentials, minTerms, minLiterals, bestCover };
}

const sopText = (cubes: readonly string[], vars: readonly string[]): string => cubes.map((c) => cubeText(c, vars)).join(' + ');

function randomOnset(rng: Rng, n: number, low: number, high: number): number[] {
  const size = randomInt(rng, low, high);
  return shuffle(rng, Array.from({ length: 2 ** n }, (_, i) => i)).slice(0, size).sort((a, b) => a - b);
}

// --- Sums and products of terms ---------------------------------------------------------------------------------------------------------------

interface FormMeta extends Record<string, unknown> {
  kind: 'sop' | 'pos' | 'minterms' | 'minimal';
  n: number;
  rows: number[];
  expr: string;
}

const FORM_STRATEGY = [
  'A minterm is a product that contains every variable, once, either plain or complemented, and equals 1 on exactly one row. The sum-of-products (disjunctive normal form) of F is the sum of the minterms of the rows where F = 1: for the row 101 use x·y′·z.',
  'A maxterm is a sum that equals 0 on exactly one row. The product-of-sums form of F is the product of the maxterms of the rows where F = 0: for the row 010 use x + y′ + z. (A 0 in the row becomes the plain variable, a 1 becomes the complemented variable.)',
  'To simplify, merge minterms that differ in one variable (xyz + xyz′ = xy). A minimal sum of products uses the fewest literals; Karnaugh maps and the Quine–McCluskey method find it systematically.',
];

const mintermText = (index: number, vars: readonly string[]): string => rowBits(vars.length, index).split('').map((b, i) => (b === '1' ? vars[i] : `${vars[i]}'`)).join('');
const maxtermText = (index: number, vars: readonly string[]): string => `(${rowBits(vars.length, index).split('').map((b, i) => (b === '1' ? `${vars[i]}'` : vars[i])).join(' + ')})`;

const sumOfProducts = makeGenerator<FormMeta>({
  topic: TOPIC,
  id: 'sumOfProducts',
  label: 'Sum-of-Products, Product-of-Sums and Minimal Forms',
  description: 'Write a function given by its table as a sum of products or product of sums, list minterms from an expression, and find a simplest sum of products.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'sop', n: 3, rows: randomOnset(rng, 3, 2, 4), expr: '' };
    if (level === 'medium') {
      if (rng() < 0.5) return { kind: 'pos', n: 3, rows: randomOnset(rng, 3, 5, 6), expr: '' };
      return { kind: 'minterms', n: 3, rows: [], expr: printNode(interestingNode(rng, varsFor(3), randomInt(rng, 2, 3), false)) };
    }
    for (let tries = 0; tries < 200; tries++) {
      const n = rng() < 0.5 ? 3 : 4;
      const rows = randomOnset(rng, n, n === 3 ? 3 : 6, n === 3 ? 5 : 10);
      const a = analyze(n, rows);
      if (a.minTerms >= 2 && a.primes.some((p) => cubeLiterals(p) < n)) return { kind: 'minimal', n, rows, expr: '' };
    }
    return { kind: 'minimal', n: 3, rows: [1, 3, 4, 6], expr: '' };
  },
  build({ kind, n, rows, expr }) {
    const strategy = FORM_STRATEGY;
    const vars = varsFor(n);
    const variableList = vars.join(', ');
    if (kind === 'minterms') {
      const node = parseBool(expr, vars) as BoolNode;
      const table = truthTable(node, vars);
      const ones = table.map((x, i) => (x === 1 ? i : -1)).filter((i) => i >= 0);
      return {
        prompt: `Number the rows of the truth table by reading (${variableList}) as a binary number, so 000 is row 0 and 111 is row 7. For which rows does ${expr} equal 1? Give your answer as a set, such as {1, 4, 6}.`,
        answerDisplay: formatSet(ones),
        check: setCheckAnswer(formatSet(ones)),
        strategy,
        steps: ['Evaluate the expression on all 8 rows:', ...table.map((x, i) => `${rowBits(n, i)} (row ${i}): ${x}`), `The value is 1 on rows ${ones.join(', ')}.`],
      };
    }
    const table = Array.from({ length: 2 ** n }, (_, i) => (rows.includes(i) ? 1 : 0));
    if (kind === 'sop') {
      const answer = rows.map((r) => mintermText(r, vars)).join(' + ');
      return {
        prompt: `A Boolean function F(${variableList}) equals 1 exactly on the rows ${rows.map((r) => rowBits(n, r)).join(', ')} and 0 on all other rows. Write F as a sum of products. (Any correct expression is accepted. Use ′ for complement and + for OR; write products side by side, as in xy′z.)`,
        answerDisplay: answer,
        check: functionCheck(vars, table),
        strategy,
        steps: ['Write one minterm for each row where F = 1: a 1 in the row gives the plain variable, a 0 gives the complemented variable.', ...rows.map((r) => `Row ${rowBits(n, r)} gives ${mintermText(r, vars)}.`), `Adding them: F = ${answer}.`],
      };
    }
    if (kind === 'pos') {
      const zeros = Array.from({ length: 2 ** n }, (_, i) => i).filter((i) => !rows.includes(i));
      const answer = zeros.map((r) => maxtermText(r, vars)).join('');
      return {
        prompt: `A Boolean function F(${variableList}) equals 0 exactly on the rows ${zeros.map((r) => rowBits(n, r)).join(', ')} and 1 on all other rows. Write F as a product of sums. (Any correct expression is accepted. Use ′ for complement, + for OR, and put parentheses around each sum.)`,
        answerDisplay: answer,
        check: functionCheck(vars, table),
        strategy,
        steps: ['Write one maxterm for each row where F = 0. It must be 0 on that row only: a 0 in the row gives the plain variable and a 1 gives the complemented variable.', ...zeros.map((r) => `Row ${rowBits(n, r)} gives ${maxtermText(r, vars)}.`), `Multiplying: F = ${answer}.`],
      };
    }
    const a = analyze(n, rows);
    const answer = sopText(a.bestCover, vars);
    return {
      prompt: `F(${variableList}) equals 1 exactly on the rows ${rows.map((r) => rowBits(n, r)).join(', ')} (reading ${variableList} as a binary number) and 0 elsewhere. Write F as a simplified expression using at most ${a.minLiterals} literals in total. (Use ′ for complement and + for OR; write products side by side, as in xy′z.)`,
      answerDisplay: answer,
      check: functionCheck(vars, table, a.minLiterals),
      strategy,
      steps: [`The largest groups of 1-rows (prime implicants) are ${a.primes.map((p) => cubeText(p, vars)).join(', ')}.`, a.essentials.length > 0 ? `Essential ones (the only group covering some row): ${a.essentials.map((p) => cubeText(p, vars)).join(', ')}.` : 'No group is essential on its own.', `A cheapest cover is ${answer}, using ${a.minLiterals} literals.`],
    };
  },
});

// --- Duals and complements -------------------------------------------------------------------------------------------------------------------------

export function dualNode(node: BoolNode): BoolNode {
  switch (node.t) {
    case 'var':
      return node;
    case 'const':
      return { t: 'const', v: node.v === 1 ? 0 : 1 };
    case 'not':
      return neg(dualNode(node.a));
    default:
      return bin(node.op === 'and' ? 'or' : node.op === 'or' ? 'and' : 'xor', dualNode(node.a), dualNode(node.b));
  }
}

/** The complement with every ′ pushed down to single variables, by De Morgan's laws. */
export function complementNode(node: BoolNode, negate = true): BoolNode {
  switch (node.t) {
    case 'var':
      return negate ? neg(node) : node;
    case 'const':
      return negate ? { t: 'const', v: node.v === 1 ? 0 : 1 } : node;
    case 'not':
      return complementNode(node.a, !negate);
    default:
      return negate ? bin(node.op === 'and' ? 'or' : 'and', complementNode(node.a, true), complementNode(node.b, true)) : bin(node.op as 'and' | 'or', complementNode(node.a, false), complementNode(node.b, false));
  }
}

interface DualMeta extends Record<string, unknown> {
  kind: 'dual' | 'complement';
  expr: string;
}

const DUAL_STRATEGY = [
  'The dual of an expression swaps + with · and 0 with 1 (variables and complements stay as they are). The dual of an identity is also an identity: x + 0 = x has dual x · 1 = x.',
  "De Morgan's laws: (x·y)′ = x′ + y′ and (x + y)′ = x′·y′. To complement a whole expression, swap + and ·, and complement every variable (a complemented variable becomes plain again).",
];

const dualAndComplement = makeGenerator<DualMeta>({
  topic: TOPIC,
  id: 'dualAndComplement',
  label: 'Duals and Complements (De Morgan)',
  description: 'Write the dual of a Boolean expression, or its complement with the complements pushed onto single variables.',
  makeMeta(level, rng) {
    const vars = varsFor(3);
    const withConstants = (node: BoolNode): BoolNode => (rng() < 0.7 ? node : bin(randomChoice(rng, ['and', 'or'] as const), node, { t: 'const', v: randomChoice(rng, [0, 1] as const) }));
    const node = interestingNode(rng, vars, level === 'easy' ? 2 : level === 'medium' ? 3 : 4, false);
    const kind = level === 'easy' ? 'dual' : level === 'medium' ? (rng() < 0.5 ? 'dual' : 'complement') : 'complement';
    return { kind, expr: printNode(kind === 'dual' ? withConstants(node) : node) };
  },
  build({ kind, expr }) {
    const vars = varsFor(3);
    const node = parseBool(expr, vars) as BoolNode;
    if (kind === 'dual') {
      const answer = dualNode(node);
      const table = truthTable(answer, vars);
      return {
        prompt: `Write the dual of ${expr}. (Use ′ for complement, + for OR and · for AND.)`,
        answerDisplay: printNode(answer),
        check: functionCheck(vars, table),
        strategy: DUAL_STRATEGY,
        steps: ['Swap every + with · and every · with +, and swap 0 with 1. Leave the variables and their complements alone.', `The dual is ${printNode(answer)}.`],
      };
    }
    const answer = complementNode(node);
    const table = truthTable(answer, vars);
    return {
      prompt: `Use De Morgan's laws to write the complement of ${expr} as an expression in which complements appear only on single variables. (Use ′ for complement, + for OR and · for AND.)`,
      answerDisplay: printNode(answer),
      check: functionCheck(vars, table),
      strategy: DUAL_STRATEGY,
      steps: ['Complementing swaps + with · and complements every variable (so x′ becomes x, and x becomes x′).', `(${expr})′ = ${printNode(answer)}.`],
    };
  },
});

// --- Counting Boolean functions ------------------------------------------------------------------------------------------------------------------------

interface CountMeta extends Record<string, unknown> {
  kind: 'rows' | 'functions' | 'selfDual' | 'exactly';
  n: number;
  k: number;
}

const choose = (n: number, k: number): number => {
  let result = 1;
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i;
  return Math.round(result);
};

const COUNT_STRATEGY = [
  'A Boolean function of n variables is a table with 2ⁿ rows, each assigned 0 or 1 freely, so there are 2^(2ⁿ) different functions.',
  'A function is self-dual when F(x′) = F(x)′. Its value on each row decides the value on the opposite row, so only half the rows (2^(n−1)) can be chosen freely, giving 2^(2^(n−1)) self-dual functions. To have exactly k ones among 2ⁿ rows, choose which k rows: C(2ⁿ, k).',
];

const booleanCounts = makeGenerator<CountMeta>({
  topic: TOPIC,
  id: 'booleanCounts',
  label: 'Counting Boolean Functions',
  description: 'Count truth-table rows, Boolean functions of n variables, self-dual functions, and functions with exactly k ones.',
  makeMeta(level, rng) {
    if (level === 'easy') return rng() < 0.5 ? { kind: 'rows', n: randomInt(rng, 3, 8), k: 0 } : { kind: 'functions', n: randomInt(rng, 2, 3), k: 0 };
    if (level === 'medium') return rng() < 0.5 ? { kind: 'functions', n: randomInt(rng, 4, 5), k: 0 } : { kind: 'exactly', n: 3, k: randomInt(rng, 1, 4) };
    return rng() < 0.5 ? { kind: 'selfDual', n: randomInt(rng, 2, 5), k: 0 } : { kind: 'exactly', n: 4, k: randomInt(rng, 2, 5) };
  },
  build({ kind, n, k }) {
    const strategy = COUNT_STRATEGY;
    let answer: number;
    let prompt: string;
    let steps: string[];
    if (kind === 'rows') {
      answer = 2 ** n;
      prompt = `How many rows does the truth table of a Boolean function of ${n} variables have?`;
      steps = [`Each of the ${n} variables is 0 or 1, giving 2^${n} = ${answer} assignments.`];
    } else if (kind === 'functions') {
      answer = 2 ** 2 ** n;
      prompt = `How many different Boolean functions of ${n} variables are there?`;
      steps = [`The table has 2^${n} = ${2 ** n} rows, each of which can be 0 or 1.`, `So there are 2^${2 ** n} = ${answer} functions.`];
    } else if (kind === 'selfDual') {
      answer = 2 ** 2 ** (n - 1);
      prompt = `A Boolean function F of ${n} variables is self-dual if complementing every input always complements the output. How many self-dual functions of ${n} variables are there?`;
      steps = [`The ${2 ** n} rows split into ${2 ** (n - 1)} pairs of opposite assignments, and F on one row of a pair forces the opposite value on the other.`, `So only ${2 ** (n - 1)} values are free: 2^${2 ** (n - 1)} = ${answer}.`];
    } else {
      answer = choose(2 ** n, k);
      prompt = `How many Boolean functions of ${n} variables equal 1 for exactly ${k} of the ${2 ** n} input combinations?`;
      steps = [`Choose which ${k} of the ${2 ** n} rows are 1: C(${2 ** n}, ${k}) = ${answer}.`];
    }
    return { prompt, answerDisplay: String(answer), check: integerCheckAnswer(answer), strategy, steps };
  },
});

// --- Logic circuits -----------------------------------------------------------------------------------------------------------------------------------------

export type GateKind = 'AND' | 'OR' | 'NAND' | 'NOR' | 'XOR' | 'NOT';
export type Gate = [GateKind, number, number];

export function gateValue(kind: GateKind, a: number, b: number): number {
  switch (kind) {
    case 'AND':
      return a & b;
    case 'OR':
      return a | b;
    case 'NAND':
      return 1 - (a & b);
    case 'NOR':
      return 1 - (a | b);
    case 'XOR':
      return a ^ b;
    default:
      return 1 - a;
  }
}

/** Signal i < inputs is an input; signal inputs + g is the output of gate g. Returns every signal. */
export function runCircuit(inputs: readonly number[], gates: readonly Gate[]): number[] {
  const signals = [...inputs];
  for (const [kind, a, b] of gates) signals.push(gateValue(kind, signals[a], signals[b]));
  return signals;
}

interface CircuitMeta extends Record<string, unknown> {
  kind: 'output' | 'countOnes';
  n: number;
  gates: Gate[];
  row: number;
}

const CIRCUIT_STRATEGY = [
  'A logic circuit wires gates together. AND outputs 1 only if both inputs are 1; OR outputs 1 if at least one is; XOR if exactly one is; NOT flips its input. NAND and NOR are AND and OR followed by NOT.',
  'To find the output, follow the signals gate by gate in the order listed, writing the value at each gate. To count the inputs that give output 1, repeat for every row of the truth table.',
];

const signalName = (index: number, n: number): string => (index < n ? VAR_NAMES[index] : `G${index - n + 1}`);

const logicCircuits = makeGenerator<CircuitMeta>({
  topic: TOPIC,
  id: 'logicCircuits',
  label: 'Logic Gates and Circuits',
  description: 'Trace the signals through a small circuit of AND, OR, NAND, NOR, XOR and NOT gates, and count the inputs that make its output 1.',
  makeMeta(level, rng) {
    const n = 3;
    const count = level === 'easy' ? randomInt(rng, 2, 3) : level === 'medium' ? 4 : randomInt(rng, 4, 5);
    for (let tries = 0; tries < 200; tries++) {
      const gates: Gate[] = [];
      for (let g = 0; g < count; g++) {
        const available = n + g;
        const kind = randomChoice(rng, ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'NOT'] as const);
        // Prefer wiring in the latest gate so that every gate matters.
        const a = g > 0 && rng() < 0.7 ? available - 1 : randomInt(rng, 0, available - 1);
        let b = randomInt(rng, 0, available - 1);
        if (kind !== 'NOT' && b === a) b = (a + 1) % available;
        gates.push([kind, a, kind === 'NOT' ? a : b]);
      }
      const ones = Array.from({ length: 8 }, (_, i) => runCircuit(rowBitsArray(3, i), gates)[n + count - 1]).reduce((s: number, x) => s + x, 0);
      if (ones > 0 && ones < 8) return { kind: level === 'hard' ? 'countOnes' : 'output', n, gates, row: randomInt(rng, 0, 7) };
    }
    return { kind: 'output', n, gates: [['NAND', 0, 1], ['OR', 3, 2]], row: 5 };
  },
  build({ kind, n, gates, row }) {
    const strategy = CIRCUIT_STRATEGY;
    const description = gates.map(([g, a, b], i) => `G${i + 1} = ${g}(${g === 'NOT' ? signalName(a, n) : `${signalName(a, n)}, ${signalName(b, n)}`})`).join('; ');
    const last = `G${gates.length}`;
    const trace = (inputs: number[]): string[] => {
      const signals = runCircuit(inputs, gates);
      return gates.map(([g, a, b], i) => `G${i + 1} = ${g}(${g === 'NOT' ? signals[a] : `${signals[a]}, ${signals[b]}`}) = ${signals[n + i]}`);
    };
    if (kind === 'output') {
      const inputs = rowBitsArray(n, row);
      const signals = runCircuit(inputs, gates);
      const answer = signals[n + gates.length - 1];
      return {
        prompt: `A circuit has inputs x, y, z and gates ${description}. The output is ${last}. What is the output when x = ${inputs[0]}, y = ${inputs[1]}, z = ${inputs[2]}?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [...trace(inputs), `The output is ${answer}.`],
      };
    }
    const rowsOne = Array.from({ length: 2 ** n }, (_, i) => i).filter((i) => runCircuit(rowBitsArray(n, i), gates)[n + gates.length - 1] === 1);
    return {
      prompt: `A circuit has inputs x, y, z and gates ${description}. The output is ${last}. For how many of the 8 input combinations is the output 1?`,
      answerDisplay: String(rowsOne.length),
      check: integerCheckAnswer(rowsOne.length),
      strategy,
      steps: ['Trace every row (xyz):', ...Array.from({ length: 2 ** n }, (_, i) => `${rowBits(n, i)}: output ${runCircuit(rowBitsArray(n, i), gates)[n + gates.length - 1]}`), `The output is 1 on ${rowsOne.length} rows.`],
    };
  },
});

function rowBitsArray(n: number, index: number): number[] {
  return rowBits(n, index).split('').map(Number);
}

// --- Minimization --------------------------------------------------------------------------------------------------------------------------------------------

interface MinMeta extends Record<string, unknown> {
  kind: 'primes' | 'essentials' | 'minTerms' | 'minLiterals';
  n: number;
  rows: number[];
}

const MIN_STRATEGY = [
  'Group the rows where F = 1 into the largest possible blocks of 2, 4 or 8 rows that differ only in some variables (on a Karnaugh map, rectangles of 1s with sides that are powers of two, wrapping around the edges). Each largest block is a prime implicant, and its product term omits the variables that change inside it.',
  'A prime implicant is essential if it is the only block covering some 1-row; every essential block must be in the answer. Then add as few other blocks as it takes to cover the remaining 1-rows. A smaller block costs more literals: a block of 2^k rows in n variables has n − k literals.',
];

const minimization = makeGenerator<MinMeta>({
  topic: TOPIC,
  id: 'minimization',
  label: 'Minimizing Sums of Products (Karnaugh Maps)',
  description: 'Find the prime implicants, the essential ones, and the smallest number of terms or literals in a minimal sum of products.',
  makeMeta(level, rng) {
    for (let tries = 0; tries < 300; tries++) {
      if (level === 'easy') {
        const rows = randomOnset(rng, 3, 3, 5);
        const a = analyze(3, rows);
        if (a.primes.length >= 2) return { kind: 'primes', n: 3, rows };
      } else if (level === 'medium') {
        const n = rng() < 0.5 ? 3 : 4;
        const rows = randomOnset(rng, n, n === 3 ? 3 : 5, n === 3 ? 6 : 9);
        const a = analyze(n, rows);
        if (a.primes.length >= 2 && a.primes.some((p) => cubeLiterals(p) < n)) return { kind: rng() < 0.5 ? 'essentials' : 'minTerms', n, rows };
      } else {
        const rows = randomOnset(rng, 4, 6, 11);
        const a = analyze(4, rows);
        if (a.primes.length >= 3 && a.minTerms >= 2 && a.primes.length > a.essentials.length) return { kind: rng() < 0.5 ? 'minLiterals' : 'primes', n: 4, rows };
      }
    }
    return { kind: 'primes', n: 3, rows: [0, 1, 3, 7] };
  },
  build({ kind, n, rows }) {
    const strategy = MIN_STRATEGY;
    const vars = varsFor(n);
    const a = analyze(n, rows);
    const variableList = vars.join(', ');
    const base = `F(${variableList}) equals 1 exactly on the rows ${rows.map((r) => rowBits(n, r)).join(', ')} (reading ${variableList} as a binary number) and 0 elsewhere.`;
    const primeLine = `The prime implicants (largest blocks of 1-rows) are ${a.primes.map((p) => cubeText(p, vars)).join(', ')}: ${a.primes.length} in all.`;
    const essentialLine = a.essentials.length > 0 ? `Essential blocks: ${a.essentials.map((p) => cubeText(p, vars)).join(', ')}.` : 'There are no essential prime implicants: every 1-row is covered by at least two blocks.';
    const coverLine = `A cheapest cover is ${sopText(a.bestCover, vars)}, with ${a.bestCover.length} terms and ${a.minLiterals} literals.`;
    switch (kind) {
      case 'primes':
        return { prompt: `${base} How many prime implicants does F have?`, answerDisplay: String(a.primes.length), check: integerCheckAnswer(a.primes.length), strategy, steps: [primeLine] };
      case 'essentials':
        return { prompt: `${base} How many of its prime implicants are essential?`, answerDisplay: String(a.essentials.length), check: integerCheckAnswer(a.essentials.length), strategy, steps: [primeLine, essentialLine] };
      case 'minTerms':
        return { prompt: `${base} What is the fewest product terms in any sum-of-products expression for F built from prime implicants?`, answerDisplay: String(a.minTerms), check: integerCheckAnswer(a.minTerms), strategy, steps: [primeLine, essentialLine, `The fewest terms that cover every 1-row is ${a.minTerms}.`] };
      default:
        return { prompt: `${base} What is the fewest total literals in any sum-of-products expression for F built from prime implicants?`, answerDisplay: String(a.minLiterals), check: integerCheckAnswer(a.minLiterals), strategy, steps: [primeLine, essentialLine, coverLine] };
    }
  },
});

export const generators: ProblemGeneratorModule[] = [evaluateExpression, sumOfProducts, dualAndComplement, booleanCounts, logicCircuits, minimization];

export const _internal = { choose, varsFor, interestingNode, allCubes, contains, mintermText, maxtermText, sopText };
