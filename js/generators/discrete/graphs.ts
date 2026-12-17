// Discrete Mathematics, chapter 10: graphs (degrees, connectivity, Euler and Hamilton circuits,
// coloring, shortest paths, isomorphism and planarity).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'graphs';

export type Edge = [number, number];

// --- Simple graphs ----------------------------------------------------------------------------------------------

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const yesNo = (value: boolean): string => (value ? 'Yes' : 'No');
const asEdges = (value: unknown): Edge[] => value as Edge[];
const normalize = (a: number, b: number): Edge => (a < b ? [a, b] : [b, a]);
const sortEdges = (edges: readonly Edge[]): Edge[] => [...edges].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
const hasEdge = (edges: readonly Edge[], a: number, b: number): boolean => edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Vertices are 1..n; vertex names can be shown as numbers or letters. */
const nameOf = (v: number, letters: boolean): string => (letters ? String.fromCharCode(96 + v) : String(v));
const edgeText = ([a, b]: Edge, letters = false): string => `${nameOf(a, letters)}–${nameOf(b, letters)}`;
const verticesText = (n: number, letters = false): string => range(n).map((v) => nameOf(v, letters)).join(', ');
const graphText = (n: number, edges: readonly Edge[], letters = false): string => `vertices ${verticesText(n, letters)} and edges ${edges.length === 0 ? '(none)' : sortEdges(edges).map((e) => edgeText(e, letters)).join(', ')}`;

export function randomEdges(rng: Rng, n: number, count: number): Edge[] {
  const all: Edge[] = [];
  for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) all.push([a, b]);
  return sortEdges(shuffle(rng, all).slice(0, Math.min(count, all.length)));
}

export const degrees = (n: number, edges: readonly Edge[]): number[] => {
  const result = new Array<number>(n).fill(0);
  for (const [a, b] of edges) {
    result[a - 1]++;
    result[b - 1]++;
  }
  return result;
};

const neighbors = (n: number, edges: readonly Edge[]): number[][] => {
  const adjacent: number[][] = Array.from({ length: n + 1 }, () => []);
  for (const [a, b] of edges) {
    adjacent[a].push(b);
    adjacent[b].push(a);
  }
  return adjacent;
};

export function components(n: number, edges: readonly Edge[]): number[][] {
  const adjacent = neighbors(n, edges);
  const seen = new Set<number>();
  const result: number[][] = [];
  for (const start of range(n)) {
    if (seen.has(start)) continue;
    const group: number[] = [];
    const stack = [start];
    seen.add(start);
    while (stack.length > 0) {
      const v = stack.pop() as number;
      group.push(v);
      for (const w of adjacent[v]) if (!seen.has(w)) {
        seen.add(w);
        stack.push(w);
      }
    }
    result.push(group.sort((x, y) => x - y));
  }
  return result.sort((x, y) => x[0] - y[0]);
}

const isConnected = (n: number, edges: readonly Edge[]): boolean => components(n, edges).length === 1;

export function bridges(n: number, edges: readonly Edge[]): Edge[] {
  const base = components(n, edges).length;
  return sortEdges(edges).filter((edge) => components(n, edges.filter((e) => e !== edge)).length > base);
}

/** The fewest edges on a path from `from` to `to`, or null. */
export function distance(n: number, edges: readonly Edge[], from: number, to: number): number | null {
  const adjacent = neighbors(n, edges);
  const dist = new Map<number, number>([[from, 0]]);
  const queue = [from];
  while (queue.length > 0) {
    const v = queue.shift() as number;
    for (const w of adjacent[v]) if (!dist.has(w)) {
      dist.set(w, (dist.get(v) as number) + 1);
      queue.push(w);
    }
  }
  return dist.get(to) ?? null;
}

// --- Degrees ------------------------------------------------------------------------------------------------------------

/** Havel–Hakimi: can this list be the degrees of a simple graph? */
export function havelHakimi(sequence: readonly number[]): { graphic: boolean; steps: string[] } {
  const steps: string[] = [];
  let s = [...sequence].sort((x, y) => y - x);
  if (s.reduce((total, d) => total + d, 0) % 2 === 1) return { graphic: false, steps: ['The degrees add to an odd number, but they must add to twice the number of edges.'] };
  for (;;) {
    if (s.every((d) => d === 0)) return { graphic: true, steps: [...steps, 'Everything is 0, so the sequence is graphic.'] };
    const [d, ...rest] = s;
    if (d > rest.length) return { graphic: false, steps: [...steps, `Vertex of degree ${d} needs ${d} other vertices, but only ${rest.length} remain.`] };
    const reduced = rest.map((x, i) => (i < d ? x - 1 : x));
    steps.push(`Remove ${d} and subtract 1 from the next ${d} largest: (${reduced.join(', ')}).`);
    if (reduced.some((x) => x < 0)) return { graphic: false, steps: [...steps, 'A degree went negative, so the sequence is not graphic.'] };
    s = reduced.sort((x, y) => y - x);
  }
}

type DegreeKind = 'degreeOf' | 'handshake' | 'regular' | 'named' | 'graphic';

interface DegreeMeta extends Record<string, unknown> {
  kind: DegreeKind;
  n: number;
  edges: Edge[];
  v: number;
  seq: number[];
  a: number;
  b: number;
}

