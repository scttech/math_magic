// Shared contract and math helpers for problem-generator modules.
//
// Generators must source all randomness from the rng() passed in GenerateParams,
// never Math.random(), so output is reproducible from a seed.

import type { Rng } from './rng.ts';

export interface Fraction {
  num: number;
  den: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface LabeledPoint extends Point {
  label: string;
}

/** Checks what a student entered. The input is untrusted, so it starts as unknown. */
export type CheckAnswer = (userInput: unknown) => boolean;

/** An optional picture for a problem. renderVisual.ts picks the renderer from `type`. */
export interface Visual {
  type: string;
  [option: string]: unknown;
}

export interface ProblemMeta {
  generatorId: string;
  difficulty: string;
  seed?: number;
  /** Generator-specific values, read back by explain(). */
  [detail: string]: unknown;
}

export interface Problem {
  promptText: string;
  /** Canonical value used by checkAnswer. */
  answer: unknown;
  /** Human-readable form, for feedback and answer keys. */
  answerDisplay: string;
  /** Pre-shuffled, for multiple choice. */
  choices?: string[];
  visual?: Visual;
  checkAnswer: CheckAnswer;
  meta: ProblemMeta;
}

export interface GenerateParams {
  difficulty: string;
  rng: Rng;
  /** Used by word problems to avoid repeating words. */
  wordCycle?: { next(category: string): string };
}

/** The Help page's content for one problem. */
export interface Explanation {
  strategy: string[];
  workedSteps: string[];
  /** Must equal the problem's answerDisplay. */
  finalAnswerDisplay: string;
}

export interface ProblemGeneratorModule {
  id: string;
  grade: string;
  topic: string;
  label: string;
  difficulties: string[];
  generate(params: GenerateParams): Problem;
  description?: string;
  /** Drives the Help page and lesson checkpoints. */
  explain?(meta: ProblemMeta): Explanation;
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a || 1;
}

/** Reduce a fraction to lowest terms, keeping the sign on the numerator. */
export function reduceFraction(num: number, den: number): Fraction {
  if (den === 0) throw new Error('reduceFraction: denominator is zero');
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const divisor = gcd(num, den);
  return { num: num / divisor, den: den / divisor };
}

export function formatFraction({ num, den }: Fraction): string {
  if (den === 1) return `${num}`;
  return `${num}/${den}`;
}

/** Format an (improper) fraction as a mixed number string, e.g. {num:7,den:4} -> "1 3/4". */
export function formatMixedNumber({ num, den }: Fraction): string {
  const reduced = reduceFraction(num, den);
  if (reduced.den === 1) return `${reduced.num}`;
  const sign = reduced.num < 0 ? -1 : 1;
  const absNum = Math.abs(reduced.num);
  const whole = Math.floor(absNum / reduced.den);
  const remainder = absNum % reduced.den;
  if (whole === 0) return `${sign < 0 ? '-' : ''}${remainder}/${reduced.den}`;
  if (remainder === 0) return `${sign * whole}`;
  return `${sign < 0 ? '-' : ''}${whole} ${remainder}/${reduced.den}`;
}

export function addFractions(a: Fraction, b: Fraction): Fraction {
  return reduceFraction(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function subFractions(a: Fraction, b: Fraction): Fraction {
  return reduceFraction(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function mulFractions(a: Fraction, b: Fraction): Fraction {
  return reduceFraction(a.num * b.num, a.den * b.den);
}

export function divFractions(a: Fraction, b: Fraction): Fraction {
  if (b.num === 0) throw new Error('divFractions: division by zero');
  return reduceFraction(a.num * b.den, a.den * b.num);
}

export function fractionsEqual(a: Fraction, b: Fraction): boolean {
  const ra = reduceFraction(a.num, a.den);
  const rb = reduceFraction(b.num, b.den);
  return ra.num === rb.num && ra.den === rb.den;
}

/** Round a number to a fixed number of decimal places and return it as a number. */
export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Build a checkAnswer function that compares numeric answers within a small
 * floating-point tolerance (for decimal problems where exact equality is fragile).
 */
export function numericCheckAnswer(correctAnswer: number, tolerance = 1e-9): CheckAnswer {
  return (userInput) => {
    const parsed = typeof userInput === 'number' ? userInput : parseFloat(String(userInput));
    if (Number.isNaN(parsed)) return false;
    return Math.abs(parsed - correctAnswer) <= tolerance;
  };
}

/**
 * Formats a fixed-order set of labeled coordinate points into one canonical
 * string — used for a "plot and label several points" interactive problem
 * (e.g. coordinatePlane.ts's plotMultiplePoints), where neither side ever
 * free-parses typed text: the view builds this same string from whatever the
 * student clicked, and checkAnswer (via labeledPointsCheckAnswer) builds it
 * from the correct points, so they only need to compare for equality.
 */
export function formatLabeledPoints(labeledPoints: readonly LabeledPoint[]): string {
  return labeledPoints.map((p) => `${p.label}:(${p.x},${p.y})`).join('|');
}

/** Build a checkAnswer function for a formatLabeledPoints() string, comparing against the correct labeled points. */
export function labeledPointsCheckAnswer(correctPoints: readonly LabeledPoint[]): CheckAnswer {
  const expected = formatLabeledPoints(correctPoints);
  return (userInput) => userInput === expected;
}

/**
 * Build a checkAnswer function for fraction answers. Accepts "3/8", "-3/8",
 * whole numbers, or a {num, den} object, and compares in reduced form.
 */
export function fractionCheckAnswer(correctFraction: Fraction): CheckAnswer {
  return (userInput) => {
    let candidate = userInput as Partial<Fraction> | null | undefined;
    if (typeof userInput === 'string') {
      const trimmed = userInput.trim();
      const mixedMatch = /^(-?)(\d+)\s+(\d+)\/(\d+)$/.exec(trimmed);
      if (mixedMatch) {
        const [, sign, whole, num, den] = mixedMatch;
        const magnitude = Number(whole) * Number(den) + Number(num);
        candidate = { num: sign === '-' ? -magnitude : magnitude, den: Number(den) };
      } else if (/^-?\d+\/\d+$/.test(trimmed)) {
        const [num, den] = trimmed.split('/').map(Number);
        candidate = { num, den };
      } else if (/^-?\d+$/.test(trimmed)) {
        candidate = { num: Number(trimmed), den: 1 };
      } else {
        return false;
      }
    } else if (typeof userInput === 'number') {
      candidate = { num: userInput, den: 1 };
    }
    if (!candidate || typeof candidate.num !== 'number' || typeof candidate.den !== 'number') {
      return false;
    }
    return fractionsEqual({ num: candidate.num, den: candidate.den }, correctFraction);
  };
}

/**
 * The meta object as the grade 5 and 6 generators read it back in explain(): the two fields every meta has, plus whatever
 * values that generator stored. Those are loosely typed (any) because each generator stores a different shape.
 */
export interface GradeMeta extends ProblemMeta {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [detail: string]: any;
}
