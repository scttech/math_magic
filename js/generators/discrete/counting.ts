// Discrete Mathematics, chapter 6: counting (product and sum rules, permutations, combinations,
// the pigeonhole principle, binomial coefficients, inclusion–exclusion and stars and bars).
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { integerCheckAnswer } from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES } from './common.ts';

const TOPIC = 'counting';

type Level = 'easy' | 'medium' | 'hard';

// --- Exact small-number helpers (everything here stays far below 2^53) ----------------------------

export function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

/** P(n, r): the number of ordered selections of r from n. */
export function permutations(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let result = 1;
  for (let i = 0; i < r; i++) result *= n - i;
  return result;
}

/** C(n, r): the number of unordered selections of r from n. */
export function combinations(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  const k = Math.min(r, n - r);
  let result = 1;
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i;
  return Math.round(result);
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

/** Makes a generator whose answer is always a whole number, from a function that builds the problem and its help. */
export interface Built {
  prompt: string;
  answer: number;
  strategy: string[];
  steps: string[];
}

export function integerGenerator<Meta extends Record<string, unknown>>(options: {
  /** The registry topic; defaults to counting. */
  topic?: string;
  id: string;
  label: string;
  description: string;
  makeMeta: (level: Level, rng: Parameters<ProblemGeneratorModule['generate']>[0]['rng']) => Meta;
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
      return {
        promptText: built.prompt,
        answer: built.answer,
        answerDisplay: String(built.answer),
        checkAnswer: integerCheckAnswer(built.answer),
        meta: { generatorId: module.id, difficulty, ...meta },
      };
    },
    explain(raw): Explanation {
      const built = options.build(raw as unknown as Meta);
      return { strategy: built.strategy, workedSteps: built.steps, finalAnswerDisplay: String(built.answer) };
    },
  };
  return module;
}

const times = (values: readonly number[]): string => values.join(' · ');

// --- Product and sum rules ----------------------------------------------------------------------------

type RuleKind = 'meal' | 'either' | 'plate' | 'plateNoRepeat' | 'bitStrings' | 'pin';

interface RuleMeta extends Record<string, unknown> {
  kind: RuleKind;
  a: number;
  b: number;
  c: number;
}

const RULE_STRATEGY = [
  'Product rule: if a task is done in stages, with n₁ ways for the first, n₂ for the second and so on, there are n₁·n₂⋯ ways in all.',
  'Sum rule: if you choose one thing from several separate groups, add the sizes of the groups.',
  'If a choice limits the next one (no repeats), count the options remaining at each stage.',
];