const DEGREE_STRATEGY = [
  'The degree of a vertex is the number of edges at it. Handshake theorem: the degrees add up to twice the number of edges, 2e = Σ deg(v), so the sum is always even and the number of odd-degree vertices is even.',
  'Edge counts: K_n has n(n − 1)/2, K_{m,n} has mn, the cycle C_n has n, the wheel W_n has 2n, and the cube Q_n has n·2^(n−1).',
  'Havel–Hakimi tests whether a list can be the degrees of a simple graph: remove the largest d, subtract 1 from the next d largest, and repeat; it works exactly when you reach all zeros without a negative number.',
];

const NAMED_GRAPHS = ['K', 'Kmn', 'C', 'W', 'Q'] as const;

function namedEdges(code: string, a: number, b: number): { text: string; edges: number; why: string } {
  switch (code) {
    case 'K':
      return { text: `the complete graph K${a}`, edges: (a * (a - 1)) / 2, why: `Every pair of the ${a} vertices is joined: C(${a}, 2) = ${a}(${a} − 1)/2.` };
    case 'Kmn':
      return { text: `the complete bipartite graph K${a},${b}`, edges: a * b, why: `Each of the ${a} vertices on one side is joined to each of the ${b} on the other: ${a}·${b}.` };
    case 'C':
      return { text: `the cycle C${a}`, edges: a, why: `A cycle on ${a} vertices has one edge between each consecutive pair, ${a} in all.` };
    case 'W':
      return { text: `the wheel W${a} (a cycle of ${a} vertices plus a hub joined to all of them)`, edges: 2 * a, why: `${a} rim edges and ${a} spokes: 2·${a}.` };
    default:
      return { text: `the ${a}-dimensional cube Q${a}`, edges: a * 2 ** (a - 1), why: `Q${a} has 2^${a} = ${2 ** a} vertices, each of degree ${a}, so by the handshake theorem e = ${2 ** a}·${a}/2 = ${a * 2 ** (a - 1)}.` };
  }
}

const degreesAndHandshake = makeGenerator<DegreeMeta>({
  topic: TOPIC,
  id: 'degreesAndHandshake',
  label: 'Degrees and the Handshake Theorem',
  description: 'Find degrees, count edges from degrees or from a named graph, and decide whether a degree list can come from a simple graph.',
  makeMeta(level, rng) {
    const none = { n: 0, edges: [] as Edge[], v: 0, seq: [] as number[], a: 0, b: 0 };
    if (level === 'easy') {
      const n = randomInt(rng, 5, 6);
      const edges = randomEdges(rng, n, randomInt(rng, 6, 8));
      if (rng() < 0.5) return { ...none, kind: 'degreeOf', n, edges, v: randomInt(rng, 1, n) };
      return { ...none, kind: 'handshake', n, edges, seq: degrees(n, edges).sort((x, y) => y - x) };
    }
    if (level === 'medium') {
      if (rng() < 0.5) {
        const d = randomInt(rng, 2, 5);
        let n = randomInt(rng, 6, 14);
        if ((n * d) % 2 === 1) n++;
        return { ...none, kind: 'regular', a: n, b: d };
      }
      const code = randomChoice(rng, NAMED_GRAPHS);
      const a = code === 'K' ? randomInt(rng, 5, 12) : code === 'Kmn' ? randomInt(rng, 3, 8) : code === 'Q' ? randomInt(rng, 3, 5) : randomInt(rng, 4, 10);
      return { ...none, kind: 'named', a, b: code === 'Kmn' ? randomInt(rng, 3, 9) : NAMED_GRAPHS.indexOf(code), v: NAMED_GRAPHS.indexOf(code) };
    }
    const wantYes = rng() < 0.5;
    for (let tries = 0; tries < 500; tries++) {
      const n = randomInt(rng, 5, 7);
      let seq = degrees(n, randomEdges(rng, n, randomInt(rng, 5, 10))).sort((x, y) => y - x);
      if (!wantYes) {
        const i = randomInt(rng, 0, n - 1);
        let j = randomInt(rng, 0, n - 1);
        if (j === i) j = (j + 1) % n;
        seq = seq.map((d, k) => (k === i ? d + 1 : k === j ? d - 1 : d)).sort((x, y) => y - x);
        if (seq.some((d) => d < 0 || d > n)) continue;
      }
      if (havelHakimi(seq).graphic === wantYes && seq.some((d) => d > 0)) return { ...none, kind: 'graphic', n, seq };
    }
    return { ...none, kind: 'graphic', n: 5, seq: wantYes ? [3, 3, 2, 2, 2] : [4, 4, 4, 1, 1] };
  },
  build({ kind, n, edges, v, seq, a, b }) {
    const strategy = DEGREE_STRATEGY;
    switch (kind) {
      case 'degreeOf': {
        const list = asEdges(edges);
        const at = sortEdges(list).filter(([x, y]) => x === v || y === v);
        return {
          prompt: `A simple graph has ${graphText(n, list)}. What is the degree of vertex ${v}?`,
          answerDisplay: String(at.length),
          check: integerCheckAnswer(at.length),
          strategy,
          steps: [`The edges at ${v} are ${at.length === 0 ? 'none' : at.map((e) => edgeText(e)).join(', ')}.`, `So deg(${v}) = ${at.length}.`],
        };
      }
      case 'handshake': {
        const total = seq.reduce((s, d) => s + d, 0);
        return {
          prompt: `A simple graph has ${n} vertices with degrees ${seq.join(', ')}. How many edges does it have?`,
          answerDisplay: String(total / 2),
          check: integerCheckAnswer(total / 2),
          strategy,
          steps: [`Sum of the degrees: ${seq.join(' + ')} = ${total}.`, `By the handshake theorem 2e = ${total}, so e = ${total / 2}.`],
        };
      }
      case 'regular':
        return {
          prompt: `A simple graph has ${a} vertices, and every vertex has degree ${b}. How many edges does it have?`,
          answerDisplay: String((a * b) / 2),
          check: integerCheckAnswer((a * b) / 2),
          strategy,
          steps: [`The degrees add up to ${a}·${b} = ${a * b}.`, `Each edge is counted twice, so e = ${a * b}/2 = ${(a * b) / 2}.`],
        };
      case 'named': {
        const code = NAMED_GRAPHS[v];
        const info = namedEdges(code, a, code === 'Kmn' ? b : 0);
        return { prompt: `How many edges does ${info.text} have?`, answerDisplay: String(info.edges), check: integerCheckAnswer(info.edges), strategy, steps: [info.why, `${info.edges} edges.`] };
      }
      case 'graphic': {
        const result = havelHakimi(seq);
        return {
          prompt: `Is there a simple graph whose vertices have degrees ${seq.join(', ')}? Answer Yes or No.`,
          answerDisplay: yesNo(result.graphic),
          check: booleanCheckAnswer(result.graphic),
          strategy,
          steps: [`Sum of degrees: ${seq.reduce((s, d) => s + d, 0)}.`, ...result.steps, result.graphic ? 'So such a graph exists.' : 'So no such simple graph exists.'],
        };
      }
    }
  },
});

