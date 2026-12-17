// Answer checkers for the Discrete Mathematics course: answers that are not
// plain numbers or fractions, such as sets, truth-table columns, logical
// formulas and named results. Every checker takes the student's raw text and
// returns true or false, and none of them throws on bad input.
import type { CheckAnswer } from './problemGenerator.ts';
import { equivalent, operatorsUsed, sameStructure, tryParseFormula } from './propositionalLogic.ts';
import type { BinaryOp, Formula } from './propositionalLogic.ts';

// --- Sets -----------------------------------------------------------------------

class SetSyntaxError extends Error {}

/** Splits on commas that are not inside (), {} or []. Returns [] for blank text. */
function splitTopLevel(text: string): string[] {
  if (text.trim() === '') return [];
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ('({['.includes(ch)) depth += 1;
    else if (')}]'.includes(ch)) {
      depth -= 1;
      if (depth < 0) throw new SetSyntaxError('Unbalanced brackets');
    } else if (ch === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  if (depth !== 0) throw new SetSyntaxError('Unbalanced brackets');
  parts.push(text.slice(start));
  return parts;
}

const compareElements = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true });

const EMPTY_SET_WORDS = /^(∅|empty ?set|null)$/i;

/** True when the braces at both ends of `s` belong to the same pair, so s is one whole set. */
function isWrappedInBraces(s: string): boolean {
  if (!s.startsWith('{') || !s.endsWith('}')) return false;
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '{') depth += 1;
    else if (s[i] === '}') {
      depth -= 1;
      if (depth === 0 && i < s.length - 1) return false;
    }
  }
  return depth === 0;
}

function canonicalElement(raw: string): string {
  const s = raw.trim();
  if (s === '') throw new SetSyntaxError('Empty element');
  if (EMPTY_SET_WORDS.test(s)) return '{}';
  if (isWrappedInBraces(s)) return canonicalSet(s.slice(1, -1));
  if (s.startsWith('(') && s.endsWith(')')) {
    return `(${splitTopLevel(s.slice(1, -1)).map(canonicalElement).join(',')})`;
  }
  if (/^[+-]?\d+(\.\d+)?$/.test(s)) return String(Number(s));
  if (/[{}()]/.test(s)) throw new SetSyntaxError('Unexpected bracket');
  return s;
}

function canonicalSet(body: string): string {
  const elements = Array.from(new Set(splitTopLevel(body).map(canonicalElement))).sort(compareElements);
  return `{${elements.join(',')}}`;
}

/**
 * Turns text such as "{3, 1, 2}", "1,2,3", "{(1,a), (2,b)}" or "∅" into one
 * canonical string, so two sets compare equal whatever the order, spacing or
 * repeated elements. Returns null when the text isn't a valid set.
 */
export function canonicalizeSet(text: unknown): string | null {
  if (typeof text !== 'string') return null;
  const s = text.trim();
  if (s === '') return null;
  try {
    if (EMPTY_SET_WORDS.test(s)) return '{}';
    return canonicalSet(isWrappedInBraces(s) ? s.slice(1, -1) : s);
  } catch (error) {
    if (error instanceof SetSyntaxError) return null;
    throw error;
  }
}

/** The canonical form of one set element (a number, word, pair or nested set), or null if it is malformed. */
export function canonicalizeElement(text: string): string | null {
  try {
    return canonicalElement(text);
  } catch (error) {
    if (error instanceof SetSyntaxError) return null;
    throw error;
  }
}

/** Writes a set the way the course shows it: {1, 2, 3}, or ∅ when empty. Elements keep the order given. */
export function formatSet(elements: ReadonlyArray<string | number>): string {
  return elements.length === 0 ? '∅' : `{${elements.join(', ')}}`;
}

/** Sorts numbers ascending and other elements in natural order. */
export function sortElements<T extends string | number>(elements: readonly T[]): T[] {
  return elements.slice().sort((a, b) => compareElements(String(a), String(b)));
}

/** `expected` is a set written in any accepted form, such as "{1, 2, 3}". */
export function setCheckAnswer(expected: string): CheckAnswer {
  const target = canonicalizeSet(expected);
  if (target === null) throw new Error(`setCheckAnswer: "${expected}" is not a valid set`);
  return (userInput) => canonicalizeSet(userInput) === target;
}

// --- True/false, truth-table columns, numbers, words ----------------------------------

const TRUE_WORDS = new Set(['t', 'true', 'yes', 'y', '1']);
const FALSE_WORDS = new Set(['f', 'false', 'no', 'n', '0']);

function parseBoolean(text: string): boolean | null {
  const s = text.trim().toLowerCase();
  if (TRUE_WORDS.has(s)) return true;
  if (FALSE_WORDS.has(s)) return false;
  return null;
}

export function booleanCheckAnswer(expected: boolean): CheckAnswer {
  return (userInput) => typeof userInput === 'string' && parseBoolean(userInput) === expected;
}

/** Reads "TFFT", "T F F T", "T, F, F, T", "true false" or "1001" as a list of truth values. */
export function parseTruthColumn(text: unknown): boolean[] | null {
  if (typeof text !== 'string') return null;
  const s = text.trim();
  if (s === '') return null;
  const tokens = /[\s,]/.test(s) ? s.split(/[\s,]+/).filter(Boolean) : /^[tf10]+$/i.test(s) ? s.split('') : [s];
  const values = tokens.map(parseBoolean);
  return values.every((value) => value !== null) ? (values as boolean[]) : null;
}

