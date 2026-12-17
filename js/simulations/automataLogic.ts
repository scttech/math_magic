// Pure logic for the automata stepper: running a DFA or NFA (with ε-moves) on a string, the subset construction,
// minimization by partition refinement, and a few language facts. No DOM here, so it is easy to test.

export const EPS = 'ε';

export interface AState {
  x: number;
  y: number;
  accepting: boolean;
}
export interface ATrans {
  from: number;
  to: number;
  symbol: string;
}
export interface Machine {
  states: AState[];
  start: number;
  transitions: ATrans[];
  alphabet: string[];
}

export const stateLabel = (i: number): string => `q${i}`;
const setText = (set: number[]): string => (set.length === 0 ? '∅' : `{${set.map(stateLabel).join(', ')}}`);
export { setText };

export function epsilonClosure(m: Machine, set: number[]): number[] {
  const seen = new Set(set);
  const stack = [...set];
  while (stack.length) {
    const at = stack.pop() as number;
    for (const t of m.transitions) if (t.symbol === EPS && t.from === at && !seen.has(t.to)) { seen.add(t.to); stack.push(t.to); }
  }
  return [...seen].sort((a, b) => a - b);
}

/** The states reachable from `set` by reading one symbol, followed by any ε-moves. */
export function step(m: Machine, set: number[], symbol: string): number[] {
  const next = new Set<number>();
  for (const t of m.transitions) if (t.symbol === symbol && set.includes(t.from)) next.add(t.to);
  return epsilonClosure(m, [...next]);
}

