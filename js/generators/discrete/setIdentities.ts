// Discrete Mathematics, section 2.2 (continued): set identities. Naming the laws, deciding whether two
// set expressions are equal for all sets, and simplifying an expression with the laws.
// Equality is decided by Venn regions: with n sets there are 2^n regions, and an expression
// is the union of the regions it contains.
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, keywordCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'sets';

// --- Set expressions over A, B, C, ∅ and U -----------------------------------------------------------------------------------------

export type SetExpr =
  | { k: 'v'; n: string }
  | { k: 'E' }
  | { k: 'U' }
  | { k: 'c'; a: SetExpr }
  | { k: 'u' | 'i' | 'd'; a: SetExpr; b: SetExpr };

const COMPLEMENT = 'ᶜ';
const OPERATORS: Record<string, 'u' | 'i' | 'd'> = { '∪': 'u', '∩': 'i', '−': 'd' };
const SYMBOLS = { u: '∪', i: '∩', d: '−' } as const;

/** Reads text such as "(A ∪ B) ∩ Cᶜ". All binary operators have equal precedence, so use parentheses. */
export function parseSetExpr(text: string): SetExpr {
  const src = text.replace(/\s+/g, '');
  let pos = 0;
  const postfix = (start: SetExpr): SetExpr => {
    let e = start;
    while (src[pos] === COMPLEMENT) {
      pos++;
      e = { k: 'c', a: e };
    }
    return e;
  };
  const atom = (): SetExpr => {
    const ch = src[pos];
    if (ch === '(') {
      pos++;
      const inner = expression();
      if (src[pos] !== ')') throw new Error(`Missing ) in ${text}`);
      pos++;
      return postfix(inner);
    }
    pos++;
    if (ch === '∅') return postfix({ k: 'E' });
    if (ch === 'U') return postfix({ k: 'U' });
    if (ch !== undefined && /[A-C]/.test(ch)) return postfix({ k: 'v', n: ch });
    throw new Error(`Unexpected "${ch}" in ${text}`);
  };
  const expression = (): SetExpr => {
    let left = atom();
    while (src[pos] !== undefined && src[pos] in OPERATORS) {
      const k = OPERATORS[src[pos]];
      pos++;
      left = { k, a: left, b: atom() };
    }
    return left;
  };
  const result = expression();
  if (pos !== src.length) throw new Error(`Unexpected text after position ${pos} in ${text}`);
  return result;
}

const isBinary = (e: SetExpr): boolean => e.k === 'u' || e.k === 'i' || e.k === 'd';

export function printSetExpr(e: SetExpr): string {
  switch (e.k) {
    case 'v':
      return e.n;
    case 'E':
      return '∅';
    case 'U':
      return 'U';
    case 'c':
      return (isBinary(e.a) || e.a.k === 'c' ? `(${printSetExpr(e.a)})` : printSetExpr(e.a)) + COMPLEMENT;
    default: {
      const side = (x: SetExpr): string => (isBinary(x) ? `(${printSetExpr(x)})` : printSetExpr(x));
      return `${side(e.a)} ${SYMBOLS[e.k]} ${side(e.b)}`;
    }
  }
}

/** Is a point of region r (bit i set = in the i-th set) inside the expression? */
export function inExpr(e: SetExpr, region: number, vars: readonly string[]): boolean {
  switch (e.k) {
    case 'v':
      return ((region >> vars.indexOf(e.n)) & 1) === 1;
    case 'E':
      return false;
    case 'U':
      return true;
    case 'c':
      return !inExpr(e.a, region, vars);
    case 'u':
      return inExpr(e.a, region, vars) || inExpr(e.b, region, vars);
    case 'i':
      return inExpr(e.a, region, vars) && inExpr(e.b, region, vars);
    default:
      return inExpr(e.a, region, vars) && !inExpr(e.b, region, vars);
  }
}

