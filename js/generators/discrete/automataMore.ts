// Discrete Mathematics, chapter 13 (continued): which languages are regular, closure properties, what can be
// decided by an algorithm, and minimizing a DFA.
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';
import { makeCuratedGenerator } from './curated.ts';
import type { CuratedCase } from './curated.ts';

const TOPIC = 'automata';

// --- Is the language regular? -----------------------------------------------------------------------------------------------------------

export const REGULAR_CASES: CuratedCase[] = [
  { tier: 'easy', text: 'all binary strings that end in 01', answer: 'Yes', why: 'A DFA only needs to remember the last two symbols read, which takes finitely many states. The regular expression is (0 ∪ 1)*01.' },
  { tier: 'easy', text: 'all strings over {a, b} that contain an even number of a’s', answer: 'Yes', why: 'A two-state DFA that tracks whether the number of a’s so far is even or odd accepts it.' },
  { tier: 'easy', text: 'all binary strings of length at most 5', answer: 'Yes', why: 'Every finite language is regular: list the finitely many strings as a union of single strings.' },
  { tier: 'easy', text: 'the strings aⁿbⁿ for n ≥ 0 (n a’s followed by n b’s)', answer: 'No', why: 'A DFA would have to count the a’s to compare with the b’s, which needs unbounded memory. By the pumping lemma, pumping the a’s gives a string with more a’s than b’s.' },
  { tier: 'medium', text: 'all binary strings that contain the substring 101', answer: 'Yes', why: 'A DFA tracks how much of 101 has just been matched (four states), and stays in an accepting state once it is found.' },
  { tier: 'medium', text: 'all strings over {a, b} whose length is divisible by 3', answer: 'Yes', why: 'A three-state DFA that counts the length mod 3 accepts it.' },
  { tier: 'medium', text: 'all binary strings that read as a multiple of 3 in binary', answer: 'Yes', why: 'A DFA with states 0, 1 and 2 tracks the value mod 3: reading bit b changes the value v to 2v + b mod 3.' },
  { tier: 'medium', text: 'all binary palindromes', answer: 'No', why: 'To check that the second half mirrors the first, a machine would need to remember the entire first half, which needs unboundedly many states. The pumping lemma proves it is not regular.' },
  { tier: 'medium', text: 'all strings of balanced parentheses', answer: 'No', why: 'Matching parentheses requires counting the unmatched open parentheses, which can be arbitrarily large. The language is context-free but not regular.' },
  { tier: 'medium', text: 'all binary strings with the same number of 0s as 1s', answer: 'No', why: 'A DFA would need to track the difference between the numbers of 0s and 1s, which is unbounded. Pumping 0s in the first block gives a string with more 0s than 1s.' },
  { tier: 'hard', text: 'all strings over {a, b} in which the number of a’s is a multiple of 3 and the number of b’s is even', answer: 'Yes', why: 'Track the number of a’s mod 3 and the number of b’s mod 2 together: a DFA with 3 · 2 = 6 states.' },
  { tier: 'hard', text: 'all strings of the form aⁿbᵐ with n, m ≥ 0 (a’s followed by b’s)', answer: 'Yes', why: 'The language is described by the regular expression a*b*, with no comparison of n and m.' },
  { tier: 'hard', text: 'all binary strings with at most two occurrences of the substring 01', answer: 'Yes', why: 'A DFA only has to count occurrences up to 3 (and remember the last symbol), so finitely many states suffice.' },
  { tier: 'hard', text: 'the strings aⁿ in which n is a perfect square', answer: 'No', why: 'The gaps between consecutive squares keep growing, but a DFA’s accepted lengths must eventually be periodic. The pumping lemma proves the language is not regular.' },
  { tier: 'hard', text: 'all strings of the form ww, where w is any binary string', answer: 'No', why: 'To check that the second half repeats the first half, the machine would need to remember all of w. The pumping lemma shows the language is not regular.' },
  { tier: 'hard', text: 'the strings aⁿbⁿcⁿ for n ≥ 0', answer: 'No', why: 'Even aⁿbⁿ is not regular, and the pumping lemma applies in the same way here: pumping the a’s breaks the equal counts.' },
  { tier: 'hard', text: 'all binary strings in which the number of 1s is greater than the number of 0s', answer: 'No', why: 'Comparing two unbounded counts needs unbounded memory. Pumping a block of 1s or 0s breaks the inequality in one direction.' },
];