const productSumRule = integerGenerator<RuleMeta>({
  id: 'productSumRule',
  label: 'Product and Sum Rules',
  description: 'Count outcomes of multi-stage choices (menus, plates, PINs) and bit strings with overlapping conditions.',
  makeMeta(level, rng) {
    const kind = randomChoice<RuleKind>(rng, level === 'easy' ? ['meal', 'either'] : level === 'medium' ? ['plate', 'plateNoRepeat'] : ['bitStrings', 'pin']);
    switch (kind) {
      case 'meal':
        return { kind, a: randomInt(rng, 2, 6), b: randomInt(rng, 3, 8), c: randomInt(rng, 2, 5) };
      case 'either':
        return { kind, a: randomInt(rng, 3, 12), b: randomInt(rng, 3, 12), c: randomInt(rng, 2, 9) };
      case 'plate':
      case 'plateNoRepeat':
        return { kind, a: randomInt(rng, 2, 3), b: randomInt(rng, 2, 3), c: 0 };
      case 'bitStrings':
        return { kind, a: randomInt(rng, 6, 10), b: 0, c: 0 };
      case 'pin':
        return { kind, a: randomInt(rng, 4, 7), b: 0, c: 0 };
    }
  },
  build({ kind, a, b, c }) {
    switch (kind) {
      case 'meal':
        return {
          prompt: `A restaurant offers ${a} appetizers, ${b} main courses and ${c} desserts. How many different three-course meals (one of each) are possible?`,
          answer: a * b * c,
          strategy: RULE_STRATEGY,
          steps: [`Three stages: ${a} choices, then ${b}, then ${c}.`, `${times([a, b, c])} = ${a * b * c}.`],
        };
      case 'either':
        return {
          prompt: `A student must do one project, chosen from ${a} math projects, ${b} computer science projects or ${c} physics projects. How many choices are there?`,
          answer: a + b + c,
          strategy: RULE_STRATEGY,
          steps: ['The projects come in separate groups and only one is chosen, so use the sum rule.', `${a} + ${b} + ${c} = ${a + b + c}.`],
        };
      case 'plate': {
        const answer = 26 ** a * 10 ** b;
        return {
          prompt: `A license plate has ${a} letters followed by ${b} digits. Letters and digits may repeat. How many plates are possible?`,
          answer,
          strategy: RULE_STRATEGY,
          steps: [`Each of the ${a} letter positions has 26 choices and each of the ${b} digit positions has 10.`, `26^${a} · 10^${b} = ${26 ** a} · ${10 ** b} = ${answer}.`],
        };
      }
      case 'plateNoRepeat': {
        const letters = Array.from({ length: a }, (_, i) => 26 - i);
        const digits = Array.from({ length: b }, (_, i) => 10 - i);
        const answer = [...letters, ...digits].reduce((x, y) => x * y, 1);
        return {
          prompt: `A license plate has ${a} letters followed by ${b} digits. No letter may repeat and no digit may repeat. How many plates are possible?`,
          answer,
          strategy: RULE_STRATEGY,
          steps: [`Each choice uses up one option: letters ${letters.join(', ')} and digits ${digits.join(', ')}.`, `${times([...letters, ...digits])} = ${answer}.`],
        };
      }
      case 'bitStrings': {
        const n = a;
        const answer = 2 ** (n - 1) + 2 ** (n - 2) - 2 ** (n - 3);
        return {
          prompt: `How many bit strings of length ${n} begin with 1 or end with 00?`,
          answer,
          strategy: [...RULE_STRATEGY, 'When the groups overlap, subtract the overlap so it is not counted twice: |A ∪ B| = |A| + |B| − |A ∩ B|.'],
          steps: [
            `Begin with 1: the other ${n - 1} bits are free, 2^${n - 1} = ${2 ** (n - 1)}.`,
            `End with 00: the other ${n - 2} bits are free, 2^${n - 2} = ${2 ** (n - 2)}.`,
            `Both: first bit 1 and last two bits 00, leaving ${n - 3} free bits, 2^${n - 3} = ${2 ** (n - 3)}.`,
            `${2 ** (n - 1)} + ${2 ** (n - 2)} − ${2 ** (n - 3)} = ${answer}.`,
          ],
        };
      }
      case 'pin': {
        const answer = 10 * 9 ** (a - 1);
        return {
          prompt: `How many ${a}-digit PINs (digits 0–9) have no two consecutive digits equal?`,
          answer,
          strategy: RULE_STRATEGY,
          steps: ['The first digit has 10 choices.', `Each later digit can be anything except the digit before it, so 9 choices each (${a - 1} more digits).`, `10 · 9^${a - 1} = ${answer}.`],
        };
      }
    }
  },
});

// --- Permutations ----------------------------------------------------------------------------------------------

type PermKind = 'arrange' | 'ordered' | 'together' | 'apart' | 'circular' | 'word';

const WORDS = ['BANANA', 'LETTER', 'PEPPER', 'ALABAMA', 'BALLOON', 'COMMITTEE', 'STATISTICS', 'MISSISSIPPI', 'MATHEMATICS'];

interface PermMeta extends Record<string, unknown> {
  kind: PermKind;
  n: number;
  r: number;
  word: string;
}

function letterCounts(word: string): number[] {
  const counts = new Map<string, number>();
  for (const letter of word) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return [...counts.values()];
}

const PERM_STRATEGY = [
  'An arrangement of n different objects in a row can be done in n! ways. Choosing and ordering r of n gives P(n, r) = n(n − 1)⋯(n − r + 1) = n!/(n − r)!.',
  'If objects are repeated, divide out the repeats: n!/(n₁!·n₂!⋯). To keep two objects together, glue them into one object and multiply by the orders inside the glue.',
  'Around a round table, rotations count as the same arrangement, so n people can sit in (n − 1)! ways.',
];