// --- Connectivity ------------------------------------------------------------------------------------------------------------

type ConnectivityKind = 'components' | 'path' | 'bridges';

interface ConnectivityMeta extends Record<string, unknown> {
  kind: ConnectivityKind;
  n: number;
  edges: Edge[];
}

const CONNECTIVITY_STRATEGY = [
  'A graph is connected if there is a path between every pair of vertices. Its connected components are the maximal connected pieces; an isolated vertex is a component by itself.',
  'To find components, start at an unvisited vertex and follow edges to everything reachable (depth-first or breadth-first search); then start again at an unvisited vertex.',
  'A bridge (cut edge) is an edge whose removal increases the number of components. The shortest path between two vertices is found by breadth-first search, layer by layer.',
];

const connectivity = makeGenerator<ConnectivityMeta>({
  topic: TOPIC,
  id: 'connectivity',
  label: 'Connectivity and Paths',
  description: 'Count connected components, find the fewest edges on a path, and count bridges.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      for (let tries = 0; tries < 300; tries++) {
        const n = randomInt(rng, 6, 8);
        const edges = randomEdges(rng, n, randomInt(rng, 3, 5));
        if (components(n, edges).length >= 2) return { kind: 'components', n, edges };
      }
    }
    if (level === 'medium') {
      for (let tries = 0; tries < 500; tries++) {
        const n = randomInt(rng, 6, 8);
        const edges = randomEdges(rng, n, randomInt(rng, 7, 10));
        const d = distance(n, edges, 1, n);
        if (d !== null && d >= 2) return { kind: 'path', n, edges };
      }
    }
    for (let tries = 0; tries < 500; tries++) {
      const n = 7;
      const edges = randomEdges(rng, n, randomInt(rng, 7, 9));
      if (isConnected(n, edges) && bridges(n, edges).length >= 1) return { kind: 'bridges', n, edges };
    }
    return { kind: 'components', n: 6, edges: [[1, 2], [2, 3], [4, 5]] };
  },
  build({ kind, n, edges }) {
    const list = asEdges(edges);
    const text = `Consider the graph with ${graphText(n, list)}.`;
    if (kind === 'components') {
      const parts = components(n, list);
      return {
        prompt: `${text} How many connected components does it have?`,
        answerDisplay: String(parts.length),
        check: integerCheckAnswer(parts.length),
        strategy: CONNECTIVITY_STRATEGY,
        steps: [...parts.map((p, i) => `Component ${i + 1}: {${p.join(', ')}}.`), `${parts.length} components.`],
      };
    }
    if (kind === 'path') {
      const d = distance(n, list, 1, n) as number;
      const layers: number[][] = [[1]];
      const seen = new Set([1]);
      const adjacent = neighbors(n, list);
      while (!seen.has(n)) {
        const next: number[] = [];
        for (const v of layers[layers.length - 1]) for (const w of adjacent[v]) if (!seen.has(w)) {
          seen.add(w);
          next.push(w);
        }
        layers.push(next.sort((x, y) => x - y));
      }
      return {
        prompt: `${text} What is the fewest number of edges on a path from vertex 1 to vertex ${n}?`,
        answerDisplay: String(d),
        check: integerCheckAnswer(d),
        strategy: CONNECTIVITY_STRATEGY,
        steps: [...layers.map((layer, i) => `Distance ${i}: ${layer.join(', ')}.`), `Vertex ${n} first appears at distance ${d}.`],
      };
    }
    const found = bridges(n, list);
    return {
      prompt: `${text} It is connected. How many of its edges are bridges (edges whose removal disconnects it)?`,
      answerDisplay: String(found.length),
      check: integerCheckAnswer(found.length),
      strategy: CONNECTIVITY_STRATEGY,
      steps: [`Try removing each edge and see whether the graph stays connected.`, found.length === 0 ? 'Every edge lies on a cycle, so there are no bridges.' : `Removing ${found.map((e) => edgeText(e)).join(', ')} disconnects the graph.`, `${found.length} bridge${found.length === 1 ? '' : 's'}.`],
    };
  },
});