const regularLanguages = makeCuratedGenerator({
  topic: TOPIC,
  id: 'regularLanguages',
  label: 'Is the Language Regular?',
  description: 'Decide whether a language is regular, using finite-memory and pumping-lemma reasoning.',
  cases: REGULAR_CASES,
  prompt: (text) => `Is the language of ${text} regular?`,
  strategy: ['A language is regular when some DFA accepts it: the machine can only remember a bounded amount of information. Languages that need to count something without a bound (matching a’s with b’s, comparing two counts, remembering half of the string) are not regular.', 'The pumping lemma proves non-regularity: for a regular language there is a length p such that every string of length at least p can be split as xyz with |xy| ≤ p and y non-empty so that xyᵏz stays in the language for every k. Show that for some string no split survives pumping.'],
  conclusion: (answer) => (answer === 'Yes' ? 'So the language is regular. Yes.' : 'So the language is not regular. No.'),
});

// --- Closure properties ------------------------------------------------------------------------------------------------------------------

export const CLOSURE_CASES: CuratedCase[] = [
  { tier: 'easy', text: 'the union L₁ ∪ L₂', answer: 'Yes', why: 'Regular languages are closed under union: combine the two machines (or the two regular expressions with ∪).' },
  { tier: 'easy', text: 'the concatenation L₁L₂', answer: 'Yes', why: 'Regular languages are closed under concatenation: the regular expression R₁R₂ describes it.' },
  { tier: 'easy', text: 'the Kleene star L₁*', answer: 'Yes', why: 'Regular languages are closed under star: if R₁ describes L₁, then R₁* describes L₁*.' },
  { tier: 'easy', text: 'any language that is a subset of L₁', answer: 'No', why: 'A subset of a regular language need not be regular. For example, {aⁿbⁿ} is a subset of the regular language a*b*, but it is not regular.' },
  { tier: 'medium', text: 'the complement of L₁ (all strings not in L₁)', answer: 'Yes', why: 'Take a DFA for L₁ and swap its accepting and non-accepting states.' },
  { tier: 'medium', text: 'the intersection L₁ ∩ L₂', answer: 'Yes', why: 'By De Morgan’s law, L₁ ∩ L₂ is the complement of the union of the complements, and regular languages are closed under all three operations. A product construction also works.' },
  { tier: 'medium', text: 'the reversal of L₁ (every string written backwards)', answer: 'Yes', why: 'Reverse the arrows of an NFA for L₁ and swap the start and accepting states.' },
  { tier: 'medium', text: 'the difference L₁ − L₂', answer: 'Yes', why: 'L₁ − L₂ = L₁ ∩ (the complement of L₂), a combination of closed operations.' },
  { tier: 'medium', text: 'any language that contains L₁ as a subset', answer: 'No', why: 'A language containing L₁ can be anything: Σ* is regular and contains every language over Σ, including non-regular ones such as {aⁿbⁿ}.' },
  { tier: 'hard', text: 'the union of infinitely many regular languages L₁, L₂, L₃, …', answer: 'No', why: 'Closure holds only for finitely many unions. Every single string is a regular language, but the union of one such language for each string aⁿbⁿ is the language {aⁿbⁿ}, which is not regular.' },
  { tier: 'hard', text: 'the set of strings in L₁ whose length is even', answer: 'Yes', why: 'The strings of even length form a regular language, and the set in question is its intersection with L₁.' },
  { tier: 'hard', text: 'the set of strings obtained by deleting the first symbol of every string in L₁', answer: 'Yes', why: 'Run the DFA for L₁ from every state reachable by one symbol from the start, as an NFA with several start states.' },
];