const permutationsGenerator = integerGenerator<PermMeta>({
  id: 'permutations',
  label: 'Permutations and Arrangements',
  description: 'Count ordered arrangements: with and without restrictions, around a table, and with repeated letters.',
  makeMeta(level, rng) {
    const kind = randomChoice<PermKind>(rng, level === 'easy' ? ['arrange', 'ordered'] : level === 'medium' ? ['together', 'apart', 'circular'] : ['word']);
    const n = kind === 'arrange' ? randomInt(rng, 4, 8) : kind === 'ordered' ? randomInt(rng, 6, 12) : randomInt(rng, 5, 8);
    return { kind, n, r: kind === 'ordered' ? randomInt(rng, 2, 4) : 0, word: kind === 'word' ? randomChoice(rng, WORDS) : '' };
  },
  build({ kind, n, r, word }) {
    switch (kind) {
      case 'arrange':
        return { prompt: `In how many ways can ${n} different books be arranged in a row on a shelf?`, answer: factorial(n), strategy: PERM_STRATEGY, steps: [`${n}! = ${Array.from({ length: n }, (_, i) => n - i).join(' · ')} = ${factorial(n)}.`] };
      case 'ordered':
        return {
          prompt: `A club of ${n} students elects a ${['', '', 'president and vice president', 'president, vice president and treasurer', 'president, vice president, treasurer and secretary'][r]}. In how many ways can the offices be filled, if no one holds two offices?`,
          answer: permutations(n, r),
          strategy: PERM_STRATEGY,
          steps: [`The offices are different, so order matters: P(${n}, ${r}).`, `${Array.from({ length: r }, (_, i) => n - i).join(' · ')} = ${permutations(n, r)}.`],
        };
      case 'together':
        return {
          prompt: `${n} people stand in a row. How many arrangements have two particular people, Ann and Ben, standing next to each other?`,
          answer: 2 * factorial(n - 1),
          strategy: PERM_STRATEGY,
          steps: [`Glue Ann and Ben into one block. Now there are ${n - 1} objects to arrange: ${n - 1}! = ${factorial(n - 1)}.`, 'Inside the block, Ann and Ben can be in 2 orders.', `2 · ${factorial(n - 1)} = ${2 * factorial(n - 1)}.`],
        };
      case 'apart':
        return {
          prompt: `${n} people stand in a row. How many arrangements have two particular people, Ann and Ben, NOT standing next to each other?`,
          answer: factorial(n) - 2 * factorial(n - 1),
          strategy: [...PERM_STRATEGY, 'To count "not", subtract the unwanted arrangements from all of them.'],
          steps: [`All arrangements: ${n}! = ${factorial(n)}.`, `Arrangements with Ann and Ben together: 2·${n - 1}! = ${2 * factorial(n - 1)}.`, `${factorial(n)} − ${2 * factorial(n - 1)} = ${factorial(n) - 2 * factorial(n - 1)}.`],
        };
      case 'circular':
        return { prompt: `In how many ways can ${n} people sit around a round table, if two seatings that differ only by a rotation are the same?`, answer: factorial(n - 1), strategy: PERM_STRATEGY, steps: [`Fix one person's seat to remove the rotations, then arrange the other ${n - 1}: ${n - 1}! = ${factorial(n - 1)}.`] };
      case 'word': {
        const counts = letterCounts(word);
        const answer = counts.reduce((value, count) => value / factorial(count), factorial(word.length));
        const repeated = counts.filter((count) => count > 1);
        return {
          prompt: `How many distinct arrangements are there of the letters of the word ${word}?`,
          answer: Math.round(answer),
          strategy: PERM_STRATEGY,
          steps: [
            `${word} has ${word.length} letters, so ${word.length}! = ${factorial(word.length)} orderings if all letters were different.`,
            `Letters that repeat (${repeated.map((count) => `${count} copies`).join(' and ')}) can be swapped among themselves without changing the word.`,
            `Divide by ${repeated.map((count) => `${count}!`).join(' · ')}: ${factorial(word.length)} ÷ ${repeated.reduce((product, count) => product * factorial(count), 1)} = ${Math.round(answer)}.`,
          ],
        };
      }
    }
  },
});

// --- Combinations -------------------------------------------------------------------------------------------------

type CombKind = 'choose' | 'mixed' | 'atLeastOne' | 'aces';

interface CombMeta extends Record<string, unknown> {
  kind: CombKind;
  n: number;
  r: number;
  a: number;
  b: number;
}