// --- Euler and Hamilton ---------------------------------------------------------------------------------------------------------

/** A Hamilton circuit as a list of vertices starting at 1 (without repeating 1 at the end), or null. */
export function hamiltonCircuit(n: number, edges: readonly Edge[]): number[] | null {
  if (n < 3) return null;
  const path = [1];
  const used = new Array<boolean>(n + 1).fill(false);
  used[1] = true;
  const search = (current: number): boolean => {
    if (path.length === n) return hasEdge(edges, current, 1);
    for (let w = 2; w <= n; w++) {
      if (used[w] || !hasEdge(edges, current, w)) continue;
      used[w] = true;
      path.push(w);
      if (search(w)) return true;
      path.pop();
      used[w] = false;
    }
    return false;
  };
  return search(1) ? [...path] : null;
}

const hasHamiltonCircuit = (n: number, edges: readonly Edge[]): boolean => hamiltonCircuit(n, edges) !== null;

const oddVertices = (n: number, edges: readonly Edge[]): number[] => range(n).filter((v) => degrees(n, edges)[v - 1] % 2 === 1);
const hasEulerCircuit = (n: number, edges: readonly Edge[]): boolean => isConnected(n, edges) && oddVertices(n, edges).length === 0;
const hasEulerPath = (n: number, edges: readonly Edge[]): boolean => isConnected(n, edges) && [0, 2].includes(oddVertices(n, edges).length);

type EulerKind = 'oddCount' | 'circuit' | 'path' | 'hamilton';

interface EulerMeta extends Record<string, unknown> {
  kind: EulerKind;
  n: number;
  edges: Edge[];
}

const EULER_STRATEGY = [
  'A connected graph has an Euler circuit (a closed walk using every edge exactly once) if and only if every vertex has even degree. It has an Euler path (not necessarily closed) if and only if it has exactly 0 or 2 vertices of odd degree.',
  'A Hamilton circuit visits every vertex exactly once and returns to the start. There is no simple degree test: you search, or rule it out (for example with a vertex of degree 1).',
];

const eulerHamilton = makeGenerator<EulerMeta>({
  topic: TOPIC,
  id: 'eulerHamilton',
  label: 'Euler and Hamilton Circuits',
  description: 'Use degrees to decide whether a connected graph has an Euler circuit or path, and search for Hamilton circuits.',
  makeMeta(level, rng) {
    const kind: EulerKind = level === 'easy' ? randomChoice<EulerKind>(rng, ['oddCount', 'circuit']) : level === 'medium' ? randomChoice<EulerKind>(rng, ['path', 'circuit']) : 'hamilton';
    const want = rng() < 0.5;
    const n = kind === 'hamilton' ? 6 : randomInt(rng, 5, 6);
    for (let tries = 0; tries < 4000; tries++) {
      const edges = randomEdges(rng, n, kind === 'hamilton' ? randomInt(rng, 6, 10) : randomInt(rng, 5, 9));
      if (!isConnected(n, edges)) continue;
      const answer = kind === 'oddCount' ? true : kind === 'circuit' ? hasEulerCircuit(n, edges) : kind === 'path' ? hasEulerPath(n, edges) : hasHamiltonCircuit(n, edges);
      if (answer === want) return { kind, n, edges };
    }
    return { kind: 'circuit', n: 5, edges: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] };
  },
  build({ kind, n, edges }) {
    const list = asEdges(edges);
    const text = `Consider the connected graph with ${graphText(n, list)}.`;
    const degs = degrees(n, list);
    const degreeLine = `Degrees: ${range(n).map((v) => `deg(${v}) = ${degs[v - 1]}`).join(', ')}.`;
    const odd = oddVertices(n, list);
    if (kind === 'oddCount') {
      return { prompt: `${text} How many vertices have odd degree?`, answerDisplay: String(odd.length), check: integerCheckAnswer(odd.length), strategy: EULER_STRATEGY, steps: [degreeLine, `Odd degrees at ${odd.length === 0 ? 'no vertices' : `vertices ${odd.join(', ')}`}: ${odd.length}.`] };
    }
    if (kind === 'circuit') {
      const answer = hasEulerCircuit(n, list);
      return { prompt: `${text} Does it have an Euler circuit? Answer Yes or No.`, answerDisplay: yesNo(answer), check: booleanCheckAnswer(answer), strategy: EULER_STRATEGY, steps: [degreeLine, odd.length === 0 ? 'Every degree is even and the graph is connected, so an Euler circuit exists.' : `Vertices ${odd.join(', ')} have odd degree, so there is no Euler circuit.`] };
    }
    if (kind === 'path') {
      const answer = hasEulerPath(n, list);
      return {
        prompt: `${text} Does it have an Euler path (a trail using every edge exactly once, which need not return to its start)? Answer Yes or No.`,
        answerDisplay: yesNo(answer),
        check: booleanCheckAnswer(answer),
        strategy: EULER_STRATEGY,
        steps: [degreeLine, `There are ${odd.length} vertices of odd degree.`, answer ? (odd.length === 0 ? 'None are odd, so even an Euler circuit exists, which is also an Euler path.' : `Exactly two are odd (${odd.join(' and ')}), so an Euler path exists, starting at one and ending at the other.`) : `A graph with ${odd.length} odd vertices has no Euler path, since only 0 or 2 are allowed.`],
      };
    }
    const answer = hasHamiltonCircuit(n, list);
    return {
      prompt: `${text} Does it have a Hamilton circuit (a cycle through every vertex exactly once)? Answer Yes or No.`,
      answerDisplay: yesNo(answer),
      check: booleanCheckAnswer(answer),
      strategy: EULER_STRATEGY,
      steps: [degreeLine, answer ? `One Hamilton circuit is ${(hamiltonCircuit(n, list) as number[]).concat(1).join(' → ')}.` : degs.some((d) => d < 2) ? 'A vertex of degree 1 cannot lie on a cycle, so there is no Hamilton circuit.' : 'Searching every ordering of the vertices finds no cycle through all of them, so the answer is No.'],
    };
  },
});

