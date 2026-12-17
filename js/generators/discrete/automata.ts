// Discrete Mathematics, chapter 13: modeling computation (finite-state automata, nondeterminism
// and the subset construction, machines with output, regular expressions, grammars and
// Turing machines).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { CheckAnswer, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'automata';

const yesNo = (value: boolean): string => (value ? 'Yes' : 'No');
const show = (s: string): string => (s === '' ? 'ε' : s);
const stateList = (states: readonly number[]): string => (states.length === 0 ? '∅' : `{${states.join(', ')}}`);
const randomString = (rng: Rng, length: number, alphabet = '01'): string => Array.from({ length }, () => alphabet[randomInt(rng, 0, alphabet.length - 1)]).join('');

/** Accepts the same string of symbols however it is spaced or punctuated. */
const stringCheck = (expected: string): CheckAnswer => (input) => typeof input === 'string' && input.replace(/[\s,"'“”]/g, '') === expected;

// --- Deterministic finite automata -----------------------------------------------------------------------------------------------

export interface Dfa {
  n: number;
  delta: number[][];
  accept: number[];
}

export function runDfa(dfa: Dfa, input: string): number[] {
  const path = [0];
  for (const ch of input) path.push(dfa.delta[path[path.length - 1]][Number(ch)]);
  return path;
}

export const dfaAccepts = (dfa: Dfa, input: string): boolean => dfa.accept.includes(runDfa(dfa, input)[input.length]);

export function reachableStates(dfa: Dfa): number[] {
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length > 0) {
    const s = queue.shift() as number;
    for (const t of dfa.delta[s]) if (!seen.has(t)) {
      seen.add(t);
      queue.push(t);
    }
  }
  return [...seen].sort((a, b) => a - b);
}

/** The length of the shortest accepted string, or null when no string is accepted. */
export function shortestAccepted(dfa: Dfa): number | null {
  const dist = new Map<number, number>([[0, 0]]);
  const queue = [0];
  while (queue.length > 0) {
    const s = queue.shift() as number;
    for (const t of dfa.delta[s]) if (!dist.has(t)) {
      dist.set(t, (dist.get(s) as number) + 1);
      queue.push(t);
    }
  }
  const lengths = dfa.accept.filter((a) => dist.has(a)).map((a) => dist.get(a) as number);
  return lengths.length === 0 ? null : Math.min(...lengths);
}

/** How many strings of the given length the DFA accepts, with the per-state counts after each symbol. */
export function countAccepted(dfa: Dfa, length: number): { total: number; rows: number[][] } {
  let counts = new Array<number>(dfa.n).fill(0);
  counts[0] = 1;
  const rows = [counts];
  for (let i = 0; i < length; i++) {
    const next = new Array<number>(dfa.n).fill(0);
    counts.forEach((c, s) => {
      for (const t of dfa.delta[s]) next[t] += c;
    });
    counts = next;
    rows.push(counts);
  }
  return { total: dfa.accept.reduce((sum, s) => sum + counts[s], 0), rows };
}

function randomDfa(rng: Rng, n: number): Dfa {
  for (let tries = 0; tries < 500; tries++) {
    const delta = Array.from({ length: n }, () => [randomInt(rng, 0, n - 1), randomInt(rng, 0, n - 1)]);
    const accept = shuffle(rng, Array.from({ length: n }, (_, i) => i)).slice(0, randomInt(rng, 1, Math.max(1, n - 2))).sort((a, b) => a - b);
    const dfa = { n, delta, accept };
    const reach = reachableStates(dfa);
    const distinctRows = new Set(delta.map((r) => r.join())).size;
    if (reach.length >= n - 1 && accept.some((a) => reach.includes(a)) && distinctRows >= Math.min(n, 3)) return dfa;
  }
  return { n: 3, delta: [[1, 0], [2, 0], [2, 2]], accept: [2] };
}

const dfaText = (dfa: Dfa): string => {
  const column = (sym: number): string => dfa.delta.map((row, s) => `${s}→${row[sym]}`).join(', ');
  return `A DFA over the alphabet {0, 1} has states ${Array.from({ length: dfa.n }, (_, i) => i).join(', ')}, start state 0 and accepting state${dfa.accept.length > 1 ? 's' : ''} ${stateList(dfa.accept)}. On input 0 it moves ${column(0)}. On input 1 it moves ${column(1)}.`;
};

const DFA_STRATEGY = [
  'A deterministic finite automaton (DFA) reads its input one symbol at a time. From the current state, the transition for that symbol gives exactly one next state. It accepts a string if it ends in an accepting state after reading the whole string.',
  'To trace a string, write down the state after each symbol, starting from the start state. The empty string is accepted exactly when the start state is accepting.',
  'To count or find strings, think of the automaton as a graph: the shortest accepted string is a shortest path from the start state to an accepting state, and the number of accepted strings of length L is found by tracking how many strings end in each state after each symbol.',
];

interface TraceMeta extends Record<string, unknown> {
  kind: 'finalState' | 'accepts';
  dfa: Dfa;
  input: string;
}

const dfaTrace = makeGenerator<TraceMeta>({
  topic: TOPIC,
  id: 'dfaTrace',
  label: 'Tracing a Finite Automaton',
  description: 'Follow a deterministic finite automaton through a string and decide the final state or whether it accepts.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'finalState', dfa: randomDfa(rng, 3), input: randomString(rng, randomInt(rng, 4, 6)) };
    const n = level === 'medium' ? 4 : randomInt(rng, 4, 5);
    const length = level === 'medium' ? randomInt(rng, 5, 7) : randomInt(rng, 8, 11);
    const dfa = randomDfa(rng, n);
    const wantYes = rng() < 0.5;
    let input = randomString(rng, length);
    for (let tries = 0; tries < 60 && dfaAccepts(dfa, input) !== wantYes; tries++) input = randomString(rng, length);
    return { kind: 'accepts', dfa, input };
  },
  build({ kind, dfa, input }) {
    const path = runDfa(dfa, input);
    const steps = [...input].map((ch, i) => `Read ${ch}: state ${path[i]} → state ${path[i + 1]}.`);
    const final = path[path.length - 1];
    if (kind === 'finalState') {
      return {
        prompt: `${dfaText(dfa)} In which state does it end after reading ${input}?`,
        answerDisplay: String(final),
        check: integerCheckAnswer(final),
        strategy: DFA_STRATEGY,
        steps: [...steps, `It ends in state ${final}.`],
      };
    }
    const accepted = dfa.accept.includes(final);
    return {
      prompt: `${dfaText(dfa)} Does it accept the string ${input}? (Yes or No)`,
      answerDisplay: yesNo(accepted),
      check: booleanCheckAnswer(accepted),
      strategy: DFA_STRATEGY,
      steps: [...steps, `It ends in state ${final}, which is ${accepted ? '' : 'not '}accepting: ${yesNo(accepted)}.`],
    };
  },
});