const closureProperties = makeCuratedGenerator({
  topic: TOPIC,
  id: 'closureProperties',
  label: 'Closure Properties of Regular Languages',
  description: 'Decide whether combining regular languages in a given way is guaranteed to give a regular language.',
  cases: CLOSURE_CASES,
  prompt: (text) => `L₁ and L₂ are regular languages. Is ${text} guaranteed to be regular?`,
  strategy: ['Regular languages are closed under union, intersection, complement, difference, concatenation, Kleene star and reversal: applying these operations to regular languages always gives a regular language. Closure is for finitely many operations.', 'Subsets and supersets of a regular language need not be regular, and an infinite union of regular languages need not be regular.'],
  conclusion: (answer) => (answer === 'Yes' ? 'So the result is always regular. Yes.' : 'So the result need not be regular. No.'),
});

// --- Decidability ------------------------------------------------------------------------------------------------------------------------

export const DECIDABILITY_CASES: CuratedCase[] = [
  { tier: 'easy', text: 'whether a given string is accepted by a given DFA', answer: 'Yes', why: 'Simulate the DFA on the string; it halts after reading the last symbol.' },
  { tier: 'easy', text: 'whether a given integer is even', answer: 'Yes', why: 'Look at its last bit or divide by 2.' },
  { tier: 'easy', text: 'whether a given string is generated by a given context-free grammar', answer: 'Yes', why: 'Parsing algorithms such as CYK decide membership in finite time.' },
  { tier: 'easy', text: 'whether a given program halts on a given input (the halting problem)', answer: 'No', why: 'Turing proved that no algorithm can solve the halting problem for all programs: a program that did could be made to contradict its own prediction.' },
  { tier: 'medium', text: 'whether a given DFA accepts at least one string', answer: 'Yes', why: 'Check whether an accepting state is reachable from the start state, using a graph search.' },
  { tier: 'medium', text: 'whether two given DFAs accept the same language', answer: 'Yes', why: 'Minimize both machines and compare them, or search the product machine for a state that accepts for exactly one of them.' },
  { tier: 'medium', text: 'whether a given Turing machine halts within 1000 steps on a given input', answer: 'Yes', why: 'Simulate it for 1000 steps. The bound makes the simulation finite.' },
  { tier: 'medium', text: 'whether a given Turing machine halts on a given input', answer: 'No', why: 'This is the halting problem, which is undecidable.' },
  { tier: 'medium', text: 'whether two given Turing machines accept the same language', answer: 'No', why: 'This equivalence problem is undecidable, as follows from the halting problem (and Rice’s theorem).' },
  { tier: 'medium', text: 'whether a given program prints “hello” on some input', answer: 'No', why: 'Rice’s theorem: any non-trivial question about what a program does (its behavior, as opposed to its text) is undecidable.' },
  { tier: 'hard', text: 'whether a given graph has a Hamilton circuit', answer: 'Yes', why: 'Try all orderings of the vertices. That takes a long time (no fast algorithm is known), but it always halts, so the problem is decidable.' },
  { tier: 'hard', text: 'whether a given context-free grammar generates at least one string', answer: 'Yes', why: 'Compute the set of nonterminals that can produce a terminal string, and check whether the start symbol is among them.' },
  { tier: 'hard', text: 'whether a given program halts on every input', answer: 'No', why: 'This question about a program’s behavior is undecidable, again by reduction from the halting problem.' },
  { tier: 'hard', text: 'whether a given context-free grammar is ambiguous', answer: 'No', why: 'Ambiguity of context-free grammars is undecidable.' },
  { tier: 'hard', text: 'whether a polynomial equation with integer coefficients in several variables has an integer solution (Hilbert’s tenth problem)', answer: 'No', why: 'Matiyasevich (1970) proved this undecidable, building on work by Davis, Putnam and Robinson.' },
  { tier: 'hard', text: 'whether a given regular expression matches a given string', answer: 'Yes', why: 'Convert the expression to an NFA or DFA and simulate it on the string.' },
];