/** The regions (as numbers) that make up the expression. */
export const regionsOf = (e: SetExpr, vars: readonly string[]): number[] => Array.from({ length: 1 << vars.length }, (_, r) => r).filter((r) => inExpr(e, r, vars));

/** A region is named by the sets that contain it: {A, C} is in A and C only; {} is outside every set. */
export const regionName = (r: number, vars: readonly string[]): string => `{${vars.filter((_, i) => (r >> i) & 1).join(', ')}}`;

const variablesIn = (e: SetExpr, found = new Set<string>()): Set<string> => {
  if (e.k === 'v') found.add(e.n);
  else if (e.k === 'c') variablesIn(e.a, found);
  else if (e.k === 'u' || e.k === 'i' || e.k === 'd') {
    variablesIn(e.a, found);
    variablesIn(e.b, found);
  }
  return found;
};

// --- Naming the laws ----------------------------------------------------------------------------------------------------------------

export interface LawCase {
  tier: 'easy' | 'medium' | 'hard';
  law: string;
  statement: string;
}

export const LAW_NAMES = ['identity', 'domination', 'idempotent', 'commutative', 'associative', 'distributive', 'complement', 'double complement', 'De Morgan', 'absorption'] as const;

const LAW_ALIASES: Record<string, string[]> = {
  identity: ['identity', 'identity law', 'identity laws'],
  domination: ['domination', 'domination law', 'domination laws'],
  idempotent: ['idempotent', 'idempotent law', 'idempotent laws', 'idempotence'],
  commutative: ['commutative', 'commutative law', 'commutative laws', 'commutativity'],
  associative: ['associative', 'associative law', 'associative laws', 'associativity'],
  distributive: ['distributive', 'distributive law', 'distributive laws', 'distributivity'],
  complement: ['complement', 'complement law', 'complement laws', 'complementation', 'complementation law'],
  'double complement': ['double complement', 'double complement law', 'complementation', 'involution', 'double negation', 'complement of the complement'],
  'De Morgan': ['de morgan', 'de morgans', 'de morgan law', 'de morgans law', 'de morgans laws', 'de morgan laws', 'demorgan'],
  absorption: ['absorption', 'absorption law', 'absorption laws'],
};

export const LAW_CASES: LawCase[] = [
  { tier: 'easy', law: 'identity', statement: 'X ∪ ∅ = X' },
  { tier: 'easy', law: 'identity', statement: 'X ∩ U = X' },
  { tier: 'easy', law: 'domination', statement: 'X ∪ U = U' },
  { tier: 'easy', law: 'domination', statement: 'X ∩ ∅ = ∅' },
  { tier: 'easy', law: 'idempotent', statement: 'X ∪ X = X' },
  { tier: 'easy', law: 'idempotent', statement: 'X ∩ X = X' },
  { tier: 'easy', law: 'commutative', statement: 'X ∪ Y = Y ∪ X' },
  { tier: 'easy', law: 'commutative', statement: 'X ∩ Y = Y ∩ X' },
  { tier: 'medium', law: 'complement', statement: 'X ∪ Xᶜ = U' },
  { tier: 'medium', law: 'complement', statement: 'X ∩ Xᶜ = ∅' },
  { tier: 'medium', law: 'double complement', statement: '(Xᶜ)ᶜ = X' },
  { tier: 'medium', law: 'associative', statement: '(X ∪ Y) ∪ Z = X ∪ (Y ∪ Z)' },
  { tier: 'medium', law: 'associative', statement: '(X ∩ Y) ∩ Z = X ∩ (Y ∩ Z)' },
  { tier: 'medium', law: 'absorption', statement: 'X ∪ (X ∩ Y) = X' },
  { tier: 'medium', law: 'absorption', statement: 'X ∩ (X ∪ Y) = X' },
  { tier: 'hard', law: 'distributive', statement: 'X ∩ (Y ∪ Z) = (X ∩ Y) ∪ (X ∩ Z)' },
  { tier: 'hard', law: 'distributive', statement: 'X ∪ (Y ∩ Z) = (X ∪ Y) ∩ (X ∪ Z)' },
  { tier: 'hard', law: 'De Morgan', statement: '(X ∪ Y)ᶜ = Xᶜ ∩ Yᶜ' },
  { tier: 'hard', law: 'De Morgan', statement: '(X ∩ Y)ᶜ = Xᶜ ∪ Yᶜ' },
  { tier: 'hard', law: 'idempotent', statement: '(X ∪ Y) ∪ (X ∪ Y) = X ∪ Y' },
  { tier: 'hard', law: 'complement', statement: '(X ∩ Y) ∪ (X ∩ Y)ᶜ = U' },
  { tier: 'hard', law: 'De Morgan', statement: '(X ∪ (Y ∩ Z))ᶜ = Xᶜ ∩ (Y ∩ Z)ᶜ' },
  { tier: 'hard', law: 'absorption', statement: '(X ∩ Y) ∪ ((X ∩ Y) ∩ Z) = X ∩ Y' },
  { tier: 'hard', law: 'distributive', statement: '(X ∪ Y) ∩ Z = (X ∩ Z) ∪ (Y ∩ Z)' },
  { tier: 'hard', law: 'identity', statement: '(X ∩ Y) ∪ ∅ = X ∩ Y' },
  { tier: 'hard', law: 'domination', statement: '(X ∪ Y) ∪ U = U' },
];