interface AnalysisMeta extends Record<string, unknown> {
  kind: 'reachable' | 'shortest' | 'count';
  dfa: Dfa;
  length: number;
}

const dfaAnalysis = makeGenerator<AnalysisMeta>({
  topic: TOPIC,
  id: 'dfaAnalysis',
  label: 'Analyzing a Finite Automaton',
  description: 'Count the reachable states, find the shortest accepted string, and count the accepted strings of a given length.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      for (let tries = 0; tries < 300; tries++) {
        const n = randomInt(rng, 5, 6);
        const delta = Array.from({ length: n }, () => [randomInt(rng, 0, n - 1), randomInt(rng, 0, n - 1)]);
        const dfa = { n, delta, accept: [randomInt(rng, 0, n - 1)] };
        if (reachableStates(dfa).length < n && reachableStates(dfa).length >= 2) return { kind: 'reachable', dfa, length: 0 };
      }
    }
    if (level === 'medium') {
      for (let tries = 0; tries < 300; tries++) {
        const dfa = randomDfa(rng, randomInt(rng, 4, 6));
        const s = shortestAccepted(dfa);
        if (s !== null && s >= 2) return { kind: 'shortest', dfa, length: 0 };
      }
    }
    const dfa = randomDfa(rng, randomInt(rng, 3, 4));
    return { kind: 'count', dfa, length: randomInt(rng, 4, 7) };
  },
  build({ kind, dfa, length }) {
    const strategy = DFA_STRATEGY;
    if (kind === 'reachable') {
      const reach = reachableStates(dfa);
      return {
        prompt: `${dfaText(dfa)} How many of its states can be reached from the start state by some input string?`,
        answerDisplay: String(reach.length),
        check: integerCheckAnswer(reach.length),
        strategy,
        steps: [`Starting from 0, follow every transition and note each new state. The states reached are ${stateList(reach)}.`, `That is ${reach.length} states.`],
      };
    }
    if (kind === 'shortest') {
      const s = shortestAccepted(dfa) as number;
      return {
        prompt: `${dfaText(dfa)} What is the length of the shortest string it accepts?`,
        answerDisplay: String(s),
        check: integerCheckAnswer(s),
        strategy,
        steps: ['Search outward from state 0 (breadth first), counting how many symbols it takes to reach each state.', `The nearest accepting state is ${s} symbols away, so the shortest accepted string has length ${s}.`],
      };
    }
    const { total, rows } = countAccepted(dfa, length);
    return {
      prompt: `${dfaText(dfa)} How many strings of length ${length} does it accept?`,
      answerDisplay: String(total),
      check: integerCheckAnswer(total),
      strategy,
      steps: ['Track how many strings of each length end in each state (states 0, 1, … in order):', ...rows.map((r, i) => `After ${i} symbol${i === 1 ? '' : 's'}: ${r.join(', ')}.`), `Add the counts of the accepting states ${stateList(dfa.accept)} after ${length} symbols: ${total}.`],
    };
  },
});

// --- Nondeterministic automata -------------------------------------------------------------------------------------------------------------

/** An edge is [from, symbol, to]; the symbol 'e' is an ε-move. */
export type NfaEdge = [number, string, number];

export interface Nfa {
  n: number;
  edges: NfaEdge[];
  accept: number[];
}

export function closure(nfa: Nfa, states: readonly number[]): number[] {
  const seen = new Set(states);
  const stack = [...states];
  while (stack.length > 0) {
    const s = stack.pop() as number;
    for (const [from, sym, to] of nfa.edges) if (from === s && sym === 'e' && !seen.has(to)) {
      seen.add(to);
      stack.push(to);
    }
  }
  return [...seen].sort((a, b) => a - b);
}

export function nfaStep(nfa: Nfa, states: readonly number[], symbol: string): number[] {
  const moved = new Set<number>();
  for (const [from, sym, to] of nfa.edges) if (sym === symbol && states.includes(from)) moved.add(to);
  return closure(nfa, [...moved]);
}

/** The set of states after each prefix, starting from the ε-closure of state 0. */
export function nfaRun(nfa: Nfa, input: string): number[][] {
  const sets = [closure(nfa, [0])];
  for (const ch of input) sets.push(nfaStep(nfa, sets[sets.length - 1], ch));
  return sets;
}

export const nfaAccepts = (nfa: Nfa, input: string): boolean => nfaRun(nfa, input)[input.length].some((s) => nfa.accept.includes(s));