const decidability = makeCuratedGenerator({
  topic: TOPIC,
  id: 'decidability',
  label: 'Decidable or Undecidable?',
  description: 'Say whether an algorithm exists that always halts with the correct answer for a given decision problem.',
  cases: DECIDABILITY_CASES,
  prompt: (text) => `Is there an algorithm that always halts with the correct answer to the question: ${text}?`,
  strategy: ['A problem is decidable if some algorithm halts on every input with the right yes/no answer, however long it takes. The halting problem is undecidable, and so are most questions about what an arbitrary program does (Rice’s theorem).', 'Questions about DFAs, regular expressions and context-free grammars (membership, emptiness, equivalence for DFAs) are decidable. Questions about arbitrary Turing machines are usually not, unless the computation is bounded.'],
  conclusion: (answer) => (answer === 'Yes' ? 'So the problem is decidable. Yes.' : 'So the problem is undecidable. No.'),
});

// --- Minimizing a DFA --------------------------------------------------------------------------------------------------------------------

export interface Dfa {
  /** delta[state][symbol] */
  delta: number[][];
  accept: boolean[];
}

export function reachableFrom(dfa: Dfa, start = 0): number[] {
  const seen = new Set<number>([start]);
  const queue = [start];
  while (queue.length) {
    const s = queue.shift() as number;
    for (const t of dfa.delta[s]) if (!seen.has(t)) { seen.add(t); queue.push(t); }
  }
  return [...seen].sort((a, b) => a - b);
}

/** Moore's partition refinement: the class of every reachable state, as numbers. */
export function equivalenceClasses(dfa: Dfa): Map<number, number> {
  const states = reachableFrom(dfa);
  let cls = new Map(states.map((s) => [s, dfa.accept[s] ? 1 : 0]));
  for (;;) {
    const signatures = new Map<string, number>();
    const next = new Map<number, number>();
    for (const s of states) {
      const key = [cls.get(s), ...dfa.delta[s].map((t) => cls.get(t))].join(',');
      if (!signatures.has(key)) signatures.set(key, signatures.size);
      next.set(s, signatures.get(key) as number);
    }
    if (new Set(next.values()).size === new Set(cls.values()).size) return next;
    cls = next;
  }
}

function randomDfa(rng: Rng, kind: 'unreachable' | 'blowup'): Dfa & { copies: Array<[number, number]> } {
  if (kind === 'unreachable') {
    const n = randomInt(rng, 5, 7);
    const core = randomInt(rng, 3, n - 1);
    const delta = Array.from({ length: n }, (_, s) => [0, 1].map(() => (s < core ? randomInt(rng, 0, core - 1) : randomInt(rng, 0, n - 1))));
    const accept = Array.from({ length: n }, () => rng() < 0.4);
    if (!accept.some(Boolean)) accept[randomInt(rng, 0, n - 1)] = true;
    return { delta, accept, copies: [] };
  }
  const k = randomInt(rng, 3, 4);
  const base = Array.from({ length: k }, () => [0, 1].map(() => randomInt(rng, 0, k - 1)));
  const baseAccept = Array.from({ length: k }, () => rng() < 0.45);
  if (!baseAccept.some(Boolean)) baseAccept[randomInt(rng, 0, k - 1)] = true;
  const extra = randomInt(rng, 2, 3);
  const n = k + extra;
  const copyOf = Array.from({ length: extra }, () => randomInt(rng, 0, k - 1));
  const accept = [...baseAccept, ...copyOf.map((c) => baseAccept[c])];
  // A copy of state s has the same transitions as s; transitions are then redirected at random between a state and its copies.
  const delta = [...base.map((row) => row.slice()), ...copyOf.map((c) => base[c].slice())];
  for (let s = 0; s < n; s++) {
    for (let a = 0; a < 2; a++) {
      const target = delta[s][a];
      const options = [target, ...copyOf.map((c, i) => (c === target ? k + i : -1)).filter((x) => x >= 0)];
      delta[s][a] = randomChoice(rng, options);
    }
  }
  return { delta, accept, copies: copyOf.map((c, i): [number, number] => [c, k + i]) };
}

const dfaText = (dfa: Dfa): string => `A DFA over {0, 1} has states ${dfa.delta.map((_, s) => s).join(', ')}, start state 0 and accepting states ${dfa.accept.map((a, s) => (a ? s : -1)).filter((s) => s >= 0).join(', ')}. Its transitions (on 0, on 1) are: ${dfa.delta.map((row, s) => `${s}: (${row[0]}, ${row[1]})`).join('; ')}.`;