const LAW_EXPLANATIONS: Record<string, string> = {
  identity: 'Identity laws: combining with the “neutral” set changes nothing, A ∪ ∅ = A and A ∩ U = A.',
  domination: 'Domination laws: combining with the “dominant” set gives that set, A ∪ U = U and A ∩ ∅ = ∅.',
  idempotent: 'Idempotent laws: repeating a set changes nothing, A ∪ A = A and A ∩ A = A.',
  commutative: 'Commutative laws: order does not matter, A ∪ B = B ∪ A and A ∩ B = B ∩ A.',
  associative: 'Associative laws: grouping does not matter when all operations are the same, (A ∪ B) ∪ C = A ∪ (B ∪ C), and the same for ∩.',
  distributive: 'Distributive laws: A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C) and A ∪ (B ∩ C) = (A ∪ B) ∩ (A ∪ C). One operation spreads over the other.',
  complement: 'Complement laws: A ∪ Aᶜ = U and A ∩ Aᶜ = ∅. A set and its complement together fill the universe and share nothing.',
  'double complement': 'Double complement law: (Aᶜ)ᶜ = A.',
  'De Morgan': 'De Morgan’s laws: (A ∪ B)ᶜ = Aᶜ ∩ Bᶜ and (A ∩ B)ᶜ = Aᶜ ∪ Bᶜ. The complement flips ∪ and ∩.',
  absorption: 'Absorption laws: A ∪ (A ∩ B) = A and A ∩ (A ∪ B) = A. The smaller part is absorbed.',
};

const renameVars = (text: string, perm: string): string => text.replace(/[XYZ]/g, (ch) => perm['XYZ'.indexOf(ch)]);

interface LawMeta extends Record<string, unknown> {
  idx: number;
  perm: string;
}

const lawName = makeGenerator<LawMeta>({
  topic: TOPIC,
  id: 'lawName',
  label: 'Name the Set Law',
  description: 'Recognise which set identity a statement is an instance of.',
  makeMeta(level, rng) {
    const pool = LAW_CASES.map((c, i) => ({ c, i })).filter(({ c }) => (level === 'easy' ? c.tier === 'easy' : level === 'medium' ? c.tier === 'medium' || c.tier === 'easy' : c.tier === 'hard'));
    return { idx: randomChoice(rng, pool).i, perm: shuffle(rng, ['A', 'B', 'C']).join('') };
  },
  build({ idx, perm }) {
    const item = LAW_CASES[idx];
    const text = renameVars(item.statement, perm);
    return {
      prompt: `Which law of set theory does ${text} illustrate? (Choose from: ${LAW_NAMES.join(', ')}.)`,
      answerDisplay: item.law,
      check: keywordCheckAnswer(LAW_ALIASES[item.law]),
      strategy: ['The named laws: identity (with ∅ or U), domination (∪ with U, ∩ with ∅), idempotent (X with itself), commutative (swap order), associative (regroup), distributive (spread one operation over the other), complement (with Xᶜ), double complement, De Morgan (complement of a ∪ or ∩) and absorption (X with X ∩ Y or X ∪ Y).', 'Look at the shape of the statement, not the letters, and note what changes between the two sides.'],
      steps: [`Look at what changes between the two sides of ${text}.`, LAW_EXPLANATIONS[item.law]],
    };
  },
});