/** The number of different state sets reached by the subset construction (the empty set counts if it occurs). */
export function subsetStates(nfa: Nfa): number[][] {
  const start = closure(nfa, [0]);
  const seen = new Map<string, number[]>([[start.join(), start]]);
  const queue = [start];
  while (queue.length > 0) {
    const set = queue.shift() as number[];
    for (const sym of ['0', '1']) {
      const next = nfaStep(nfa, set, sym);
      if (!seen.has(next.join())) {
        seen.set(next.join(), next);
        queue.push(next);
      }
    }
  }
  return [...seen.values()];
}

function randomNfa(rng: Rng, n: number, epsilon: boolean): Nfa {
  for (let tries = 0; tries < 500; tries++) {
    const edges: NfaEdge[] = [];
    for (let s = 0; s < n; s++) {
      for (const sym of ['0', '1']) {
        const count = randomInt(rng, 0, 2);
        const targets = shuffle(rng, Array.from({ length: n }, (_, i) => i)).slice(0, count);
        for (const t of targets) edges.push([s, sym, t]);
      }
    }
    if (epsilon) {
      const count = randomInt(rng, 1, 2);
      for (let k = 0; k < count; k++) {
        const from = randomInt(rng, 0, n - 1);
        const to = randomInt(rng, 0, n - 1);
        if (from !== to && !edges.some((e) => e[0] === from && e[1] === 'e' && e[2] === to)) edges.push([from, 'e', to]);
      }
      if (!edges.some((e) => e[1] === 'e')) continue;
    }
    const nfa = { n, edges, accept: [randomInt(rng, 1, n - 1)] };
    const nondeterministic = edges.some((e, i) => edges.some((f, j) => i !== j && e[0] === f[0] && e[1] === f[1]));
    const startMoves = ['0', '1'].every((sym) => edges.some((e) => e[0] === 0 && e[1] === sym));
    if (edges.length >= n + 2 && startMoves && (nondeterministic || epsilon)) return nfa;
  }
  return { n: 3, edges: [[0, '0', 0], [0, '0', 1], [1, '1', 2]], accept: [2] };
}

const nfaText = (nfa: Nfa): string => {
  const moves = nfa.edges.map(([a, sym, b]) => `${a} –${sym === 'e' ? 'ε' : sym}→ ${b}`).join(', ');
  const hasEps = nfa.edges.some((e) => e[1] === 'e');
  return `A nondeterministic finite automaton over {0, 1} has states ${Array.from({ length: nfa.n }, (_, i) => i).join(', ')}, start state 0 and accepting state${nfa.accept.length > 1 ? 's' : ''} ${stateList(nfa.accept)}. Its transitions are ${moves}${hasEps ? ' (ε means a move that reads no symbol)' : ''}. A missing transition means that branch dies.`;
};

interface NfaMeta extends Record<string, unknown> {
  kind: 'accepts' | 'stateSet' | 'subsetCount';
  nfa: Nfa;
  input: string;
}

const NFA_STRATEGY = [
  'A nondeterministic automaton may have several choices (or none) for a symbol, and it accepts a string if at least one sequence of choices ends in an accepting state. Track all possibilities at once: keep the set of states it could be in, and update the whole set for each symbol.',
  'An ε-move can be taken at any time without reading a symbol, so after each step add every state reachable by ε-moves (the ε-closure). The subset construction turns the NFA into a DFA whose states are these sets; there can be up to 2ⁿ of them.',
];

const nfaSubset = makeGenerator<NfaMeta>({
  topic: TOPIC,
  id: 'nfaSubset',
  label: 'Nondeterministic Automata and the Subset Construction',
  description: 'Decide whether an NFA accepts a string, track its possible states, and count the states of the equivalent DFA.',
  makeMeta(level, rng) {
    // Choose an input the machine survives to the end, so the answer is not just "everything died".
    const lively = (nfa: Nfa, low: number, high: number, wantYes: boolean | null): string => {
      let last = randomString(rng, randomInt(rng, low, high));
      for (let tries = 0; tries < 300; tries++) {
        const input = randomString(rng, randomInt(rng, low, high));
        const final = nfaRun(nfa, input)[input.length];
        last = input;
        if (final.length > 0 && (wantYes === null || nfaAccepts(nfa, input) === wantYes)) return input;
      }
      return last;
    };
    if (level === 'easy') {
      const nfa = randomNfa(rng, 3, false);
      return { kind: 'accepts', nfa, input: lively(nfa, 3, 5, rng() < 0.5) };
    }
    if (level === 'medium') {
      const nfa = randomNfa(rng, 4, true);
      return { kind: 'stateSet', nfa, input: lively(nfa, 3, 5, null) };
    }
    return { kind: 'subsetCount', nfa: randomNfa(rng, 4, rng() < 0.5), input: '' };
  },
  build({ kind, nfa, input }) {
    const strategy = NFA_STRATEGY;
    if (kind === 'subsetCount') {
      const sets = subsetStates(nfa);
      return {
        prompt: `${nfaText(nfa)} Build the equivalent DFA with the subset construction, keeping only the state sets reachable from the start. How many states does that DFA have? (Count the empty set if it appears.)`,
        answerDisplay: String(sets.length),
        check: integerCheckAnswer(sets.length),
        strategy,
        steps: [`Start with the ε-closure of state 0: ${stateList(closure(nfa, [0]))}. For each set and each symbol, take every state reachable and add its ε-closure; keep every new set.`, `The reachable sets are ${sets.map(stateList).join(', ')}.`, `That is ${sets.length} states.`],
      };
    }
    const sets = nfaRun(nfa, input);
    const steps = [`Start: the ε-closure of state 0 is ${stateList(sets[0])}.`, ...[...input].map((ch, i) => `Read ${ch}: ${stateList(sets[i])} → ${stateList(sets[i + 1])}.`)];
    if (kind === 'accepts') {
      const accepted = nfaAccepts(nfa, input);
      return {
        prompt: `${nfaText(nfa)} Does it accept the string ${input}? (Yes or No)`,
        answerDisplay: yesNo(accepted),
        check: booleanCheckAnswer(accepted),
        strategy,
        steps: [...steps, `The final set ${stateList(sets[input.length])} ${accepted ? 'contains' : 'does not contain'} an accepting state, so the answer is ${yesNo(accepted)}.`],
      };
    }
    const size = sets[input.length].length;
    return {
      prompt: `${nfaText(nfa)} After reading the string ${input} (and following any ε-moves afterwards), how many different states could the automaton be in?`,
      answerDisplay: String(size),
      check: integerCheckAnswer(size),
      strategy,
      steps: [...steps, `The final set is ${stateList(sets[input.length])}: ${size} state${size === 1 ? '' : 's'}.`],
    };
  },
});

