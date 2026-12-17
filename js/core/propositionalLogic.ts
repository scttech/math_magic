// A small propositional-logic engine: parse a formula from text, evaluate it,
// build truth tables, and compare formulas. It backs the Discrete Mathematics
// logic generators and their answer checkers, so a student can type a formula
// in plain ASCII (p & ~q -> r) or with the usual symbols (p ∧ ¬q → r).
//
// Precedence, tightest first: ¬  ∧  ⊕  ∨  →  ↔   (→ is right-associative).
// formatFormula() always parenthesizes a binary operation nested inside another,
// so the text it produces never depends on these rules.
import { randomChoice, randomInt } from './rng.ts';
import type { Rng } from './rng.ts';

export type BinaryOp = 'and' | 'or' | 'xor' | 'implies' | 'iff';

export type Formula =
  | { kind: 'var'; name: string }
  | { kind: 'const'; value: boolean }
  | { kind: 'not'; operand: Formula }
  | { kind: 'binary'; op: BinaryOp; left: Formula; right: Formula };

export type Assignment = Record<string, boolean>;

export class FormulaParseError extends Error {}

export const OP_SYMBOLS: Record<BinaryOp, string> = {
  and: '∧',
  or: '∨',
  xor: '⊕',
  implies: '→',
  iff: '↔',
};

export const v = (name: string): Formula => ({ kind: 'var', name });
export const constant = (value: boolean): Formula => ({ kind: 'const', value });
export const not = (operand: Formula): Formula => ({ kind: 'not', operand });
export const binary = (op: BinaryOp, left: Formula, right: Formula): Formula => ({ kind: 'binary', op, left, right });
export const and = (a: Formula, b: Formula): Formula => binary('and', a, b);
export const or = (a: Formula, b: Formula): Formula => binary('or', a, b);
export const implies = (a: Formula, b: Formula): Formula => binary('implies', a, b);
export const iff = (a: Formula, b: Formula): Formula => binary('iff', a, b);

// --- Parsing ------------------------------------------------------------------

type Token = { type: 'lparen' | 'rparen' | 'not' | 'const' | 'var' | BinaryOp; text: string };

const SYMBOL_TOKENS: [string, Token['type']][] = [
  ['<->', 'iff'],
  ['<=>', 'iff'],
  ['↔', 'iff'],
  ['⇔', 'iff'],
  ['->', 'implies'],
  ['=>', 'implies'],
  ['→', 'implies'],
  ['⇒', 'implies'],
  ['&&', 'and'],
  ['&', 'and'],
  ['∧', 'and'],
  ['||', 'or'],
  ['|', 'or'],
  ['∨', 'or'],
  ['⊕', 'xor'],
  ['¬', 'not'],
  ['~', 'not'],
  ['!', 'not'],
  ['(', 'lparen'],
  [')', 'rparen'],
];

const WORD_TOKENS: Record<string, Token['type']> = { not: 'not', and: 'and', or: 'or', xor: 'xor' };

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    const symbol = SYMBOL_TOKENS.find(([s]) => text.startsWith(s, i));
    if (symbol) {
      tokens.push({ type: symbol[1], text: symbol[0] });
      i += symbol[0].length;
      continue;
    }
    const word = /^[A-Za-z]+/.exec(text.slice(i));
    if (!word) throw new FormulaParseError(`Unexpected character "${ch}"`);
    const w = word[0];
    i += w.length;
    if (WORD_TOKENS[w.toLowerCase()]) {
      tokens.push({ type: WORD_TOKENS[w.toLowerCase()], text: w });
    } else if (w === 'T' || w === 'F' || w.toLowerCase() === 'true' || w.toLowerCase() === 'false') {
      tokens.push({ type: 'const', text: w });
    } else if (w.length === 1) {
      tokens.push({ type: 'var', text: w.toLowerCase() });
    } else {
      throw new FormulaParseError(`Unknown word "${w}"`);
    }
  }
  return tokens;
}