// --- Are two expressions equal for all sets? -------------------------------------------------------------------------------------

function randomExpr(rng: Rng, vars: readonly string[], ops: number): SetExpr {
  if (ops <= 0) return { k: 'v', n: randomChoice(rng, vars) };
  if (rng() < 0.22) {
    const inner = randomExpr(rng, vars, ops - 1);
    return inner.k === 'c' ? inner.a : { k: 'c', a: inner };
  }
  const left = randomInt(rng, 0, ops - 1);
  return { k: randomChoice(rng, ['u', 'i', 'd'] as const), a: randomExpr(rng, vars, left), b: randomExpr(rng, vars, ops - 1 - left) };
}

/** No operation on two identical operands (A ∪ A, B − B), no complement of a complement, no constant parts. */
export function isTidy(e: SetExpr): boolean {
  if (e.k === 'c') return e.a.k !== 'c' && isTidy(e.a);
  if (e.k === 'u' || e.k === 'i' || e.k === 'd') return printSetExpr(e.a) !== printSetExpr(e.b) && isTidy(e.a) && isTidy(e.b);
  return true;
}

const maskOf = (e: SetExpr, vars: readonly string[]): number => regionsOf(e, vars).reduce((m, r) => m | (1 << r), 0);
const popcount = (n: number): number => n.toString(2).split('1').length - 1;

interface IdentityMeta extends Record<string, unknown> {
  left: string;
  right: string;
  vars: string;
}

export function equalOnRegions(left: SetExpr, right: SetExpr, vars: readonly string[]): boolean {
  return maskOf(left, vars) === maskOf(right, vars);
}