// --- Machines with output ---------------------------------------------------------------------------------------------------------------------

export interface Mealy {
  n: number;
  next: number[][];
  out: number[][];
}

export function runMealy(machine: Mealy, input: string): { output: string; states: number[] } {
  const states = [0];
  let output = '';
  for (const ch of input) {
    const s = states[states.length - 1];
    output += String(machine.out[s][Number(ch)]);
    states.push(machine.next[s][Number(ch)]);
  }
  return { output, states };
}

function randomMealy(rng: Rng, n: number): Mealy {
  for (let tries = 0; tries < 300; tries++) {
    const next = Array.from({ length: n }, () => [randomInt(rng, 0, n - 1), randomInt(rng, 0, n - 1)]);
    const out = Array.from({ length: n }, () => [randomInt(rng, 0, 1), randomInt(rng, 0, 1)]);
    const machine = { n, next, out };
    const reach = reachableStates({ n, delta: next, accept: [] });
    const outputs = new Set(out.flat());
    const mixed = out.some((row) => row[0] !== row[1]);
    if (reach.length === n && outputs.size === 2 && mixed) return machine;
  }
  return { n: 2, next: [[1, 0], [1, 0]], out: [[0, 1], [1, 0]] };
}

const mealyText = (m: Mealy): string => {
  const rows = m.next.map((row, s) => `in state ${s}: on 0 → state ${row[0]} and output ${m.out[s][0]}, on 1 → state ${row[1]} and output ${m.out[s][1]}`);
  return `A finite-state machine with output starts in state 0 and, for each input bit, moves and prints one output bit: ${rows.join('; ')}.`;
};

interface MealyMeta extends Record<string, unknown> {
  kind: 'output' | 'ones';
  machine: Mealy;
  input: string;
}

const MEALY_STRATEGY = [
  'A finite-state machine with output (a Mealy machine) prints a symbol every time it takes a transition. Start in the start state; for each input symbol, look up the next state and the output for the current state and that symbol, write the output, and move.',
  'The output string has exactly as many symbols as the input. Keep a running record of the state and the output so far.',
];

const finiteStateOutput = makeGenerator<MealyMeta>({
  topic: TOPIC,
  id: 'finiteStateOutput',
  label: 'Finite-State Machines with Output',
  description: 'Run a Mealy machine on a bit string to find its output string, or the number of 1s it prints.',
  makeMeta(level, rng) {
    const lively = (machine: Mealy, low: number, high: number): string => {
      let last = randomString(rng, randomInt(rng, low, high));
      for (let tries = 0; tries < 300; tries++) {
        const input = randomString(rng, randomInt(rng, low, high));
        const { output, states } = runMealy(machine, input);
        last = input;
        if (output.includes('0') && output.includes('1') && new Set(states).size >= Math.min(machine.n, 2)) return input;
      }
      return last;
    };
    if (level === 'easy') {
      const machine = randomMealy(rng, 2);
      return { kind: 'output', machine, input: lively(machine, 4, 5) };
    }
    const machine = randomMealy(rng, 3);
    return level === 'medium' ? { kind: 'output', machine, input: lively(machine, 6, 7) } : { kind: 'ones', machine, input: lively(machine, 9, 11) };
  },
  build({ kind, machine, input }) {
    const strategy = MEALY_STRATEGY;
    const { output, states } = runMealy(machine, input);
    const steps = [...input].map((ch, i) => `Read ${ch} in state ${states[i]}: print ${output[i]}, go to state ${states[i + 1]}.`);
    if (kind === 'output') {
      return {
        prompt: `${mealyText(machine)} What output string does it produce for the input ${input}?`,
        answerDisplay: output,
        check: stringCheck(output),
        strategy,
        steps: [...steps, `The output is ${output}.`],
      };
    }
    const ones = [...output].filter((c) => c === '1').length;
    return {
      prompt: `${mealyText(machine)} For the input ${input}, how many 1s are in the output string?`,
      answerDisplay: String(ones),
      check: integerCheckAnswer(ones),
      strategy,
      steps: [...steps, `The output is ${output}, which has ${ones} ones.`],
    };
  },
});

// --- Regular expressions ----------------------------------------------------------------------------------------------------------------------------

export type Regex = { k: 'sym'; c: string } | { k: 'cat'; a: Regex; b: Regex } | { k: 'alt'; a: Regex; b: Regex } | { k: 'star'; a: Regex };