const COMB_STRATEGY = [
  'When order does not matter, the number of ways to choose r objects from n is C(n, r) = n!/(r!(n − r)!).',
  'If the choice has parts (some men and some women), count each part with C and multiply by the product rule.',
  'For "at least one", count all choices and subtract the choices with none.',
];

const combinationsGenerator = integerGenerator<CombMeta>({
  id: 'combinations',
  label: 'Combinations and Selections',
  description: 'Count unordered selections: committees, mixed groups, "at least one", and card hands.',
  makeMeta(level, rng) {
    const kind = randomChoice<CombKind>(rng, level === 'easy' ? ['choose'] : level === 'medium' ? ['mixed'] : ['atLeastOne', 'aces']);
    switch (kind) {
      case 'choose':
        return { kind, n: randomInt(rng, 6, 12), r: randomInt(rng, 2, 4), a: 0, b: 0 };
      case 'mixed':
        return { kind, n: randomInt(rng, 4, 8), r: randomInt(rng, 5, 8), a: randomInt(rng, 1, 3), b: randomInt(rng, 1, 3) };
      case 'atLeastOne':
        return { kind, n: randomInt(rng, 9, 14), r: randomInt(rng, 3, 5), a: randomInt(rng, 2, 4), b: 0 };
      case 'aces':
        return { kind, n: 52, r: 5, a: randomInt(rng, 1, 3), b: 0 };
    }
  },
  build({ kind, n, r, a, b }) {
    switch (kind) {
      case 'choose':
        return { prompt: `A teacher picks ${r} students from a group of ${n} to form a team. How many different teams are possible?`, answer: combinations(n, r), strategy: COMB_STRATEGY, steps: [`C(${n}, ${r}) = ${n}!/(${r}!·${n - r}!).`, `= ${Array.from({ length: r }, (_, i) => n - i).join(' · ')} ÷ ${factorial(r)} = ${combinations(n, r)}.`] };
      case 'mixed': {
        // n men and r women; choose a men and b women.
        const answer = combinations(n, a) * combinations(r, b);
        return {
          prompt: `A committee is formed from ${n} men and ${r} women. It must have exactly ${a} ${a === 1 ? 'man' : 'men'} and ${b} ${b === 1 ? 'woman' : 'women'}. How many committees are possible?`,
          answer,
          strategy: COMB_STRATEGY,
          steps: [`Men: C(${n}, ${a}) = ${combinations(n, a)}.`, `Women: C(${r}, ${b}) = ${combinations(r, b)}.`, `Independent choices multiply: ${combinations(n, a)} · ${combinations(r, b)} = ${answer}.`],
        };
      }
      case 'atLeastOne': {
        const answer = combinations(n, r) - combinations(n - a, r);
        return {
          prompt: `A committee of ${r} is chosen from ${n} people, ${a} of whom are managers. How many committees include at least one manager?`,
          answer,
          strategy: COMB_STRATEGY,
          steps: [`All committees: C(${n}, ${r}) = ${combinations(n, r)}.`, `Committees with no manager use only the ${n - a} others: C(${n - a}, ${r}) = ${combinations(n - a, r)}.`, `${combinations(n, r)} − ${combinations(n - a, r)} = ${answer}.`],
        };
      }
      case 'aces': {
        const answer = combinations(4, a) * combinations(48, 5 - a);
        return {
          prompt: `How many 5-card hands from a standard 52-card deck contain exactly ${a} ${a === 1 ? 'ace' : 'aces'}?`,
          answer,
          strategy: COMB_STRATEGY,
          steps: [`Choose which aces: C(4, ${a}) = ${combinations(4, a)}.`, `Choose the other ${5 - a} cards from the 48 non-aces: C(48, ${5 - a}) = ${combinations(48, 5 - a)}.`, `${combinations(4, a)} · ${combinations(48, 5 - a)} = ${answer}.`],
        };
      }
    }
  },
});

// --- Pigeonhole principle ---------------------------------------------------------------------------------------------

type PigeonKind = 'box' | 'draw' | 'sumPair' | 'divisor';

interface PigeonMeta extends Record<string, unknown> {
  kind: PigeonKind;
  n: number;
  k: number;
}

const PIGEON_STRATEGY = [
  'Pigeonhole principle: if N objects go into k boxes, some box holds at least ⌈N/k⌉ objects.',
  'To guarantee r objects in one box you need k(r − 1) + 1 objects: that is one more than the most you can have without any box reaching r.',
  'For other problems, decide what the "boxes" are, then work out how many objects you can pick without a collision.',
];