const identityCheck = makeGenerator<IdentityMeta>({
  topic: TOPIC,
  id: 'identityCheck',
  label: 'Is This a Set Identity?',
  description: 'Decide whether two set expressions are equal for all sets, using Venn regions.',
  makeMeta(level, rng) {
    const vars = level === 'easy' ? ['A', 'B'] : ['A', 'B', 'C'];
    const [lo, hi] = level === 'easy' ? [2, 3] : level === 'medium' ? [2, 4] : [3, 5];
    const full = (1 << (1 << vars.length)) - 1;
    const wantEqual = rng() < 0.5;
    for (let outer = 0; outer < 60; outer++) {
      const left = randomExpr(rng, vars, randomInt(rng, lo, hi));
      const leftMask = maskOf(left, vars);
      if (!isTidy(left) || leftMask === 0 || leftMask === full || variablesIn(left).size < vars.length - (level === 'easy' ? 0 : 1)) continue;
      for (let attempt = 0; attempt < 1500; attempt++) {
        const right = randomExpr(rng, vars, randomInt(rng, lo, hi));
        const rightMask = maskOf(right, vars);
        if (!isTidy(right) || printSetExpr(right) === printSetExpr(left)) continue;
        const gap = popcount(leftMask ^ rightMask);
        if (wantEqual ? gap === 0 : gap > 0 && gap <= 2) return { left: printSetExpr(left), right: printSetExpr(right), vars: vars.join('') };
      }
    }
    // Rare fallback: a double complement is always equal, a bare variable never equals its complement.
    const base = randomExpr(rng, vars, 2);
    return wantEqual ? { left: printSetExpr(base), right: printSetExpr({ k: 'c', a: { k: 'c', a: base } }), vars: vars.join('') } : { left: printSetExpr(base), right: printSetExpr({ k: 'c', a: base }), vars: vars.join('') };
  },
  build({ left, right, vars }) {
    const names = vars.split('');
    const l = parseSetExpr(left);
    const r = parseSetExpr(right);
    const leftRegions = regionsOf(l, names);
    const rightRegions = regionsOf(r, names);
    const equal = leftRegions.join() === rightRegions.join();
    const listText = (regions: number[]): string => (regions.length === 0 ? 'no regions' : regions.map((x) => regionName(x, names)).join(', '));
    const differing = leftRegions.concat(rightRegions).filter((x) => leftRegions.includes(x) !== rightRegions.includes(x)).sort((a, b) => a - b)[0];
    return {
      prompt: `Is ${left} = ${right} true for all sets ${names.join(', ')}?`,
      answerDisplay: equal ? 'Yes' : 'No',
      check: booleanCheckAnswer(equal),
      strategy: [`Two set expressions are equal for all sets exactly when they contain the same Venn regions. With ${names.length} sets there are ${1 << names.length} regions, each named by the sets that contain it: {A, C} is the region inside A and C but outside B, and {} is outside all the sets.`, 'Work out which regions each side contains. Use X − Y = X ∩ Yᶜ and De Morgan’s laws if that helps. If the lists match the identity holds; if one region is on only one side, the sets differ.'],
      steps: [`${left} contains the regions: ${listText(leftRegions)}.`, `${right} contains the regions: ${listText(rightRegions)}.`, equal ? 'The lists are the same, so the two sides are equal for all sets. Yes.' : `The region ${regionName(differing, names)} is in the ${leftRegions.includes(differing) ? 'left' : 'right'} side only, so an element of that region shows the two sides can differ. No.`],
    };
  },
});

// --- Simplifying with the laws -----------------------------------------------------------------------------------------------------

export interface SimplifyTemplate {
  tier: 'easy' | 'medium' | 'hard';
  text: string;
  answer: 'X' | 'Y' | 'Z' | '∅' | 'U';
  steps: string[];
}