interface MinMeta extends Record<string, unknown> {
  kind: 'unreachable' | 'minimal' | 'equivalent';
  delta: number[][];
  accept: boolean[];
  p: number;
  q: number;
}

const MIN_STRATEGY = [
  'A state is reachable if some string leads to it from the start state; unreachable states can be deleted. Two reachable states are equivalent if no string distinguishes them (no string leads one to an accepting state and the other to a non-accepting state).',
  'To minimize, split the states into accepting and non-accepting, then repeatedly split a group when two of its states move to different groups on some symbol. When no group splits, each group is one state of the minimal DFA.',
];

const dfaMinimization = makeGenerator<MinMeta>({
  topic: TOPIC,
  id: 'dfaMinimization',
  label: 'DFA Reachability and Minimization',
  description: 'Count unreachable states, find the number of states in the minimal equivalent DFA, or decide whether two states are equivalent.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const d = randomDfa(rng, 'unreachable');
      return { kind: 'unreachable', delta: d.delta, accept: d.accept, p: 0, q: 0 };
    }
    let d = randomDfa(rng, 'blowup');
    while (reachableFrom(d).length < 3) d = randomDfa(rng, 'blowup');
    if (level === 'medium') return { kind: 'minimal', delta: d.delta, accept: d.accept, p: 0, q: 0 };
    const reach = reachableFrom(d);
    const copyPair = d.copies.find(([a, b]) => reach.includes(a) && reach.includes(b));
    const [p, q] = copyPair && rng() < 0.5 ? copyPair : (shuffle(rng, reach).slice(0, 2) as [number, number]);
    return { kind: 'equivalent', delta: d.delta, accept: d.accept, p: Math.min(p, q), q: Math.max(p, q) };
  },
  build({ kind, delta, accept, p, q }) {
    const dfa: Dfa = { delta, accept };
    const reach = reachableFrom(dfa);
    const classes = equivalenceClasses(dfa);
    const unreachable = delta.map((_, s) => s).filter((s) => !reach.includes(s));
    const groups = [...new Set(classes.values())].map((c) => reach.filter((s) => classes.get(s) === c));
    const groupText = groups.map((g) => `{${g.join(', ')}}`).join(', ');
    if (kind === 'unreachable') {
      return {
        prompt: `${dfaText(dfa)} How many states are unreachable from the start state?`,
        answerDisplay: String(unreachable.length),
        check: integerCheckAnswer(unreachable.length),
        strategy: MIN_STRATEGY,
        steps: [`Starting at state 0 and following transitions, the reachable states are ${reach.join(', ')}.`, unreachable.length === 0 ? 'Every state is reachable, so the answer is 0.' : `The unreachable states are ${unreachable.join(', ')}, so the answer is ${unreachable.length}.`],
      };
    }
    if (kind === 'minimal') {
      return {
        prompt: `${dfaText(dfa)} How many states does the smallest DFA that accepts the same language have?`,
        answerDisplay: String(groups.length),
        check: integerCheckAnswer(groups.length),
        strategy: MIN_STRATEGY,
        steps: [`The reachable states are ${reach.join(', ')}${unreachable.length ? `; ${unreachable.join(', ')} can be deleted` : ''}.`, `Refining the partition of the reachable states until it stops changing gives the groups ${groupText}.`, `There are ${groups.length} groups, so the minimal DFA has ${groups.length} states.`],
      };
    }
    const same = classes.get(p) === classes.get(q);
    return {
      prompt: `${dfaText(dfa)} Are states ${p} and ${q} equivalent (is there no string that leads one to an accepting state and the other to a non-accepting state)?`,
      answerDisplay: same ? 'Yes' : 'No',
      check: booleanCheckAnswer(same),
      strategy: MIN_STRATEGY,
      steps: [`Refining the partition of the reachable states gives the groups ${groupText}.`, same ? `States ${p} and ${q} end up in the same group, so they are equivalent. Yes.` : `States ${p} and ${q} are in different groups, so some string distinguishes them. No.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [regularLanguages, closureProperties, decidability, dfaMinimization];