const pigeonhole = integerGenerator<PigeonMeta>({
  id: 'pigeonhole',
  label: 'The Pigeonhole Principle',
  description: 'Find the minimum count that guarantees a repeat, or the number that must share a box.',
  makeMeta(level, rng) {
    const kind = randomChoice<PigeonKind>(rng, level === 'easy' ? ['box'] : level === 'medium' ? ['draw'] : ['sumPair', 'divisor']);
    switch (kind) {
      case 'box': {
        const k = randomChoice(rng, [5, 7, 12, 26]);
        let n = randomInt(rng, 2 * k + 1, 6 * k);
        if (n % k === 0) n += 1;
        return { kind, n, k };
      }
      case 'draw':
        return { kind, n: randomInt(rng, 3, 5), k: randomInt(rng, 2, 6) };
      default:
        return { kind, n: randomInt(rng, 4, 12), k: 0 };
    }
  },
  build({ kind, n, k }) {
    switch (kind) {
      case 'box': {
        const answer = Math.ceil(n / k);
        return {
          prompt: `${n} people each choose one of ${k} colors. What is the largest number of people that is guaranteed to have chosen the same color?`,
          answer,
          strategy: PIGEON_STRATEGY,
          steps: [`${n} objects in ${k} boxes: some box has at least ⌈${n}/${k}⌉.`, `${n}/${k} = ${(n / k).toFixed(2)}, which rounds up to ${answer}.`],
        };
      }
      case 'draw': {
        const answer = k * (n - 1) + 1;
        return {
          prompt: `A drawer holds many socks in ${k} different colors. What is the fewest socks you must take out, without looking, to be sure of having ${n} of the same color?`,
          answer,
          strategy: PIGEON_STRATEGY,
          steps: [`The worst case takes ${n - 1} of each of the ${k} colors, which is ${k}·${n - 1} = ${k * (n - 1)} socks with no color reaching ${n}.`, `One more sock must reach ${n}: ${k * (n - 1)} + 1 = ${answer}.`],
        };
      }
      case 'sumPair':
        return {
          prompt: `You choose integers from 1 to ${2 * n}. What is the fewest you must choose to be sure two of them add up to ${2 * n + 1}?`,
          answer: n + 1,
          strategy: PIGEON_STRATEGY,
          steps: [`Pair up the numbers that add to ${2 * n + 1}: ${[1, 2, 3].map((i) => `(${i}, ${2 * n + 1 - i})`).join(', ')}, …, giving ${n} pairs (the boxes).`, `You can choose one number from each pair, ${n} numbers, with no two adding to ${2 * n + 1}.`, `The next choice must complete a pair: ${n} + 1 = ${n + 1}.`],
        };
      case 'divisor':
        return {
          prompt: `You choose integers from 1 to ${2 * n}. What is the fewest you must choose to be sure that one of them divides another?`,
          answer: n + 1,
          strategy: PIGEON_STRATEGY,
          steps: [
            `Write each number as 2^j times an odd number. There are ${n} odd numbers from 1 to ${2 * n - 1}, and these are the boxes.`,
            `Choosing ${n} numbers can avoid a divisor pair, for example ${n + 1} to ${2 * n}.`,
            `With ${n + 1} numbers, two share the same odd part, and the smaller of those two divides the larger. So ${n + 1}.`,
          ],
        };
    }
  },
});

// --- Binomial coefficients -----------------------------------------------------------------------------------------------

type BinomKind = 'pascal' | 'coefficient' | 'identity' | 'row';

interface BinomMeta extends Record<string, unknown> {
  kind: BinomKind;
  n: number;
  k: number;
  c: number;
}

const BINOM_STRATEGY = [
  'The binomial theorem: (x + y)ⁿ = Σ C(n, k) xᵏ yⁿ⁻ᵏ. The coefficient of xᵏ yⁿ⁻ᵏ is C(n, k), and constants in the terms multiply it.',
  "Pascal's rule: C(n, k) = C(n − 1, k − 1) + C(n − 1, k). Each entry of Pascal's triangle is the sum of the two above it.",
  'Setting x and y to numbers gives identities, such as Σ C(n, k) = 2ⁿ (take x = y = 1) and Σ C(n, k)·2ᵏ = 3ⁿ (take x = 2, y = 1).',
];