export const SIMPLIFY_TEMPLATES: SimplifyTemplate[] = [
  { tier: 'easy', text: 'X ∪ (X ∩ Y)', answer: 'X', steps: ['Absorption law: X ∪ (X ∩ Y) = X, since X ∩ Y lies inside X.'] },
  { tier: 'easy', text: 'X ∩ (X ∪ Y)', answer: 'X', steps: ['Absorption law: X ∩ (X ∪ Y) = X, since X lies inside X ∪ Y.'] },
  { tier: 'easy', text: '(X ∩ Y) ∩ Xᶜ', answer: '∅', steps: ['Regroup with the associative and commutative laws: (X ∩ Y) ∩ Xᶜ = Y ∩ (X ∩ Xᶜ).', 'X ∩ Xᶜ = ∅, and Y ∩ ∅ = ∅ by the domination law.'] },
  { tier: 'easy', text: '(Xᶜ)ᶜ ∩ X', answer: 'X', steps: ['Double complement law: (Xᶜ)ᶜ = X.', 'Then X ∩ X = X by the idempotent law.'] },
  { tier: 'easy', text: '(X ∪ Y) ∪ Xᶜ', answer: 'U', steps: ['Regroup: (X ∪ Y) ∪ Xᶜ = Y ∪ (X ∪ Xᶜ).', 'X ∪ Xᶜ = U, and Y ∪ U = U by the domination law.'] },
  { tier: 'easy', text: '(X − Y) ∩ Y', answer: '∅', steps: ['X − Y = X ∩ Yᶜ, so the set is X ∩ Yᶜ ∩ Y.', 'Yᶜ ∩ Y = ∅, so the whole intersection is ∅.'] },
  { tier: 'easy', text: '(X ∩ U) ∪ (X ∩ ∅)', answer: 'X', steps: ['X ∩ U = X by the identity law, and X ∩ ∅ = ∅ by the domination law.', 'Then X ∪ ∅ = X by the identity law.'] },
  { tier: 'medium', text: '(X ∪ Y) ∩ (X ∪ Yᶜ)', answer: 'X', steps: ['Distributive law, factoring out X: X ∪ (Y ∩ Yᶜ).', 'Y ∩ Yᶜ = ∅, so the result is X ∪ ∅ = X.'] },
  { tier: 'medium', text: '(X ∩ Y) ∪ (X ∩ Yᶜ)', answer: 'X', steps: ['Distributive law, factoring out X: X ∩ (Y ∪ Yᶜ).', 'Y ∪ Yᶜ = U, so the result is X ∩ U = X.'] },
  { tier: 'medium', text: '(X ∪ Y) ∩ (Xᶜ ∪ Y)', answer: 'Y', steps: ['Distributive law, factoring out Y: (X ∩ Xᶜ) ∪ Y.', 'X ∩ Xᶜ = ∅, so the result is ∅ ∪ Y = Y.'] },
  { tier: 'medium', text: '(X ∩ Y) ∪ (Xᶜ ∩ Y)', answer: 'Y', steps: ['Distributive law, factoring out Y: (X ∪ Xᶜ) ∩ Y.', 'X ∪ Xᶜ = U, so the result is U ∩ Y = Y.'] },
  { tier: 'medium', text: '(X − Y) ∪ (X ∩ Y)', answer: 'X', steps: ['X − Y = X ∩ Yᶜ, so the set is (X ∩ Yᶜ) ∪ (X ∩ Y) = X ∩ (Yᶜ ∪ Y).', 'Yᶜ ∪ Y = U, so the result is X ∩ U = X.'] },
  { tier: 'medium', text: '(X ∪ Y)ᶜ ∩ X', answer: '∅', steps: ['De Morgan’s law: (X ∪ Y)ᶜ = Xᶜ ∩ Yᶜ.', 'Then Xᶜ ∩ Yᶜ ∩ X is inside Xᶜ ∩ X = ∅, so the result is ∅.'] },
  { tier: 'medium', text: '(X ∩ Y)ᶜ ∪ X', answer: 'U', steps: ['De Morgan’s law: (X ∩ Y)ᶜ = Xᶜ ∪ Yᶜ.', 'Then Xᶜ ∪ Yᶜ ∪ X contains Xᶜ ∪ X = U, so the result is U.'] },
  { tier: 'medium', text: '((X ∪ Y) − Y) ∪ (X ∩ Y)', answer: 'X', steps: ['(X ∪ Y) − Y = (X ∪ Y) ∩ Yᶜ = X ∩ Yᶜ, so the set is (X ∩ Yᶜ) ∪ (X ∩ Y).', 'Factoring out X gives X ∩ (Yᶜ ∪ Y) = X ∩ U = X.'] },
  { tier: 'hard', text: '(X ∩ Y) ∪ (X ∩ Z) ∪ (X ∩ (Y ∪ Z)ᶜ)', answer: 'X', steps: ['Factor out X: X ∩ ((Y ∪ Z) ∪ (Y ∪ Z)ᶜ).', 'W ∪ Wᶜ = U with W = Y ∪ Z, so the result is X ∩ U = X.'] },
  { tier: 'hard', text: '(X ∪ (Y ∩ Z)) ∩ (X ∪ Yᶜ ∪ Zᶜ)', answer: 'X', steps: ['Yᶜ ∪ Zᶜ = (Y ∩ Z)ᶜ by De Morgan’s law, so with W = Y ∩ Z the set is (X ∪ W) ∩ (X ∪ Wᶜ).', 'Distributive law: X ∪ (W ∩ Wᶜ) = X ∪ ∅ = X.'] },
  { tier: 'hard', text: '((X − Y) ∪ (Y − X)) ∩ (X ∩ Y)', answer: '∅', steps: ['An element of X ∩ Y is in both sets, so it is in neither X − Y nor Y − X.', 'Nothing can be in both the first set and X ∩ Y, so the result is ∅.'] },
  { tier: 'hard', text: '(X ∪ Y ∪ Z) ∩ (Xᶜ ∩ Yᶜ ∩ Zᶜ)', answer: '∅', steps: ['By De Morgan’s law Xᶜ ∩ Yᶜ ∩ Zᶜ = (X ∪ Y ∪ Z)ᶜ.', 'So the set is W ∩ Wᶜ = ∅ with W = X ∪ Y ∪ Z.'] },
  { tier: 'hard', text: '(X ∩ Y ∩ Z) ∪ (X ∩ Y ∩ Zᶜ) ∪ (X ∩ Yᶜ)', answer: 'X', steps: ['The first two terms combine to X ∩ Y ∩ (Z ∪ Zᶜ) = X ∩ Y.', 'Then (X ∩ Y) ∪ (X ∩ Yᶜ) = X ∩ (Y ∪ Yᶜ) = X.'] },
  { tier: 'hard', text: '((X ∪ Y) ∩ Zᶜ) ∪ (Z ∪ (X ∪ Y)ᶜ)', answer: 'U', steps: ['Let W = X ∪ Y. Then (W ∩ Zᶜ) ∪ Z = (W ∪ Z) ∩ (Zᶜ ∪ Z) = W ∪ Z.', 'So the set is W ∪ Z ∪ Wᶜ, and W ∪ Wᶜ = U, so the result is U.'] },
];