export function isDeterministic(m: Machine): boolean {
  if (m.transitions.some((t) => t.symbol === EPS)) return false;
  const seen = new Set<string>();
  for (const t of m.transitions) {
    const key = `${t.from}|${t.symbol}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}
/** Number of (state, symbol) pairs with no transition. */
export function missingTransitions(m: Machine): number {
  let missing = 0;
  for (let s = 0; s < m.states.length; s++) for (const a of m.alphabet) if (!m.transitions.some((t) => t.from === s && t.symbol === a)) missing++;
  return missing;
}

export function accepts(m: Machine, input: string): boolean {
  if (m.states.length === 0) return false;
  let current = epsilonClosure(m, [m.start]);
  for (const ch of input) current = step(m, current, ch);
  return current.some((s) => m.states[s].accepting);
}

export interface RunFrame {
  consumed: number;
  active: number[];
  used: number[];
  text: string;
  verdict: 'accept' | 'reject' | null;
}

/** One frame before reading anything, one per symbol read, and the verdict in the last frame. */
export function runFrames(m: Machine, input: string): RunFrame[] {
  if (m.states.length === 0) return [];
  const frames: RunFrame[] = [];
  let current = epsilonClosure(m, [m.start]);
  const startUsed = m.transitions.map((t, i) => (t.symbol === EPS && current.includes(t.from) && current.includes(t.to) ? i : -1)).filter((i) => i >= 0);
  frames.push({ consumed: 0, active: current, used: startUsed, text: `Start in ${setText(current)}${current.length > 1 ? ' (the start state plus everything reachable by ε-moves)' : ''}.`, verdict: null });
  const chars = [...input];
  chars.forEach((ch, i) => {
    if (!m.alphabet.includes(ch)) {
      frames.push({ consumed: i + 1, active: [], used: [], text: `Read “${ch}”, which is not in the alphabet {${m.alphabet.join(', ')}}. The machine has no move, so it is stuck.`, verdict: null });
      current = [];
      return;
    }
    const before = current;
    current = step(m, before, ch);
    const used = m.transitions
      .map((t, idx) => ((t.symbol === ch && before.includes(t.from)) || (t.symbol === EPS && current.includes(t.from) && current.includes(t.to)) ? idx : -1))
      .filter((idx) => idx >= 0);
    frames.push({ consumed: i + 1, active: current, used, text: `Read “${ch}”: from ${setText(before)} the machine can go to ${setText(current)}.${current.length === 0 ? ' No transition applies, so every path has died.' : ''}`, verdict: null });
  });
  const ok = current.some((s) => m.states[s].accepting);
  frames.push({ consumed: chars.length, active: current, used: [], text: ok ? `The whole input is read and ${setText(current.filter((s) => m.states[s].accepting))} is accepting. The string is accepted.` : `The whole input is read, and none of ${setText(current)} is accepting. The string is rejected.`, verdict: ok ? 'accept' : 'reject' });
  return frames;
}

// --- Subset construction and minimization ----------------------------------------------------------------------------------------

export interface SubsetDfa {
  subsets: number[][];
  /** next[i][k] is the index of the subset reached from subset i on alphabet symbol k. */
  next: number[][];
  accepting: boolean[];
}

/** The equivalent complete DFA, whose states are the reachable sets of NFA states (the empty set is the dead state). */
export function subsetConstruction(m: Machine): SubsetDfa {
  const startSet = m.states.length === 0 ? [] : epsilonClosure(m, [m.start]);
  const subsets: number[][] = [startSet];
  const index = new Map<string, number>([[startSet.join(','), 0]]);
  const next: number[][] = [];
  for (let i = 0; i < subsets.length; i++) {
    next.push([]);
    for (const a of m.alphabet) {
      const target = step(m, subsets[i], a);
      const key = target.join(',');
      if (!index.has(key)) { index.set(key, subsets.length); subsets.push(target); }
      next[i].push(index.get(key) as number);
    }
  }
  return { subsets, next, accepting: subsets.map((s) => s.some((q) => m.states[q].accepting)) };
}

/** Partition refinement: the list of partitions, from {accepting, rejecting} to the final classes. */
export function refinementRounds(d: SubsetDfa): number[][][] {
  const n = d.subsets.length;
  let classOf: number[] = d.accepting.map((a) => (a ? 1 : 0));
  const group = (cls: number[]): number[][] => {
    const map = new Map<number, number[]>();
    cls.forEach((c, i) => map.set(c, [...(map.get(c) ?? []), i]));
    return [...map.values()];
  };
  const rounds = [group(classOf)];
  for (;;) {
    const signatures = Array.from({ length: n }, (_, i) => `${classOf[i]}|${d.next[i].map((t) => classOf[t]).join(',')}`);
    const ids = new Map<string, number>();
    const refined = signatures.map((s) => { if (!ids.has(s)) ids.set(s, ids.size); return ids.get(s) as number; });
    if (new Set(refined).size === new Set(classOf).size) return rounds;
    classOf = refined;
    rounds.push(group(classOf));
  }
}

/** The shortest accepted string (alphabet order breaks ties), or null if the language is empty. */
export function shortestAccepted(m: Machine): string | null {
  if (m.states.length === 0) return null;
  const d = subsetConstruction(m);
  const best = new Map<number, string>([[0, '']]);
  const queue = [0];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    if (d.accepting[i]) return best.get(i) as string;
    d.next[i].forEach((t, k) => { if (!best.has(t)) { best.set(t, (best.get(i) as string) + m.alphabet[k]); queue.push(t); } });
  }
  return null;
}

/** How many strings of each length 0..maxLength the machine accepts. */
export function countAccepted(m: Machine, maxLength: number): number[] {
  if (m.states.length === 0) return Array(maxLength + 1).fill(0);
  const d = subsetConstruction(m);
  let counts: number[] = d.subsets.map((_, i) => (i === 0 ? 1 : 0));
  const out: number[] = [];
  for (let len = 0; len <= maxLength; len++) {
    out.push(counts.reduce((s, c, i) => s + (d.accepting[i] ? c : 0), 0));
    const nextCounts = counts.map(() => 0);
    counts.forEach((c, i) => d.next[i].forEach((t) => { nextCounts[t] += c; }));
    counts = nextCounts;
  }
  return out;
}

// --- Editing helpers and presets ---------------------------------------------------------------------------------------------------

export const cloneMachine = (m: Machine): Machine => ({ states: m.states.map((s) => ({ ...s })), start: m.start, transitions: m.transitions.map((t) => ({ ...t })), alphabet: [...m.alphabet] });

export function removeState(m: Machine, v: number): Machine {
  const states = m.states.filter((_, i) => i !== v).map((s) => ({ ...s }));
  const fix = (i: number): number => (i > v ? i - 1 : i);
  return {
    states,
    start: m.start === v ? 0 : fix(m.start),
    transitions: m.transitions.filter((t) => t.from !== v && t.to !== v).map((t) => ({ from: fix(t.from), to: fix(t.to), symbol: t.symbol })),
    alphabet: [...m.alphabet],
  };
}

type Spec = Array<[number, number, string]>;
const build = (positions: Array<[number, number]>, accepting: number[], transitions: Spec, alphabet = ['0', '1']): Machine => ({
  states: positions.map(([x, y], i) => ({ x, y, accepting: accepting.includes(i) })),
  start: 0,
  transitions: transitions.map(([from, to, symbol]) => ({ from, to, symbol })),
  alphabet,
});

export const MACHINE_PRESETS: Record<string, string> = {
  endsWith01: 'DFA: strings ending in 01',
  evenOnes: 'DFA: an even number of 1s',
  multipleOf3: 'DFA: binary numbers divisible by 3',
  contains101: 'DFA: contains 101',
  nfaEnds01: 'NFA: strings ending in 01',
  nfaEpsilon: 'NFA with ε-moves: (01)* or 1 0*',
  empty: 'Empty',
};

export function machinePreset(name: string): Machine {
  switch (name) {
    case 'endsWith01':
      return build([[120, 150], [300, 150], [480, 150]], [2], [[0, 1, '0'], [0, 0, '1'], [1, 1, '0'], [1, 2, '1'], [2, 1, '0'], [2, 0, '1']]);
    case 'evenOnes':
      return build([[200, 150], [400, 150]], [0], [[0, 0, '0'], [0, 1, '1'], [1, 1, '0'], [1, 0, '1']]);
    case 'multipleOf3':
      return build([[120, 190], [300, 90], [480, 190]], [0], [[0, 0, '0'], [0, 1, '1'], [1, 2, '0'], [1, 0, '1'], [2, 1, '0'], [2, 2, '1']]);
    case 'contains101':
      return build([[90, 150], [230, 150], [370, 150], [510, 150]], [3], [[0, 0, '0'], [0, 1, '1'], [1, 2, '0'], [1, 1, '1'], [2, 0, '0'], [2, 3, '1'], [3, 3, '0'], [3, 3, '1']]);
    case 'nfaEnds01':
      return build([[120, 150], [300, 150], [480, 150]], [2], [[0, 0, '0'], [0, 0, '1'], [0, 1, '0'], [1, 2, '1']]);
    case 'nfaEpsilon':
      return build([[70, 150], [230, 70], [400, 70], [230, 240], [400, 240]], [1, 4], [[0, 1, EPS], [0, 3, EPS], [1, 2, '0'], [2, 1, '1'], [3, 4, '1'], [4, 4, '0']]);
    default:
      return { states: [], start: 0, transitions: [], alphabet: ['0', '1'] };
  }
}