export function printRegex(r: Regex, parent = 0): string {
  switch (r.k) {
    case 'sym':
      return r.c;
    case 'star':
      return r.a.k === 'star' ? `(${printRegex(r.a)})*` : `${printRegex(r.a, 3)}*`;
    case 'cat': {
      const text = `${printRegex(r.a, 2)}${printRegex(r.b, 2)}`;
      return parent > 2 ? `(${text})` : text;
    }
    default: {
      const text = `${printRegex(r.a, 1)} ∪ ${printRegex(r.b, 1)}`;
      return parent > 1 ? `(${text})` : text;
    }
  }
}

/** The same expression written for JavaScript's RegExp (used to cross-check the matcher). */
export function regexToJs(r: Regex): string {
  switch (r.k) {
    case 'sym':
      return r.c;
    case 'star':
      return `(?:${regexToJs(r.a)})*`;
    case 'cat':
      return `(?:${regexToJs(r.a)})(?:${regexToJs(r.b)})`;
    default:
      return `(?:${regexToJs(r.a)})|(?:${regexToJs(r.b)})`;
  }
}

/** Every position where a match of `r` starting at `from` can end. */
function matchEnds(r: Regex, w: string, from: number): Set<number> {
  switch (r.k) {
    case 'sym':
      return w[from] === r.c ? new Set([from + 1]) : new Set();
    case 'alt':
      return new Set([...matchEnds(r.a, w, from), ...matchEnds(r.b, w, from)]);
    case 'cat': {
      const ends = new Set<number>();
      for (const mid of matchEnds(r.a, w, from)) for (const end of matchEnds(r.b, w, mid)) ends.add(end);
      return ends;
    }
    default: {
      const seen = new Set<number>([from]);
      const stack = [from];
      while (stack.length > 0) {
        const p = stack.pop() as number;
        for (const q of matchEnds(r.a, w, p)) if (!seen.has(q)) {
          seen.add(q);
          stack.push(q);
        }
      }
      return seen;
    }
  }
}

export const matchesRegex = (r: Regex, w: string): boolean => matchEnds(r, w, 0).has(w.length);

/** No union of identical parts and no star directly inside a star. */
export function isTidy(r: Regex): boolean {
  if (r.k === 'sym') return true;
  if (r.k === 'star') return r.a.k !== 'star' && isTidy(r.a);
  if (r.k === 'alt' && printRegex(r.a) === printRegex(r.b)) return false;
  return isTidy(r.a) && isTidy(r.b);
}

export function stringsUpTo(maxLength: number, alphabet = '01'): string[] {
  let level = [''];
  const all = [''];
  for (let len = 1; len <= maxLength; len++) {
    level = level.flatMap((s) => [...alphabet].map((c) => s + c));
    all.push(...level);
  }
  return all;
}

function randomRegex(rng: Rng, size: number): Regex {
  if (size <= 1) return { k: 'sym', c: randomChoice(rng, ['0', '1']) };
  const roll = rng();
  if (roll < 0.25) return { k: 'star', a: randomRegex(rng, Math.max(1, size - 1)) };
  const left = randomInt(rng, 1, size - 1);
  const a = randomRegex(rng, left);
  const b = randomRegex(rng, size - left);
  return roll < 0.6 ? { k: 'cat', a, b } : { k: 'alt', a, b };
}

interface RegexMeta extends Record<string, unknown> {
  kind: 'matches' | 'shortest' | 'count';
  regex: Regex;
  input: string;
  length: number;
}

const REGEX_STRATEGY = [
  'Regular expressions describe languages: a symbol matches itself, concatenation AB matches a string of A followed by a string of B, the union A ∪ B matches either, and the star A* matches zero or more repetitions of A (including the empty string ε). Star binds tightest, then concatenation, then union.',
  'To test a string, find a way to split it into pieces that match the parts. To find the shortest string, take the shortest option for each part (zero repetitions for a star). To count strings of a given length, list the matches systematically.',
];

const regularExpressions = makeGenerator<RegexMeta>({
  topic: TOPIC,
  id: 'regularExpressions',
  label: 'Regular Expressions',
  description: 'Decide whether a string matches a regular expression, find the shortest string in its language, and count the strings of a given length.',
  makeMeta(level, rng) {
    const size = level === 'easy' ? randomInt(rng, 3, 4) : level === 'medium' ? randomInt(rng, 4, 5) : randomInt(rng, 5, 7);
    const maxLen = level === 'hard' ? 7 : 6;
    for (let tries = 0; tries < 400; tries++) {
      const regex = randomRegex(rng, size);
      if (!isTidy(regex)) continue;
      const members = stringsUpTo(maxLen).filter((w) => matchesRegex(regex, w));
      const others = stringsUpTo(maxLen).filter((w) => !matchesRegex(regex, w));
      if (members.length < 3 || others.length < 3 || members.length > 60) continue;
      if (level === 'easy' && rng() < 0.5) {
        const shortest = Math.min(...members.map((w) => w.length));
        if (shortest >= 1 && shortest <= 5) return { kind: 'shortest', regex, input: '', length: 0 };
        continue;
      }
      if (level === 'hard' && rng() < 0.5) {
        const length = randomInt(rng, 3, 5);
        const count = members.filter((w) => w.length === length).length;
        if (count >= 2 && count <= 12) return { kind: 'count', regex, input: '', length };
        continue;
      }
      const wantYes = rng() < 0.5;
      const pool = (wantYes ? members : others).filter((w) => w.length >= 2 && w.length <= (level === 'easy' ? 4 : maxLen));
      if (pool.length === 0) continue;
      return { kind: 'matches', regex, input: randomChoice(rng, pool), length: 0 };
    }
    return { kind: 'matches', regex: { k: 'cat', a: { k: 'star', a: { k: 'sym', c: '0' } }, b: { k: 'sym', c: '1' } }, input: '0001', length: 0 };
  },
  build({ kind, regex, input, length }) {
    const strategy = REGEX_STRATEGY;
    const text = printRegex(regex);
    if (kind === 'matches') {
      const yes = matchesRegex(regex, input);
      return {
        prompt: `Does the string ${input} match the regular expression ${text}? (Yes or No)`,
        answerDisplay: yesNo(yes),
        check: booleanCheckAnswer(yes),
        strategy,
        steps: [yes ? `${input} can be split so each piece matches the corresponding part of ${text}, so it matches.` : `No way of splitting ${input} fits the parts of ${text}, so it does not match.`, `Answer: ${yesNo(yes)}.`],
      };
    }
    const members = stringsUpTo(7).filter((w) => matchesRegex(regex, w));
    if (kind === 'shortest') {
      const best = members.filter((w) => w.length === Math.min(...members.map((x) => x.length)));
      return {
        prompt: `What is the length of the shortest string that matches the regular expression ${text}? (The empty string ε has length 0.)`,
        answerDisplay: String(best[0].length),
        check: integerCheckAnswer(best[0].length),
        strategy,
        steps: ['Use the cheapest choice in each part: no repetitions for a star, and the shorter side of a union.', `For example ${show(best[0])} matches, and nothing shorter does. Length ${best[0].length}.`],
      };
    }
    const list = members.filter((w) => w.length === length);
    return {
      prompt: `How many strings of length ${length} match the regular expression ${text}?`,
      answerDisplay: String(list.length),
      check: integerCheckAnswer(list.length),
      strategy,
      steps: [`List the strings of length ${length} in the language: ${list.join(', ')}.`, `That is ${list.length} strings.`],
    };
  },
});