// --- Coloring ------------------------------------------------------------------------------------------------------------------------

export function chromaticNumber(n: number, edges: readonly Edge[]): number {
  const adjacent = neighbors(n, edges);
  const colors = new Array<number>(n + 1).fill(0);
  const canColor = (v: number, k: number): boolean => {
    if (v > n) return true;
    for (let c = 1; c <= k; c++) {
      if (adjacent[v].some((w) => colors[w] === c)) continue;
      colors[v] = c;
      if (canColor(v + 1, k)) return true;
    }
    colors[v] = 0;
    return false;
  };
  for (let k = 1; k <= n; k++) {
    colors.fill(0);
    if (canColor(1, k)) return k;
  }
  return n;
}

type ColoringKind = 'bipartite' | 'chromatic' | 'named';

interface ColoringMeta extends Record<string, unknown> {
  kind: ColoringKind;
  n: number;
  edges: Edge[];
  code: string;
  a: number;
  b: number;
}

function namedChromatic(code: string, a: number, b: number): { text: string; chi: number; why: string } {
  switch (code) {
    case 'cycle':
      return { text: `the cycle C${a}`, chi: a % 2 === 0 ? 2 : 3, why: a % 2 === 0 ? 'An even cycle alternates two colors all the way around.' : 'An odd cycle cannot alternate two colors (the last vertex would clash), but three colors work.' };
    case 'wheel':
      return { text: `the wheel W${a} (a cycle of ${a} vertices plus a hub joined to all of them)`, chi: a % 2 === 0 ? 3 : 4, why: `The hub touches every rim vertex, so it needs its own color; the rim is a cycle that needs ${a % 2 === 0 ? '2' : '3'} more. Total ${a % 2 === 0 ? 3 : 4}.` };
    case 'complete':
      return { text: `the complete graph K${a}`, chi: a, why: `Every pair of the ${a} vertices is adjacent, so all need different colors.` };
    case 'bipartite':
      return { text: `the complete bipartite graph K${a},${b}`, chi: 2, why: 'Color one side with one color and the other side with a second; no edge joins two vertices of the same side.' };
    default:
      return { text: `the complete graph K${a} with one edge removed`, chi: a - 1, why: `The two non-adjacent vertices can share a color, and the other ${a - 2} vertices need their own: ${a - 1} colors.` };
  }
}

const COLOR_STRATEGY = [
  'A proper coloring gives adjacent vertices different colors. The chromatic number χ(G) is the fewest colors that suffice.',
  'A graph is bipartite exactly when it has no odd cycle, which is exactly when χ(G) ≤ 2. For a lower bound, look for a clique (a set of mutually adjacent vertices): it needs that many colors.',
  'For an upper bound, color the vertices one at a time using the smallest color not used by a neighbor.',
];

const coloring = makeGenerator<ColoringMeta>({
  topic: TOPIC,
  id: 'coloring',
  label: 'Bipartite Graphs and Coloring',
  description: 'Decide whether a graph is bipartite, and find the chromatic number of a small or well-known graph.',
  makeMeta(level, rng) {
    const none = { code: '', a: 0, b: 0 };
    if (level === 'easy') {
      const want = rng() < 0.5;
      for (let tries = 0; tries < 800; tries++) {
        const n = randomInt(rng, 5, 6);
        const edges = randomEdges(rng, n, randomInt(rng, 5, 7));
        if ((chromaticNumber(n, edges) <= 2) === want) return { ...none, kind: 'bipartite', n, edges };
      }
    }
    if (level === 'medium') {
      for (let tries = 0; tries < 800; tries++) {
        const n = randomInt(rng, 5, 6);
        const edges = randomEdges(rng, n, randomInt(rng, 7, 10));
        if (chromaticNumber(n, edges) >= 3) return { ...none, kind: 'chromatic', n, edges };
      }
    }
    const code = randomChoice(rng, ['cycle', 'wheel', 'complete', 'bipartite', 'minusEdge']);
    return { kind: 'named', n: 0, edges: [], code, a: code === 'cycle' || code === 'wheel' ? randomInt(rng, 5, 11) : randomInt(rng, 4, 9), b: randomInt(rng, 3, 7) };
  },
  build({ kind, n, edges, code, a, b }) {
    const list = asEdges(edges);
    if (kind === 'bipartite') {
      const answer = chromaticNumber(n, list) <= 2;
      return {
        prompt: `Is the graph with ${graphText(n, list)} bipartite? Answer Yes or No.`,
        answerDisplay: yesNo(answer),
        check: booleanCheckAnswer(answer),
        strategy: COLOR_STRATEGY,
        steps: [answer ? 'Color a vertex red, its neighbors blue, their neighbors red, and so on. No edge ever joins two vertices of the same color, so the graph is bipartite.' : 'Try to alternate two colors along edges. The graph contains an odd cycle (such as a triangle or a 5-cycle), which forces a clash, so it is not bipartite.'],
      };
    }
    if (kind === 'chromatic') {
      const chi = chromaticNumber(n, list);
      return {
        prompt: `What is the chromatic number of the graph with ${graphText(n, list)}?`,
        answerDisplay: String(chi),
        check: integerCheckAnswer(chi),
        strategy: COLOR_STRATEGY,
        steps: [`The graph contains an odd cycle, so it needs at least 3 colors.`, chi === 3 ? 'A careful coloring uses only 3 colors, and fewer will not do.' : `Trying to use ${chi - 1} colors always leads to a clash, so ${chi} colors are needed (for instance, because the graph contains ${chi} mutually adjacent vertices or a similar obstruction).`, `χ(G) = ${chi}.`],
      };
    }
    const info = namedChromatic(code, a, b);
    return { prompt: `What is the chromatic number of ${info.text}?`, answerDisplay: String(info.chi), check: integerCheckAnswer(info.chi), strategy: COLOR_STRATEGY, steps: [info.why, `χ = ${info.chi}.`] };
  },
});