const binomial = integerGenerator<BinomMeta>({
  id: 'binomial',
  label: 'Binomial Coefficients',
  description: "Find coefficients in a binomial expansion, use Pascal's rule, and evaluate sums of binomial coefficients.",
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'pascal', n: randomInt(rng, 5, 10), k: randomInt(rng, 2, 4), c: 0 };
    if (level === 'medium') return { kind: 'coefficient', n: randomInt(rng, 4, 8), k: randomInt(rng, 1, 3), c: randomInt(rng, 2, 3) };
    const kind = randomChoice<BinomKind>(rng, ['identity', 'row']);
    return kind === 'identity' ? { kind, n: randomInt(rng, 6, 12), k: randomInt(rng, 3, 5), c: 0 } : { kind, n: randomInt(rng, 4, 9), k: 0, c: randomInt(rng, 0, 1) };
  },
  build({ kind, n, k, c }) {
    switch (kind) {
      case 'pascal':
        return { prompt: `What is the entry C(${n}, ${k}) in row ${n} of Pascal's triangle?`, answer: combinations(n, k), strategy: BINOM_STRATEGY, steps: [`C(${n}, ${k}) = ${Array.from({ length: k }, (_, i) => n - i).join(' · ')} ÷ ${factorial(k)} = ${combinations(n, k)}.`] };
      case 'coefficient': {
        const answer = combinations(n, k) * c ** k;
        return {
          prompt: `Find the coefficient of x^${k} y^${n - k} in the expansion of (${c}x + y)^${n}.`,
          answer,
          strategy: BINOM_STRATEGY,
          steps: [`The term is C(${n}, ${k})·(${c}x)^${k}·y^${n - k}.`, `The coefficient is C(${n}, ${k})·${c}^${k} = ${combinations(n, k)} · ${c ** k} = ${answer}.`],
        };
      }
      case 'identity': {
        const a = combinations(n, k);
        const b = combinations(n, k + 1);
        return {
          prompt: `Given C(${n}, ${k}) = ${a} and C(${n}, ${k + 1}) = ${b}, use Pascal's rule to find C(${n + 1}, ${k + 1}).`,
          answer: a + b,
          strategy: BINOM_STRATEGY,
          steps: [`Pascal's rule: C(${n + 1}, ${k + 1}) = C(${n}, ${k}) + C(${n}, ${k + 1}).`, `${a} + ${b} = ${a + b}.`],
        };
      }
      case 'row':
        return c === 0
          ? { prompt: `Find the sum C(${n}, 0) + C(${n}, 1) + … + C(${n}, ${n}), which is also the number of subsets of an ${n}-element set.`, answer: 2 ** n, strategy: BINOM_STRATEGY, steps: [`Set x = y = 1 in the binomial theorem: (1 + 1)^${n} = Σ C(${n}, k).`, `2^${n} = ${2 ** n}.`] }
          : { prompt: `Find the sum of C(${n}, k)·2^k for k = 0 to ${n}.`, answer: 3 ** n, strategy: BINOM_STRATEGY, steps: [`Set x = 2 and y = 1 in the binomial theorem: (2 + 1)^${n} = Σ C(${n}, k) 2^k.`, `3^${n} = ${3 ** n}.`] };
    }
  },
});

// --- Inclusion–exclusion ---------------------------------------------------------------------------------------------------------

interface InclusionMeta extends Record<string, unknown> {
  kind: 'union' | 'none' | 'divisible2' | 'divisible3' | 'neither3';
  total: number;
  a: number;
  b: number;
  c: number;
  ab: number;
}

const INCLUSION_STRATEGY = [
  'Inclusion–exclusion: |A ∪ B| = |A| + |B| − |A ∩ B|, because the overlap was counted twice.',
  'For three sets: |A ∪ B ∪ C| = |A| + |B| + |C| − |A ∩ B| − |A ∩ C| − |B ∩ C| + |A ∩ B ∩ C|.',
  'The number of integers from 1 to N divisible by d is ⌊N/d⌋. Divisible by both a and b means divisible by lcm(a, b).',
  'To count elements in none of the sets, subtract the union from the total.',
];

function divisibleCount(total: number, divisors: readonly number[]): number {
  let count = 0;
  for (let n = 1; n <= total; n++) if (divisors.some((d) => n % d === 0)) count++;
  return count;
}