// --- Grammars --------------------------------------------------------------------------------------------------------------------------------------------

export interface Grammar {
  id: string;
  /** Productions for the start symbol S (and others), each right side a string; '' means ε. */
  rules: Record<string, string[]>;
  terminals: string;
  /** An independent description of the language, used to cross-check the derivation search. */
  inLanguage: (w: string) => boolean;
}

const isPalindrome = (w: string): boolean => w === [...w].reverse().join('');

export const GRAMMARS: Grammar[] = [
  { id: 'anbn', rules: { S: ['aSb', 'ab'] }, terminals: 'ab', inLanguage: (w) => /^a+b+$/.test(w) && w.indexOf('b') * 2 === w.length },
  { id: 'anbn0', rules: { S: ['aSb', ''] }, terminals: 'ab', inLanguage: (w) => /^a*b*$/.test(w) && w.length % 2 === 0 && (w.match(/a/g) ?? []).length === w.length / 2 },
  { id: 'anb', rules: { S: ['aS', 'b'] }, terminals: 'ab', inLanguage: (w) => /^a*b$/.test(w) },
  { id: 'abn', rules: { S: ['abS', 'ab'] }, terminals: 'ab', inLanguage: (w) => /^(ab)+$/.test(w) },
  { id: 'anb2n', rules: { S: ['aSbb', 'abb'] }, terminals: 'ab', inLanguage: (w) => /^a+b+$/.test(w) && w.length % 3 === 0 && w.indexOf('b') * 3 === w.length },
  { id: 'palindromes', rules: { S: ['aSa', 'bSb', 'a', 'b', ''] }, terminals: 'ab', inLanguage: isPalindrome },
  { id: 'aThenAny', rules: { S: ['aT'], T: ['aT', 'bT', ''] }, terminals: 'ab', inLanguage: (w) => w.startsWith('a') },
  { id: 'evenA', rules: { S: ['bS', 'aT', ''], T: ['bT', 'aS'] }, terminals: 'ab', inLanguage: (w) => (w.match(/a/g) ?? []).length % 2 === 0 },
];

const grammarText = (g: Grammar): string => Object.entries(g.rules).map(([lhs, rhs]) => `${lhs} → ${rhs.map((r) => (r === '' ? 'ε' : r)).join(' | ')}`).join(',  ');

/**
 * The fewest rule applications that derive w from S, or null when w is not generated.
 * Memoized over (symbol, start, end). The grammars used consume input or shrink on every
 * recursive step, so no derivation loops.
 */
export function derivationSteps(g: Grammar, w: string): number | null {
  const memo = new Map<string, number | null>();
  const sequence = (seq: string, i: number, j: number): number | null => {
    if (seq === '') return i === j ? 0 : null;
    const [first, ...rest] = seq;
    const tail = rest.join('');
    if (g.terminals.includes(first)) return w[i] === first && i < j ? sequence(tail, i + 1, j) : null;
    let best: number | null = null;
    for (let mid = i; mid <= j; mid++) {
      const left = symbol(first, i, mid);
      if (left === null) continue;
      const right = sequence(tail, mid, j);
      if (right === null) continue;
      if (best === null || left + right < best) best = left + right;
    }
    return best;
  };
  const symbol = (nt: string, i: number, j: number): number | null => {
    const key = `${nt},${i},${j}`;
    if (memo.has(key)) return memo.get(key) as number | null;
    memo.set(key, null);
    let best: number | null = null;
    for (const rhs of g.rules[nt]) {
      const cost = sequence(rhs, i, j);
      if (cost !== null && (best === null || cost + 1 < best)) best = cost + 1;
    }
    memo.set(key, best);
    return best;
  };
  return symbol('S', 0, w.length);
}

export const generates = (g: Grammar, w: string): boolean => derivationSteps(g, w) !== null;