export function truthColumnCheckAnswer(expected: readonly boolean[]): CheckAnswer {
  return (userInput) => {
    const parsed = parseTruthColumn(userInput);
    return parsed !== null && parsed.length === expected.length && parsed.every((value, i) => value === expected[i]);
  };
}

/** Reads a whole number, allowing thousands separators like 3,628,800. */
export function parseInteger(text: unknown): number | null {
  if (typeof text === 'number') return Number.isInteger(text) ? text : null;
  if (typeof text !== 'string') return null;
  const s = text.trim().replace(/^−/, '-');
  if (/^[+-]?\d{1,3}(,\d{3})+$/.test(s)) return Number(s.replace(/,/g, ''));
  return /^[+-]?\d+$/.test(s) ? Number(s) : null;
}

export function integerCheckAnswer(expected: number): CheckAnswer {
  return (userInput) => parseInteger(userInput) === expected;
}

function normalizeWords(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, ' ')
    .trim();
}

/** Accepts any of the given spellings, ignoring case, punctuation and extra spaces. */
export function keywordCheckAnswer(accepted: readonly string[]): CheckAnswer {
  const targets = new Set(accepted.map(normalizeWords));
  return (userInput) => typeof userInput === 'string' && targets.has(normalizeWords(userInput));
}

// --- Logical formulas -------------------------------------------------------------------

export interface FormulaCheckOptions {
  /** If given, the answer may only use these operators ('not' is the negation sign). */
  allowedOperators?: readonly (BinaryOp | 'not')[];
}

/** Accepts any formula that has the same truth table as `target`. */
export function formulaEquivalentCheckAnswer(target: Formula, options: FormulaCheckOptions = {}): CheckAnswer {
  const allowed = options.allowedOperators ? new Set(options.allowedOperators) : null;
  return (userInput) => {
    const parsed = tryParseFormula(userInput);
    if (!parsed) return false;
    if (allowed && Array.from(operatorsUsed(parsed)).some((op) => !allowed.has(op))) return false;
    return equivalent(parsed, target);
  };
}

/** Accepts only a formula written the same way as `target` (a double negation more or less is fine). */
export function formulaSameCheckAnswer(target: Formula): CheckAnswer {
  return (userInput) => {
    const parsed = tryParseFormula(userInput);
    return parsed !== null && sameStructure(parsed, target);
  };
}

/**
 * Compares symbolic text such as "∃x ¬P(x)". Spaces and parentheses are
 * ignored, and the usual keyboard spellings are accepted for the symbols.
 */
export function symbolicCheckAnswer(expected: string): CheckAnswer {
  const target = normalizeSymbolic(expected);
  return (userInput) => typeof userInput === 'string' && normalizeSymbolic(userInput) === target;
}

function normalizeSymbolic(text: string): string {
  return text
    .toLowerCase()
    .replace(/for ?all|for every|for each/g, '∀')
    .replace(/there exists|there is|exists|exist/g, '∃')
    .replace(/!=|<>/g, '≠')
    .replace(/\bnot\b|!|~/g, '¬')
    .replace(/<=/g, '≤')
    .replace(/>=/g, '≥')
    .replace(/->|=>/g, '→')
    .replace(/&&|&|\band\b/g, '∧')
    .replace(/\|\||\||\bor\b/g, '∨')
    .replace(/[\s()]/g, '');
}

// --- Rational answers (probabilities and expected values) ----------------------------------------

export interface RationalCheckOptions {
  /** Also accept a percentage such as "37.5%" (for probabilities). */
  percent?: boolean;
}

/** Reads "3/8", "6/16", "0.375", ".375", "7", or (with `percent`) "37.5%" as a number, or null. */
function parseRational(text: string, percent: boolean): { numerator: number; denominator: number } | { decimal: number } | null {
  let s = text.trim().replace(/\s+/g, '').replace(/^−/, '-');
  if (percent && s.endsWith('%')) {
    s = s.slice(0, -1);
    return /^\d*\.?\d+$/.test(s) ? { decimal: Number(s) / 100 } : null;
  }
  const fraction = /^(-?\d+)\/(\d+)$/.exec(s);
  if (fraction) return Number(fraction[2]) === 0 ? null : { numerator: Number(fraction[1]), denominator: Number(fraction[2]) };
  if (/^-?\d+$/.test(s)) return { numerator: Number(s), denominator: 1 };
  return /^-?(\d+\.\d*|\.\d+)$/.test(s) ? { decimal: Number(s) } : null;
}

/**
 * Accepts a fraction equal to numerator/denominator in any form (3/8 or 6/16), or a decimal
 * (or percentage) that matches when rounded to three places. A decimal never matches a
 * nonzero answer by being zero.
 */
export function rationalCheckAnswer(numerator: number, denominator: number, options: RationalCheckOptions = {}): CheckAnswer {
  const value = numerator / denominator;
  return (userInput) => {
    const parsed = typeof userInput === 'string' ? parseRational(userInput, options.percent ?? false) : null;
    if (parsed === null) return false;
    if ('decimal' in parsed) return (value === 0 ? parsed.decimal === 0 : parsed.decimal !== 0) && Math.abs(parsed.decimal - value) <= 0.0006;
    return parsed.numerator * denominator === numerator * parsed.denominator;
  };
}