// --- Shortest paths ------------------------------------------------------------------------------------------------------------------------

export interface WeightedEdge {
  a: number;
  b: number;
  w: number;
}

export function dijkstra(n: number, edges: readonly WeightedEdge[], source: number): { dist: number[]; order: number[]; steps: string[] } {
  const dist = new Array<number>(n + 1).fill(Infinity);
  const done = new Set<number>();
  const order: number[] = [];
  const steps: string[] = [];
  dist[source] = 0;
  for (;;) {
    let best = -1;
    for (const v of range(n)) if (!done.has(v) && dist[v] < Infinity && (best === -1 || dist[v] < dist[best])) best = v;
    if (best === -1) break;
    done.add(best);
    order.push(best);
    const updates: string[] = [];
    for (const e of edges) {
      const other = e.a === best ? e.b : e.b === best ? e.a : 0;
      if (other === 0 || done.has(other)) continue;
      if (dist[best] + e.w < dist[other]) {
        dist[other] = dist[best] + e.w;
        updates.push(`${other} → ${dist[other]}`);
      }
    }
    steps.push(`Finalize vertex ${best} (distance ${dist[best]}).${updates.length > 0 ? ` Improve: ${updates.join(', ')}.` : ' No improvements.'}`);
  }
  return { dist, order, steps };
}

interface PathMeta extends Record<string, unknown> {
  n: number;
  edges: [number, number, number][];
}

const PATH_STRATEGY = [
  'In a weighted graph, the length of a path is the sum of its edge weights. Dijkstra\'s algorithm finds the shortest distances from a start vertex.',
  'Keep a tentative distance for every vertex (start at 0, others ∞). Repeatedly finalize the unfinalized vertex with the smallest tentative distance, and use it to improve its neighbors: dist(w) = min(dist(w), dist(v) + weight(v, w)).',
];

const shortestPath = makeGenerator<PathMeta>({
  topic: TOPIC,
  id: 'shortestPath',
  label: "Shortest Paths (Dijkstra's Algorithm)",
  description: "Find the shortest weighted distance between two vertices using Dijkstra's algorithm.",
  makeMeta(level, rng) {
    const n = level === 'easy' ? randomInt(rng, 4, 5) : level === 'medium' ? 6 : 7;
    const m = level === 'easy' ? randomInt(rng, 5, 6) : level === 'medium' ? randomInt(rng, 8, 10) : randomInt(rng, 10, 12);
    for (let tries = 0; tries < 500; tries++) {
      const weighted = randomEdges(rng, n, m).map(([a, b]): [number, number, number] => [a, b, randomInt(rng, 1, 9)]);
      const result = dijkstra(n, weighted.map(([a, b, w]) => ({ a, b, w })), 1);
      const direct = weighted.find(([a, b]) => a === 1 && b === n);
      if (result.dist[n] < Infinity && result.dist[n] >= 3 && (!direct || direct[2] > result.dist[n])) return { n, edges: weighted };
    }
    return { n: 4, edges: [[1, 2, 2], [2, 4, 3], [1, 3, 6], [3, 4, 1]] };
  },
  build({ n, edges }) {
    const weighted = edges.map(([a, b, w]) => ({ a, b, w }));
    const result = dijkstra(n, weighted, 1);
    const list = weighted.map((e) => `${e.a}–${e.b} (${e.w})`).join(', ');
    return {
      prompt: `A weighted graph has vertices ${verticesText(n)} and edges ${list}, where the number in parentheses is the weight. What is the length of a shortest path from vertex 1 to vertex ${n}?`,
      answerDisplay: String(result.dist[n]),
      check: integerCheckAnswer(result.dist[n]),
      strategy: PATH_STRATEGY,
      steps: [...result.steps, `The shortest distance to vertex ${n} is ${result.dist[n]}.`],
    };
  },
});

// --- Isomorphism ----------------------------------------------------------------------------------------------------------------------------