/** One shortest leftmost derivation of w, as sentential forms (found by a depth-limited search). */
function leftmostDerivation(g: Grammar, w: string): string[] {
  const limit = derivationSteps(g, w);
  if (limit === null) return ['S'];
  const search = (form: string, depth: number, path: string[]): string[] | null => {
    const at = form.search(/[A-Z]/);
    if (at === -1) return form === w ? path : null;
    if (depth === limit) return null;
    const prefix = form.slice(0, at);
    if (!w.startsWith(prefix) || form.replace(/[A-Z]/g, '').length > w.length) return null;
    for (const rhs of g.rules[form[at]]) {
      const next = form.slice(0, at) + rhs + form.slice(at + 1);
      const found = search(next, depth + 1, [...path, next]);
      if (found !== null) return found;
    }
    return null;
  };
  return search('S', 0, ['S']) ?? ['S'];
}

interface GrammarMeta extends Record<string, unknown> {
  kind: 'membership' | 'count' | 'steps';
  grammar: number;
  input: string;
  length: number;
}

const GRAMMAR_STRATEGY = [
  'A grammar generates a language by rewriting. Start from the start symbol S and repeatedly replace a nonterminal (capital letter) by the right side of one of its rules (| separates alternatives, ε is the empty string). A string of terminals (lowercase letters) is in the language when some sequence of rewrites produces it.',
  'To test a string, work out what shape every generated string must have (what each rule adds) and compare. To count strings of a length, list the shapes of that length. The number of rule applications in a derivation is its number of steps.',
];

const grammars = makeGenerator<GrammarMeta>({
  topic: TOPIC,
  id: 'grammars',
  label: 'Grammars and Languages',
  description: 'Decide whether a grammar generates a string, count the generated strings of a given length, and count the steps of a derivation.',
  makeMeta(level, rng) {
    const pool = level === 'easy' ? [0, 2, 3] : level === 'medium' ? [0, 1, 4, 5, 6] : [1, 4, 5, 6, 7];
    const index = randomChoice(rng, pool);
    const g = GRAMMARS[index];
    const all = stringsUpTo(level === 'hard' ? 8 : 7, g.terminals);
    if (level === 'easy' || (level === 'medium' && rng() < 0.5)) {
      const wantYes = rng() < 0.5;
      const pick = all.filter((w) => w.length >= 2 && w.length <= 6 && generates(g, w) === wantYes);
      if (pick.length > 0) return { kind: 'membership', grammar: index, input: randomChoice(rng, pick), length: 0 };
    }
    if (level === 'medium') {
      const pick = all.filter((w) => w.length >= 2 && w.length <= 8 && generates(g, w));
      if (pick.length > 0) return { kind: 'steps', grammar: index, input: randomChoice(rng, pick), length: 0 };
    }
    if (level === 'hard' && rng() < 0.5) {
      const pick = all.filter((w) => w.length >= 4 && generates(g, w));
      if (pick.length > 0) return { kind: 'steps', grammar: index, input: randomChoice(rng, pick), length: 0 };
    }
    return { kind: 'count', grammar: index, input: '', length: randomInt(rng, 4, 8) };
  },
  build({ kind, grammar, input, length }) {
    const strategy = GRAMMAR_STRATEGY;
    const g = GRAMMARS[grammar];
    const rules = grammarText(g);
    if (kind === 'membership') {
      const yes = generates(g, input);
      return {
        prompt: `A grammar has start symbol S and rules ${rules}. Is the string ${input} generated by this grammar? (Yes or No)`,
        answerDisplay: yesNo(yes),
        check: booleanCheckAnswer(yes),
        strategy,
        steps: yes ? [`Derivation: ${leftmostDerivation(g, input).map(show).join(' ⇒ ')}.`, 'So the string is generated: Yes.'] : [`Every string the rules generate has a fixed shape, and ${input} does not have it.`, 'So the string is not generated: No.'],
      };
    }
    if (kind === 'steps') {
      const steps = derivationSteps(g, input) as number;
      return {
        prompt: `A grammar has start symbol S and rules ${rules}. What is the fewest number of rule applications needed to derive ${input} from S?`,
        answerDisplay: String(steps),
        check: integerCheckAnswer(steps),
        strategy,
        steps: [`One derivation: ${leftmostDerivation(g, input).map(show).join(' ⇒ ')}.`, `That uses ${steps} rule applications.`],
      };
    }
    const list = stringsUpTo(length, g.terminals).filter((w) => w.length === length && generates(g, w));
    return {
      prompt: `A grammar has start symbol S and rules ${rules}. How many strings of length ${length} over {${[...g.terminals].join(', ')}} does it generate?`,
      answerDisplay: String(list.length),
      check: integerCheckAnswer(list.length),
      strategy,
      steps: [list.length > 0 && list.length <= 16 ? `The generated strings of length ${length} are ${list.join(', ')}.` : `Work out which strings of length ${length} can be derived from the rules' shapes.`, `That is ${list.length}.`],
    };
  },
});

// --- Turing machines --------------------------------------------------------------------------------------------------------------------------------------

export type Move = 'L' | 'R';
/** transition[`${state},${symbol}`] = [write, move, next state] */
export type TmTable = Record<string, [string, Move, string]>;

export interface TmRun {
  tape: string;
  steps: number;
  halted: boolean;
  trace: string[];
}