const inclusionExclusion = integerGenerator<InclusionMeta>({
  id: 'inclusionExclusion',
  label: 'Inclusion–Exclusion',
  description: 'Count elements of unions of overlapping sets, including integers divisible by at least one of several numbers.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const a = randomInt(rng, 12, 30);
      const b = randomInt(rng, 12, 30);
      const ab = randomInt(rng, 2, Math.min(a, b) - 4);
      const union = a + b - ab;
      return { kind: randomChoice(rng, ['union', 'none'] as const), total: union + randomInt(rng, 3, 15), a, b, c: 0, ab };
    }
    if (level === 'medium') {
      const [a, b] = randomChoice(rng, [[2, 3], [2, 5], [3, 4], [3, 5], [4, 6], [2, 7], [3, 7], [4, 5], [6, 8]]);
      return { kind: 'divisible2', total: randomInt(rng, 5, 20) * 10, a, b, c: 0, ab: 0 };
    }
    const [a, b, c] = randomChoice(rng, [[2, 3, 5], [2, 3, 7], [3, 5, 7], [2, 5, 7], [2, 3, 4], [2, 4, 5], [3, 4, 6]]);
    return { kind: randomChoice(rng, ['divisible3', 'neither3'] as const), total: randomInt(rng, 6, 20) * 10, a, b, c, ab: 0 };
  },
  build({ kind, total, a, b, c, ab }) {
    switch (kind) {
      case 'union':
      case 'none': {
        const union = a + b - ab;
        const answer = kind === 'union' ? union : total - union;
        return {
          prompt:
            kind === 'union'
              ? `In a class, ${a} students play soccer, ${b} play basketball and ${ab} play both. How many students play at least one of the two sports?`
              : `In a class of ${total} students, ${a} play soccer, ${b} play basketball and ${ab} play both. How many play neither?`,
          answer,
          strategy: INCLUSION_STRATEGY,
          steps: [`At least one: ${a} + ${b} − ${ab} = ${union}.`, ...(kind === 'none' ? [`Neither: ${total} − ${union} = ${answer}.`] : [])],
        };
      }
      case 'divisible2': {
        const l = lcm(a, b);
        const answer = Math.floor(total / a) + Math.floor(total / b) - Math.floor(total / l);
        return {
          prompt: `How many integers from 1 to ${total} are divisible by ${a} or ${b}?`,
          answer,
          strategy: INCLUSION_STRATEGY,
          steps: [`Divisible by ${a}: ⌊${total}/${a}⌋ = ${Math.floor(total / a)}. Divisible by ${b}: ⌊${total}/${b}⌋ = ${Math.floor(total / b)}.`, `Both means divisible by lcm(${a}, ${b}) = ${l}: ⌊${total}/${l}⌋ = ${Math.floor(total / l)}.`, `${Math.floor(total / a)} + ${Math.floor(total / b)} − ${Math.floor(total / l)} = ${answer}.`],
        };
      }
      default: {
        const f = (d: number): number => Math.floor(total / d);
        const [lab, lac, lbc, labc] = [lcm(a, b), lcm(a, c), lcm(b, c), lcm(lcm(a, b), c)];
        const union = f(a) + f(b) + f(c) - f(lab) - f(lac) - f(lbc) + f(labc);
        const answer = kind === 'divisible3' ? union : total - union;
        return {
          prompt: kind === 'divisible3' ? `How many integers from 1 to ${total} are divisible by ${a}, ${b} or ${c}?` : `How many integers from 1 to ${total} are divisible by none of ${a}, ${b} and ${c}?`,
          answer,
          strategy: INCLUSION_STRATEGY,
          steps: [
            `Singles: ⌊${total}/${a}⌋ + ⌊${total}/${b}⌋ + ⌊${total}/${c}⌋ = ${f(a)} + ${f(b)} + ${f(c)} = ${f(a) + f(b) + f(c)}.`,
            `Pairs (use lcms ${lab}, ${lac}, ${lbc}): ${f(lab)} + ${f(lac)} + ${f(lbc)} = ${f(lab) + f(lac) + f(lbc)}.`,
            `All three (lcm ${labc}): ${f(labc)}.`,
            `Union = ${f(a) + f(b) + f(c)} − ${f(lab) + f(lac) + f(lbc)} + ${f(labc)} = ${union}.`,
            ...(kind === 'neither3' ? [`None: ${total} − ${union} = ${answer}.`] : []),
          ],
        };
      }
    }
  },
});