/** A vertex mapping (index = vertex − 1, value = image) taking G onto H, or null. */
export function findIsomorphism(n: number, g: readonly Edge[], h: readonly Edge[]): number[] | null {
  if (g.length !== h.length) return null;
  const dg = degrees(n, g);
  const dh = degrees(n, h);
  const map = new Array<number>(n).fill(0);
  const used = new Array<boolean>(n + 1).fill(false);
  const search = (v: number): boolean => {
    if (v > n) return g.every(([a, b]) => hasEdge(h, map[a - 1], map[b - 1]));
    for (const w of range(n)) {
      if (used[w] || dg[v - 1] !== dh[w - 1]) continue;
      if (range(v - 1).some((u) => hasEdge(g, u, v) !== hasEdge(h, map[u - 1], w))) continue;
      map[v - 1] = w;
      used[w] = true;
      if (search(v + 1)) return true;
      used[w] = false;
    }
    return false;
  };
  return search(1) ? [...map] : null;
}

const triangles = (n: number, edges: readonly Edge[]): number => {
  let count = 0;
  for (const a of range(n)) for (const b of range(n)) for (const c of range(n)) if (a < b && b < c && hasEdge(edges, a, b) && hasEdge(edges, b, c) && hasEdge(edges, a, c)) count++;
  return count;
};

function twoSwitch(rng: Rng, edges: readonly Edge[]): Edge[] | null {
  for (let tries = 0; tries < 200; tries++) {
    const [a, b] = randomChoice(rng, edges);
    const [c, d] = randomChoice(rng, edges);
    if (new Set([a, b, c, d]).size < 4 || hasEdge(edges, a, c) || hasEdge(edges, b, d)) continue;
    return sortEdges([...edges.filter((e) => !(hasEdge([e], a, b) || hasEdge([e], c, d))), normalize(a, c), normalize(b, d)]);
  }
  return null;
}

interface IsoMeta extends Record<string, unknown> {
  n: number;
  g: Edge[];
  h: Edge[];
}

const ISO_STRATEGY = [
  'Two graphs are isomorphic if the vertices of one can be relabeled to give exactly the other. To show they are not, find an isomorphism invariant that differs: the number of vertices or edges, the degree sequence, the number of triangles, and so on.',
  'To show they are isomorphic, exhibit a vertex mapping and check that every edge is carried to an edge. Match vertices by degree first.',
];

const isomorphism = makeGenerator<IsoMeta>({
  topic: TOPIC,
  id: 'isomorphism',
  label: 'Graph Isomorphism',
  description: 'Decide whether two graphs are the same up to relabeling, using invariants such as degree sequences and triangle counts.',
  makeMeta(level, rng) {
    const n = level === 'easy' ? randomInt(rng, 4, 5) : level === 'medium' ? 5 : 6;
    const m = level === 'easy' ? randomInt(rng, 3, 5) : level === 'medium' ? randomInt(rng, 5, 7) : randomInt(rng, 7, 9);
    const wantYes = rng() < 0.5;
    for (let tries = 0; tries < 600; tries++) {
      const g = randomEdges(rng, n, m);
      if (wantYes) {
        const perm = shuffle(rng, range(n));
        return { n, g, h: sortEdges(g.map(([a, b]) => normalize(perm[a - 1], perm[b - 1]))) };
      }
      const h = level === 'hard' ? twoSwitch(rng, g) : randomEdges(rng, n, level === 'easy' ? m + randomInt(rng, 0, 1) : m);
      if (h !== null && findIsomorphism(n, g, h) === null) return { n, g, h };
    }
    return { n: 4, g: [[1, 2], [2, 3], [3, 4]], h: [[1, 2], [1, 3], [1, 4]] };
  },
  build({ n, g, h }) {
    const first = asEdges(g);
    const second = asEdges(h);
    const mapping = findIsomorphism(n, first, second);
    const prompt = `Graph G has ${graphText(n, first)}. Graph H has ${graphText(n, second, true)}. Are G and H isomorphic? Answer Yes or No.`;
    if (mapping !== null) {
      return {
        prompt,
        answerDisplay: 'Yes',
        check: booleanCheckAnswer(true),
        strategy: ISO_STRATEGY,
        steps: [`Matching vertices of equal degree gives the map ${mapping.map((w, i) => `${i + 1} → ${nameOf(w, true)}`).join(', ')}.`, `Every edge of G goes to an edge of H: ${sortEdges(first).map(([a, b]) => `${edgeText([a, b])} → ${nameOf(mapping[a - 1], true)}–${nameOf(mapping[b - 1], true)}`).join(', ')}.`, 'The edge counts agree and all edges match, so G and H are isomorphic.'],
      };
    }
    const dg = degrees(n, first).sort((x, y) => y - x);
    const dh = degrees(n, second).sort((x, y) => y - x);
    const tg = triangles(n, first);
    const th = triangles(n, second);
    const reason = first.length !== second.length ? `G has ${first.length} edges but H has ${second.length}.` : dg.join() !== dh.join() ? `The degree sequences differ: G has (${dg.join(', ')}) and H has (${dh.join(', ')}).` : tg !== th ? `G has ${tg} triangle${tg === 1 ? '' : 's'} but H has ${th}.` : `The edge counts, degree sequences and triangle counts all agree, but checking every relabeling (${Array.from({ length: n }, (_, i) => n - i).reduce((x, y) => x * y, 1)} of them) shows none carries G onto H.`;
    return { prompt, answerDisplay: 'No', check: booleanCheckAnswer(false), strategy: ISO_STRATEGY, steps: [reason, 'An isomorphism invariant differs (or no mapping works), so G and H are not isomorphic.'] };
  },
});

// --- Planarity ----------------------------------------------------------------------------------------------------------------------------------

type PlanarKind = 'faces' | 'maxEdges' | 'named';