export function runTm(table: TmTable, input: string, limit = 400): TmRun {
  const tape = new Map<number, string>();
  [...input].forEach((c, i) => tape.set(i, c));
  let head = 0;
  let state = 'q0';
  let steps = 0;
  const snapshot = (): string => {
    const cells = [...tape.keys()];
    const lo = Math.min(0, head, ...cells);
    const hi = Math.max(input.length - 1, head, ...cells);
    let text = '';
    for (let p = lo; p <= hi; p++) text += p === head ? `[${tape.get(p) ?? 'B'}]` : (tape.get(p) ?? 'B');
    return text;
  };
  const trace = [`q0: ${snapshot()}`];
  while (state !== 'h' && steps < limit) {
    const rule = table[`${state},${tape.get(head) ?? 'B'}`];
    if (rule === undefined) break;
    const [write, move, next] = rule;
    if (write === 'B') tape.delete(head);
    else tape.set(head, write);
    head += move === 'R' ? 1 : -1;
    state = next;
    steps++;
    trace.push(`${state}: ${snapshot()}`);
  }
  const cells = [...tape.keys()].sort((a, b) => a - b);
  const text = cells.length === 0 ? '' : Array.from({ length: cells[cells.length - 1] - cells[0] + 1 }, (_, i) => tape.get(cells[0] + i) ?? 'B').join('');
  return { tape: text, steps, halted: state === 'h', trace };
}

export const TM_FAMILIES: { id: string; title: string; table: TmTable; gist: string }[] = [
  {
    id: 'flip',
    title: 'bit flipper',
    gist: 'sweeps right, changing every 0 to 1 and every 1 to 0, and halts at the first blank',
    table: { 'q0,0': ['1', 'R', 'q0'], 'q0,1': ['0', 'R', 'q0'], 'q0,B': ['B', 'R', 'h'] },
  },
  {
    id: 'parity',
    title: 'parity bit appender',
    gist: 'sweeps right tracking whether the number of 1s so far is even (q0) or odd (q1), then writes a parity bit on the first blank',
    table: { 'q0,0': ['0', 'R', 'q0'], 'q0,1': ['1', 'R', 'q1'], 'q1,0': ['0', 'R', 'q1'], 'q1,1': ['1', 'R', 'q0'], 'q0,B': ['0', 'R', 'h'], 'q1,B': ['1', 'R', 'h'] },
  },
  {
    id: 'increment',
    title: 'binary incrementer',
    gist: 'moves to the right end of the number, then moves left turning 1s into 0s until it can turn a 0 (or a blank) into a 1',
    table: { 'q0,0': ['0', 'R', 'q0'], 'q0,1': ['1', 'R', 'q0'], 'q0,B': ['B', 'L', 'q2'], 'q2,1': ['0', 'L', 'q2'], 'q2,0': ['1', 'L', 'h'], 'q2,B': ['1', 'L', 'h'] },
  },
];

const tmText = (table: TmTable): string =>
  Object.entries(table)
    .map(([key, [write, move, next]]) => {
      const [state, symbol] = key.split(',');
      return `(${state}, ${symbol}) → write ${write}, move ${move === 'R' ? 'right' : 'left'}, go to ${next}`;
    })
    .join('; ');

interface TmMeta extends Record<string, unknown> {
  kind: 'tape' | 'steps';
  family: number;
  input: string;
}

const TM_STRATEGY = [
  'A Turing machine has a tape of cells, a head, and a finite set of states. In each step it reads the symbol under the head, then (as the rule for the current state and symbol says) writes a symbol, moves one cell left or right, and switches state. It halts when it reaches the state h. B stands for a blank cell.',
  'Simulate it step by step, writing down the state and the tape after every step (with the head cell in brackets). The number of steps counts every rule application, including the last one that enters h.',
];

const turingMachines = makeGenerator<TmMeta>({
  topic: TOPIC,
  id: 'turingMachines',
  label: 'Turing Machines',
  description: 'Run a small Turing machine on a bit string and give the final tape contents or the number of steps.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: rng() < 0.5 ? 'tape' : 'steps', family: 0, input: randomString(rng, randomInt(rng, 3, 6)) };
    if (level === 'medium') return { kind: rng() < 0.6 ? 'tape' : 'steps', family: 1, input: randomString(rng, randomInt(rng, 3, 6)) };
    const input = rng() < 0.2 ? '1'.repeat(randomInt(rng, 2, 4)) : randomString(rng, randomInt(rng, 3, 6));
    return { kind: rng() < 0.6 ? 'tape' : 'steps', family: 2, input };
  },
  build({ kind, family, input }) {
    const { table, title, gist } = TM_FAMILIES[family];
    const run = runTm(table, input);
    const intro = `A Turing machine (a ${title}) starts in state q0 with the head on the leftmost symbol of the tape ${input}, and blanks (B) everywhere else. Its rules are: ${tmText(table)}. It halts in state h.`;
    const trace = run.trace.slice(0, 14);
    const steps = [`The machine ${gist}.`, ...trace.map((t, i) => (i === 0 ? `Start: ${t}` : `Step ${i}: ${t}`)), ...(run.trace.length > trace.length ? ['…'] : []), `It halts after ${run.steps} steps with ${run.tape} on the tape.`];
    if (kind === 'tape') {
      return {
        prompt: `${intro} What is on the tape when it halts? (Give the non-blank symbols, left to right.)`,
        answerDisplay: run.tape,
        check: stringCheck(run.tape),
        strategy: TM_STRATEGY,
        steps,
      };
    }
    return {
      prompt: `${intro} How many steps does it take before it halts?`,
      answerDisplay: String(run.steps),
      check: integerCheckAnswer(run.steps),
      strategy: TM_STRATEGY,
      steps,
    };
  },
});

export const generators: ProblemGeneratorModule[] = [dfaTrace, dfaAnalysis, nfaSubset, finiteStateOutput, regularExpressions, grammars, turingMachines];

export const _internal = { randomDfa, randomNfa, randomMealy, randomRegex, stringCheck, leftmostDerivation, dfaText };