// --- Stars and bars ------------------------------------------------------------------------------------------------------------------

type BarsKind = 'nonnegative' | 'positive' | 'minimums';

interface BarsMeta extends Record<string, unknown> {
  kind: BarsKind;
  n: number;
  k: number;
  /** Lower bounds on the first few variables, for 'minimums'. */
  mins: number[];
}

const BARS_STRATEGY = [
  'Stars and bars: the number of ways to write n as x₁ + … + x_k with every xᵢ ≥ 0 is C(n + k − 1, k − 1). Think of n stars separated by k − 1 bars.',
  'If every xᵢ must be at least 1, first give each variable 1, leaving n − k to distribute freely: C(n − 1, k − 1).',
  'If xᵢ ≥ mᵢ, subtract the minimums from n first, then count nonnegative solutions of what is left.',
];

const starsAndBars = integerGenerator<BarsMeta>({
  id: 'starsAndBars',
  label: 'Stars and Bars',
  description: 'Count the ways to distribute identical items, or solve x₁ + … + x_k = n in integers.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'nonnegative', n: randomInt(rng, 3, 8), k: randomInt(rng, 2, 4), mins: [] };
    if (level === 'medium') return { kind: 'positive', n: randomInt(rng, 8, 14), k: randomInt(rng, 3, 5), mins: [] };
    const k = randomInt(rng, 3, 4);
    const mins = Array.from({ length: k }, () => randomInt(rng, 0, 3));
    if (!mins.some((m) => m > 0)) mins[0] = 2;
    return { kind: 'minimums', n: mins.reduce((s, m) => s + m, 0) + randomInt(rng, 4, 8), k, mins };
  },
  build({ kind, n, k, mins }) {
    switch (kind) {
      case 'nonnegative': {
        const answer = combinations(n + k - 1, k - 1);
        return {
          prompt: `How many solutions in nonnegative integers does x₁ + x₂${k >= 3 ? ' + x₃' : ''}${k >= 4 ? ' + x₄' : ''} = ${n} have?`,
          answer,
          strategy: BARS_STRATEGY,
          steps: [`${n} stars and ${k - 1} bars make ${n + k - 1} positions, and we choose where the bars go.`, `C(${n + k - 1}, ${k - 1}) = ${answer}.`],
        };
      }
      case 'positive': {
        const answer = combinations(n - 1, k - 1);
        return {
          prompt: `In how many ways can ${n} identical cookies be given to ${k} children, if every child gets at least one cookie?`,
          answer,
          strategy: BARS_STRATEGY,
          steps: [`Give each child one cookie first, leaving ${n - k} to hand out freely among ${k} children.`, `C(${n - k} + ${k} − 1, ${k} − 1) = C(${n - 1}, ${k - 1}) = ${answer}.`],
        };
      }
      case 'minimums': {
        const left = n - mins.reduce((s, m) => s + m, 0);
        const answer = combinations(left + k - 1, k - 1);
        const conditions = mins.map((m, i) => (m > 0 ? `x${'₀₁₂₃₄₅₆₇₈₉'[i + 1]} ≥ ${m}` : '')).filter(Boolean).join(', ');
        return {
          prompt: `How many integer solutions does ${Array.from({ length: k }, (_, i) => `x${'₀₁₂₃₄₅₆₇₈₉'[i + 1]}`).join(' + ')} = ${n} have, where ${conditions}${mins.some((m) => m === 0) ? ' and the other variables are at least 0' : ''}?`,
          answer,
          strategy: BARS_STRATEGY,
          steps: [`Subtract the minimums (${mins.join(' + ')} = ${mins.reduce((s, m) => s + m, 0)}) from ${n}, leaving ${left} to distribute freely.`, `C(${left} + ${k} − 1, ${k} − 1) = C(${left + k - 1}, ${k - 1}) = ${answer}.`],
        };
      }
    }
  },
});

export const generators: ProblemGeneratorModule[] = [productSumRule, permutationsGenerator, combinationsGenerator, pigeonhole, binomial, inclusionExclusion, starsAndBars];

// Exposed for tests.
export const _internal = { divisibleCount, letterCounts, WORDS };