const isEmptyAnswer = (input: string): boolean => ['∅', '{}', 'empty', 'empty set', 'emptyset', 'the empty set', 'null set'].includes(input.trim().toLowerCase());

interface SimplifyMeta extends Record<string, unknown> {
  idx: number;
  perm: string;
}

const simplifySet = makeGenerator<SimplifyMeta>({
  topic: TOPIC,
  id: 'simplifySet',
  label: 'Simplify a Set Expression',
  description: 'Use the set laws to simplify an expression to a single set, ∅ or U.',
  makeMeta(level, rng) {
    const pool = SIMPLIFY_TEMPLATES.map((t, i) => ({ t, i })).filter(({ t }) => t.tier === level);
    return { idx: randomChoice(rng, pool).i, perm: shuffle(rng, ['A', 'B', 'C']).join('') };
  },
  build({ idx, perm }) {
    const tpl = SIMPLIFY_TEMPLATES[idx];
    const text = renameVars(tpl.text, perm);
    const answer = tpl.answer === '∅' || tpl.answer === 'U' ? tpl.answer : renameVars(tpl.answer, perm);
    const check = answer === '∅' ? (input: unknown) => typeof input === 'string' && isEmptyAnswer(input) : answer === 'U' ? keywordCheckAnswer(['u', 'universal set', 'the universal set', 'universe', 'universal']) : keywordCheckAnswer([answer.toLowerCase()]);
    return {
      prompt: `Simplify ${text} to a single set. Your answer is one of A, B, C, ∅ (the empty set) or U (the universal set).`,
      answerDisplay: answer,
      check,
      strategy: ['Look for pieces the laws can remove: X ∩ Xᶜ = ∅, X ∪ Xᶜ = U, X ∪ ∅ = X, X ∩ U = X, absorption, and X − Y = X ∩ Yᶜ.', 'Factor with the distributive laws when two terms share a part, and use De Morgan’s laws to push complements inward. Repeat until a single set is left.'],
      steps: [...tpl.steps.map((s) => renameVars(s, perm)), `So ${text} = ${answer === 'U' ? 'U (the universal set)' : answer === '∅' ? '∅ (the empty set)' : answer}.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [lawName, identityCheck, simplifySet];

export const _internal = { renameVars, maskOf };