/** Parses a formula, throwing FormulaParseError on bad input. */
export function parseFormula(text: string): Formula {
  const tokens = tokenize(text);
  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];

  function leftAssoc(next: () => Formula, op: BinaryOp): () => Formula {
    return () => {
      let left = next();
      while (peek() && peek().type === op) {
        take();
        left = binary(op, left, next());
      }
      return left;
    };
  }

  function parseAtom(): Formula {
    const token = take();
    if (!token) throw new FormulaParseError('The formula ends too soon');
    if (token.type === 'var') return v(token.text);
    if (token.type === 'const') return constant(token.text === 'T' || token.text.toLowerCase() === 'true');
    if (token.type === 'lparen') {
      const inner = parseIff();
      if (!peek() || take().type !== 'rparen') throw new FormulaParseError('Missing closing parenthesis');
      return inner;
    }
    throw new FormulaParseError(`Unexpected "${token.text}"`);
  }

  function parseNot(): Formula {
    if (peek() && peek().type === 'not') {
      take();
      return not(parseNot());
    }
    return parseAtom();
  }

  const parseAnd = leftAssoc(parseNot, 'and');
  const parseXor = leftAssoc(parseAnd, 'xor');
  const parseOr = leftAssoc(parseXor, 'or');

  function parseImplies(): Formula {
    const left = parseOr();
    if (peek() && peek().type === 'implies') {
      take();
      return implies(left, parseImplies());
    }
    return left;
  }

  const parseIff = leftAssoc(parseImplies, 'iff');

  const result = parseIff();
  if (pos < tokens.length) throw new FormulaParseError(`Unexpected "${tokens[pos].text}"`);
  return result;
}

/** Like parseFormula, but returns null instead of throwing. */
export function tryParseFormula(text: unknown): Formula | null {
  if (typeof text !== 'string' || text.trim() === '') return null;
  try {
    return parseFormula(text);
  } catch (error) {
    if (error instanceof FormulaParseError) return null;
    throw error;
  }
}

// --- Formatting ---------------------------------------------------------------

/** Writes a formula with the standard symbols, e.g. ¬(p ∧ q) → r. */
export function formatFormula(formula: Formula): string {
  return format(formula, false);
}

function format(f: Formula, nested: boolean): string {
  switch (f.kind) {
    case 'var':
      return f.name;
    case 'const':
      return f.value ? 'T' : 'F';
    case 'not':
      return f.operand.kind === 'binary' ? `¬(${format(f.operand, false)})` : `¬${format(f.operand, true)}`;
    case 'binary': {
      const text = `${format(f.left, true)} ${OP_SYMBOLS[f.op]} ${format(f.right, true)}`;
      return nested ? `(${text})` : text;
    }
  }
}

// --- Evaluation and truth tables ----------------------------------------------

export function evaluate(f: Formula, assignment: Assignment): boolean {
  switch (f.kind) {
    case 'var': {
      if (!(f.name in assignment)) throw new Error(`No value for variable ${f.name}`);
      return assignment[f.name];
    }
    case 'const':
      return f.value;
    case 'not':
      return !evaluate(f.operand, assignment);
    case 'binary': {
      const a = evaluate(f.left, assignment);
      const b = evaluate(f.right, assignment);
      switch (f.op) {
        case 'and':
          return a && b;
        case 'or':
          return a || b;
        case 'xor':
          return a !== b;
        case 'implies':
          return !a || b;
        case 'iff':
          return a === b;
      }
    }
  }
}

/** The distinct variable names in a formula, alphabetically. */
export function variablesOf(f: Formula): string[] {
  const names = new Set<string>();
  const walk = (node: Formula): void => {
    if (node.kind === 'var') names.add(node.name);
    else if (node.kind === 'not') walk(node.operand);
    else if (node.kind === 'binary') {
      walk(node.left);
      walk(node.right);
    }
  };
  walk(f);
  return Array.from(names).sort();
}

/** Every assignment to `names`, in the textbook row order: all true first, all false last. */
export function allAssignments(names: readonly string[]): Assignment[] {
  const rows: Assignment[] = [];
  for (let i = 0; i < 2 ** names.length; i++) {
    const row: Assignment = {};
    names.forEach((name, j) => {
      row[name] = ((i >> (names.length - 1 - j)) & 1) === 0;
    });
    rows.push(row);
  }
  return rows;
}