interface PlanarMeta extends Record<string, unknown> {
  kind: PlanarKind;
  v: number;
  e: number;
  triangleFree: boolean;
  index: number;
}

const PLANAR_EXAMPLES: { text: string; planar: boolean; why: string }[] = [
  { text: 'the complete graph K4', planar: true, why: 'K4 can be drawn as a triangle with a vertex inside joined to all three corners, with no crossings.' },
  { text: 'the complete graph K5', planar: false, why: 'K5 has v = 5 and e = 10, but a simple planar graph with v ≥ 3 has e ≤ 3v − 6 = 9. So K5 is not planar.' },
  { text: 'the complete graph K6', planar: false, why: 'K6 contains K5, and every subgraph of a planar graph is planar, so K6 is not planar.' },
  { text: 'the complete bipartite graph K2,5', planar: true, why: 'Put the two vertices on opposite sides and the five others between them; the edges do not cross.' },
  { text: 'the complete bipartite graph K3,3', planar: false, why: 'K3,3 has v = 6 and e = 9, but a planar graph with no triangles has e ≤ 2v − 4 = 8. So K3,3 is not planar.' },
  { text: 'the complete bipartite graph K3,4', planar: false, why: 'K3,4 contains K3,3, so it is not planar.' },
  { text: 'the star K1,6', planar: true, why: 'A star is a tree, and every tree is planar.' },
  { text: 'the wheel W6 (a 6-cycle plus a hub)', planar: true, why: 'Draw the hub in the middle of the rim: the spokes do not cross.' },
  { text: 'the cube Q3', planar: true, why: 'Draw one square inside the other and join corresponding corners: no crossings.' },
  { text: 'the complete graph K5 with one edge removed', planar: true, why: 'Removing an edge from K5 leaves 9 edges, and the graph can be drawn without crossings (it is K4 with an extra vertex placed in a face and joined to three vertices).' },
  { text: 'the cycle C9', planar: true, why: 'A cycle is drawn as a polygon.' },
];

const PLANAR_STRATEGY = [
  "Euler's formula: a connected planar graph with v vertices, e edges and f faces (counting the outer face) satisfies v − e + f = 2.",
  'A simple connected planar graph with v ≥ 3 has e ≤ 3v − 6 edges, and e ≤ 2v − 4 if it has no triangles (for example, if it is bipartite).',
  "Kuratowski's theorem: a graph is planar exactly when it has no subdivision of K5 or K3,3. Subgraphs of planar graphs are planar.",
];

const planarity = makeGenerator<PlanarMeta>({
  topic: TOPIC,
  id: 'planarity',
  label: 'Planar Graphs',
  description: "Use Euler's formula to count faces and bound edges, and decide whether well-known graphs are planar.",
  makeMeta(level, rng) {
    if (level === 'easy') {
      const v = randomInt(rng, 4, 12);
      return { kind: 'faces', v, e: randomInt(rng, v, 2 * v - 3), triangleFree: false, index: 0 };
    }
    if (level === 'medium') return { kind: 'maxEdges', v: randomInt(rng, 5, 15), e: 0, triangleFree: rng() < 0.5, index: 0 };
    return { kind: 'named', v: 0, e: 0, triangleFree: false, index: randomInt(rng, 0, PLANAR_EXAMPLES.length - 1) };
  },
  build({ kind, v, e, triangleFree, index }) {
    if (kind === 'faces') {
      return {
        prompt: `A connected planar graph has ${v} vertices and ${e} edges. How many faces does any planar drawing of it have, counting the unbounded outer face?`,
        answerDisplay: String(e - v + 2),
        check: integerCheckAnswer(e - v + 2),
        strategy: PLANAR_STRATEGY,
        steps: [`Euler's formula: v − e + f = 2, so f = 2 − v + e.`, `f = 2 − ${v} + ${e} = ${e - v + 2}.`],
      };
    }
    if (kind === 'maxEdges') {
      const bound = triangleFree ? 2 * v - 4 : 3 * v - 6;
      return {
        prompt: `What is the largest number of edges a simple connected planar graph with ${v} vertices can have${triangleFree ? ', if it has no triangles' : ''}?`,
        answerDisplay: String(bound),
        check: integerCheckAnswer(bound),
        strategy: PLANAR_STRATEGY,
        steps: triangleFree ? [`Every face is bounded by at least 4 edges, so 4f ≤ 2e. With Euler's formula this gives e ≤ 2v − 4.`, `2·${v} − 4 = ${bound}.`] : [`Every face is bounded by at least 3 edges, so 3f ≤ 2e. With Euler's formula this gives e ≤ 3v − 6.`, `3·${v} − 6 = ${bound}. A triangulation reaches this bound.`],
      };
    }
    const example = PLANAR_EXAMPLES[index];
    return { prompt: `Is ${example.text} planar? Answer Yes or No.`, answerDisplay: yesNo(example.planar), check: booleanCheckAnswer(example.planar), strategy: PLANAR_STRATEGY, steps: [example.why, example.planar ? 'So it is planar.' : 'So it is not planar.'] };
  },
});

export const generators: ProblemGeneratorModule[] = [degreesAndHandshake, connectivity, eulerHamilton, coloring, shortestPath, isomorphism, planarity];

// Exposed for tests.
export const _internal = { PLANAR_EXAMPLES, hasHamiltonCircuit, hamiltonCircuit, hasEulerCircuit, hasEulerPath, namedEdges, namedChromatic, triangles, isConnected, NAMED_GRAPHS };