/** The result column of a truth table, in textbook row order. */
export function truthColumn(f: Formula, names: readonly string[] = variablesOf(f)): boolean[] {
  return allAssignments(names).map((row) => evaluate(f, row));
}

export function formatTruthColumn(column: readonly boolean[]): string {
  return column.map((b) => (b ? 'T' : 'F')).join('');
}

export type Classification = 'tautology' | 'contradiction' | 'contingency';

export function classify(f: Formula): Classification {
  const column = truthColumn(f);
  if (column.every(Boolean)) return 'tautology';
  if (column.every((b) => !b)) return 'contradiction';
  return 'contingency';
}

/** True when both formulas have the same truth value under every assignment. */
export function equivalent(a: Formula, b: Formula): boolean {
  const names = Array.from(new Set([...variablesOf(a), ...variablesOf(b)])).sort();
  return allAssignments(names).every((row) => evaluate(a, row) === evaluate(b, row));
}

/** The set of binary operators (and 'not') a formula uses. */
export function operatorsUsed(f: Formula): Set<BinaryOp | 'not'> {
  const used = new Set<BinaryOp | 'not'>();
  const walk = (node: Formula): void => {
    if (node.kind === 'not') {
      used.add('not');
      walk(node.operand);
    } else if (node.kind === 'binary') {
      used.add(node.op);
      walk(node.left);
      walk(node.right);
    }
  };
  walk(f);
  return used;
}

// --- Structure ----------------------------------------------------------------

/** Negates a formula, cancelling a double negation instead of stacking ¬¬. */
export function negate(f: Formula): Formula {
  return f.kind === 'not' ? f.operand : not(f);
}

/** Removes every ¬¬ pair, so ¬¬p and p compare as the same formula. */
export function removeDoubleNegations(f: Formula): Formula {
  switch (f.kind) {
    case 'not':
      return f.operand.kind === 'not' ? removeDoubleNegations(f.operand.operand) : not(removeDoubleNegations(f.operand));
    case 'binary':
      return binary(f.op, removeDoubleNegations(f.left), removeDoubleNegations(f.right));
    default:
      return f;
  }
}

/** True when the two formulas are written the same way (apart from double negations). */
export function sameStructure(a: Formula, b: Formula): boolean {
  return JSON.stringify(removeDoubleNegations(a)) === JSON.stringify(removeDoubleNegations(b));
}

// --- Random formulas ------------------------------------------------------------

export interface RandomFormulaOptions {
  variables: readonly string[];
  operators: readonly BinaryOp[];
  /** Number of binary operators in the formula. */
  size: number;
  /** Chance that a variable is negated, from 0 to 1. */
  negationChance?: number;
}

/**
 * A random formula with exactly `size` binary operators. When there are at
 * least two variables, it uses at least two different ones.
 */
export function randomFormula(rng: Rng, options: RandomFormulaOptions): Formula {
  const { variables, operators, size, negationChance = 0.3 } = options;
  const build = (ops: number): Formula => {
    if (ops === 0) {
      const leaf = v(randomChoice(rng, variables));
      return rng() < negationChance ? not(leaf) : leaf;
    }
    const leftOps = randomInt(rng, 0, ops - 1);
    return binary(randomChoice(rng, operators), build(leftOps), build(ops - 1 - leftOps));
  };
  for (let attempt = 0; attempt < 50; attempt++) {
    const candidate = build(size);
    if (variables.length < 2 || variablesOf(candidate).length >= 2) return candidate;
  }
  return build(size);
}

/** Renames variables, e.g. { p: 'a' } turns p ∧ q into a ∧ q. Variables not in the mapping stay as they are. */
export function renameVariables(f: Formula, mapping: Record<string, string>): Formula {
  switch (f.kind) {
    case 'var':
      return v(mapping[f.name] ?? f.name);
    case 'not':
      return not(renameVariables(f.operand, mapping));
    case 'binary':
      return binary(f.op, renameVariables(f.left, mapping), renameVariables(f.right, mapping));
    default:
      return f;
  }
}
