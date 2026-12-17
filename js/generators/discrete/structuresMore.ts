// Discrete Mathematics, batch 3: relations, graphs, trees and program correctness extras. Every answer is an integer
// computed by the algorithm the lesson teaches.
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';
import type { Built } from './relations.ts';

type Pair = [number, number];
const intBuilt = (prompt: string, answer: number, strategy: string[], steps: string[]): Built => ({ prompt, answerDisplay: String(answer), check: integerCheckAnswer(answer), strategy, steps });
const LETTERS = 'ABCDEFGHIJ';
const rowsText = (M: number[][]): string => M.map((row) => `[${row.join(' ')}]`).join(' ');
const tupleText = (t: number[]): string => `(${t.join(', ')})`;
const distinctRandom = (rng: Rng, pool: number[][], count: number): number[][] => shuffle(rng, pool).slice(0, count);

// ============================ RELATIONS =====================================================================================

// --- n-ary relations and databases ----------------------------------------------------------------------------------------------------

interface DatabaseMeta extends Record<string, unknown> {
  kind: 'select' | 'project' | 'join';
  R: number[][];
  S: number[][];
  col: number;
  val: number;
  keep: number[];
}
export const FIELD = ['A', 'B', 'C'];
export function databaseAnswer(m: { kind: string; R: number[][]; S: number[][]; col: number; val: number; keep: number[] }): number {
  if (m.kind === 'select') return m.R.filter((t) => t[m.col] === m.val).length;
  if (m.kind === 'project') return new Set(m.R.map((t) => m.keep.map((c) => t[c]).join(','))).size;
  let count = 0;
  for (const r of m.R) for (const s of m.S) if (r[1] === s[0]) count++;
  return count;
}

export const databaseOps = makeGenerator<DatabaseMeta>({
  topic: 'relations',
  id: 'databaseOps',
  label: 'n-ary Relations and Databases',
  description: 'Selection, projection and join on relations stored as tables of tuples.',
  makeMeta(level, rng) {
    if (level === 'easy' || level === 'medium') {
      const all: number[][] = [];
      for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 1; c <= 3; c++) all.push([a, b, c]);
      const R = distinctRandom(rng, all, level === 'easy' ? 6 : 8).sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
      const keep = shuffle(rng, [0, 1, 2]).slice(0, 2).sort();
      return { kind: level === 'easy' ? 'select' : 'project', R, S: [], col: randomInt(rng, 0, 2), val: randomInt(rng, 1, 3), keep };
    }
    const all: number[][] = [];
    for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) all.push([a, b]);
    const R = distinctRandom(rng, all, 6).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const S = distinctRandom(rng, all, 6).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return { kind: 'join', R, S, col: 0, val: 0, keep: [] };
  },
  build(meta) {
    const answer = databaseAnswer(meta);
    const table = (name: string, fields: string[], rows: number[][]) => `${name}(${fields.join(', ')}) = {${rows.map(tupleText).join(', ')}}`;
    if (meta.kind === 'select') {
      const hits = meta.R.filter((t) => t[meta.col] === meta.val);
      return intBuilt(`The 3-ary relation ${table('R', FIELD, meta.R)} has fields A, B, C. The selection operator keeps the tuples satisfying a condition. How many tuples are in the selection of R where ${FIELD[meta.col]} = ${meta.val}?`, answer, ['Selection keeps exactly the tuples that satisfy the condition. Check each tuple.'], [hits.length === 0 ? 'No tuple has that value.' : `The matching tuples are ${hits.map(tupleText).join(', ')}.`, `There are ${answer}.`]);
    }
    if (meta.kind === 'project') {
      const projected = [...new Set(meta.R.map((t) => meta.keep.map((c) => t[c]).join(',')))];
      return intBuilt(`The 3-ary relation ${table('R', FIELD, meta.R)} has fields A, B, C. The projection onto fields ${meta.keep.map((c) => FIELD[c]).join(' and ')} keeps only those two fields of each tuple (a relation is a set, so repeated tuples count once). How many tuples does the projection have?`, answer, ['Delete the other field from every tuple and then remove duplicates.'], [`The projected tuples are ${meta.R.map((t) => `(${meta.keep.map((c) => t[c]).join(', ')})`).join(', ')}.`, `Without repeats there are ${projected.length}: ${projected.map((p) => `(${p.split(',').join(', ')})`).join(', ')}.`]);
    }
    const pairs: string[] = [];
    for (const r of meta.R) for (const s of meta.S) if (r[1] === s[0]) pairs.push(`(${r[0]}, ${r[1]}, ${s[1]})`);
    return intBuilt(`Let ${table('R', ['A', 'B'], meta.R)} and ${table('S', ['B', 'C'], meta.S)}. The join of R and S combines each tuple (a, b) of R with each tuple (b, c) of S that has the same B value into (a, b, c). How many tuples are in the join?`, answer, ['For each tuple of R, count the tuples of S whose first field equals its second field, and add up.'], [pairs.length === 0 ? 'No tuples match.' : `The joined tuples are ${pairs.join(', ')}.`, `There are ${answer} of them.`]);
  },
});

// --- Warshall's algorithm ---------------------------------------------------------------------------------------------------------------

interface WarshallMeta extends Record<string, unknown> {
  n: number;
  edges: Pair[];
  k: number;
}
export function warshallStep(n: number, edges: Pair[], k: number): number[][] {
  const W = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (const [a, b] of edges) W[a - 1][b - 1] = 1;
  for (let m = 0; m < k; m++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (W[i][m] && W[m][j]) W[i][j] = 1;
  return W;
}

export const warshallClosure = makeGenerator<WarshallMeta>({
  topic: 'relations',
  id: 'warshall',
  label: 'Warshall’s Algorithm',
  description: 'Count the pairs in the matrix Wₖ after k rounds of Warshall’s algorithm.',
  makeMeta(level, rng) {
    const n = level === 'hard' ? 5 : 4;
    const all: Pair[] = [];
    for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) if (a !== b) all.push([a, b]);
    const edges = shuffle(rng, all).slice(0, randomInt(rng, n, n + 2)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return { n, edges, k: level === 'easy' ? 2 : level === 'medium' ? 3 : n };
  },
  build({ n, edges, k }) {
    const W = warshallStep(n, edges, k);
    const count = W.flat().reduce((a, b) => a + b, 0);
    const base = warshallStep(n, edges, 0).flat().reduce((a, b) => a + b, 0);
    return intBuilt(
      `A relation R on {1, …, ${n}} is ${edges.map(([a, b]) => `(${a}, ${b})`).join(', ')}. Warshall’s algorithm starts with W₀ = M_R and, for k = 1, 2, …, forms Wₖ by setting entry (i, j) to 1 whenever it is already 1 or both (i, k) and (k, j) are 1 in W${'ₖ₋₁'}. How many 1s are in W${'₀₁₂₃₄₅₆₇₈₉'[k]}?`,
      count,
      ['Wₖ has a 1 at (i, j) exactly when there is a path from i to j using only the elements 1, …, k as intermediate stops. Update the matrix one value of k at a time.'],
      [`W₀ = ${rowsText(warshallStep(n, edges, 0))}, with ${base} ones.`, ...Array.from({ length: k }, (_, i) => `After k = ${i + 1}: ${rowsText(warshallStep(n, edges, i + 1))}.`).slice(-2), `W${'₀₁₂₃₄₅₆₇₈₉'[k]} has ${count} ones.`],
    );
  },
});

// --- Topological sorting -------------------------------------------------------------------------------------------------------------

interface TopoMeta extends Record<string, unknown> {
  n: number;
  edges: Pair[];
}
export function countLinearExtensions(n: number, edges: Pair[]): number {
  const pred = Array.from({ length: n }, () => 0);
  for (const [a, b] of edges) pred[b - 1] |= 1 << (a - 1);
  const ways = Array<number>(1 << n).fill(0);
  ways[0] = 1;
  for (let mask = 0; mask < 1 << n; mask++) {
    if (!ways[mask]) continue;
    for (let v = 0; v < n; v++) if (!(mask & (1 << v)) && (pred[v] & mask) === pred[v]) ways[mask | (1 << v)] += ways[mask];
  }
  return ways[(1 << n) - 1];
}

export const topologicalSort = makeGenerator<TopoMeta>({
  topic: 'relations',
  id: 'topologicalSort',
  label: 'Topological Sorting',
  description: 'Count the orders in which tasks with prerequisites can be done.',
  makeMeta(level, rng) {
    const n = level === 'easy' ? 4 : level === 'medium' ? 5 : 6;
    const all: Pair[] = [];
    for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) all.push([a, b]);
    const edges = shuffle(rng, all).slice(0, randomInt(rng, n - 1, n + 1)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return { n, edges };
  },
  build({ n, edges }) {
    const answer = countLinearExtensions(n, edges);
    const indeg = Array(n).fill(0);
    for (const [, b] of edges) indeg[b - 1]++;
    const free = indeg.map((d, i) => (d === 0 ? i + 1 : -1)).filter((x) => x > 0);
    return intBuilt(
      `Tasks 1, …, ${n} must be done one at a time. The prerequisites are ${edges.map(([a, b]) => `${a} before ${b}`).join(', ')}. In how many different orders can all the tasks be done? (A topological sort is such an order.)`,
      answer,
      ['A valid order is a topological sort of the prerequisite graph. Build orders by repeatedly choosing any task whose prerequisites are all done, and count the ways.'],
      [`The tasks with no prerequisites are ${free.join(', ')}; the order can start with any of them.`, `Continuing to branch on every task that becomes available, there are ${answer} valid orders in all.`],
    );
  },
});

// --- Hasse diagrams -----------------------------------------------------------------------------------------------------------------

interface HasseMeta extends Record<string, unknown> {
  elements: number[];
}
export function hasseEdges(elements: number[]): Pair[] {
  const out: Pair[] = [];
  for (const a of elements) for (const b of elements) {
    if (a !== b && b % a === 0 && !elements.some((c) => c !== a && c !== b && c % a === 0 && b % c === 0)) out.push([a, b]);
  }
  return out;
}

export const hasseDiagram = makeGenerator<HasseMeta>({
  topic: 'relations',
  id: 'hasseEdges',
  label: 'Edges of a Hasse Diagram',
  description: 'Count the covering pairs of a divisibility order, which are the edges of its Hasse diagram.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const n = randomChoice(rng, [12, 18, 20, 24, 30, 36, 40, 42]);
      return { elements: Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0) };
    }
    if (level === 'medium') {
      const top = randomInt(rng, 8, 14);
      return { elements: Array.from({ length: top }, (_, i) => i + 1) };
    }
    return { elements: shuffle(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30, 36]).slice(0, 9).sort((a, b) => a - b) };
  },
  build({ elements }) {
    const edges = hasseEdges(elements);
    return intBuilt(
      `Consider the set {${elements.join(', ')}} ordered by divisibility (a ≤ b when a divides b). In the Hasse diagram, an edge joins a to b when b covers a: a divides b, a ≠ b, and no other element c of the set has a | c | b. How many edges does the Hasse diagram have?`,
      edges.length,
      ['For each pair a | b with a ≠ b, check whether some element of the set lies strictly between them. If none does, (a, b) is an edge.'],
      [`The covering pairs are ${edges.map(([a, b]) => `${a}–${b}`).join(', ') || 'none'}.`, `That is ${edges.length} edge${edges.length === 1 ? '' : 's'}.`],
    );
  },
});

// ============================ GRAPHS ========================================================================================

interface MatrixMeta extends Record<string, unknown> {
  kind: 'edges' | 'oddDegree' | 'common';
  n: number;
  edges: Pair[];
  u: number;
  v: number;
}
export function adjacencyOf(n: number, edges: Pair[]): number[][] {
  const A = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (const [a, b] of edges) { A[a - 1][b - 1] = 1; A[b - 1][a - 1] = 1; }
  return A;
}
export function randomSimpleGraph(rng: Rng, n: number, lo: number, hi: number): Pair[] {
  const all: Pair[] = [];
  for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) all.push([a, b]);
  return shuffle(rng, all).slice(0, randomInt(rng, lo, hi)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
}

export const graphMatrices = makeGenerator<MatrixMeta>({
  topic: 'graphs',
  id: 'graphMatrices',
  label: 'Adjacency and Incidence Matrices',
  description: 'Read edges, degrees and common neighbours from matrices of a graph.',
  makeMeta(level, rng) {
    const n = level === 'easy' ? 5 : 6;
    const edges = randomSimpleGraph(rng, n, n, n + 3);
    const [u, v] = shuffle(rng, Array.from({ length: n }, (_, i) => i + 1)).slice(0, 2);
    return { kind: level === 'easy' ? 'edges' : level === 'medium' ? 'oddDegree' : 'common', n, edges, u: Math.min(u, v), v: Math.max(u, v) };
  },
  build({ kind, n, edges, u, v }) {
    const A = adjacencyOf(n, edges);
    if (kind === 'edges') {
      const ones = A.flat().reduce((a, b) => a + b, 0);
      return intBuilt(`A simple undirected graph on vertices 1, …, ${n} has adjacency matrix ${rowsText(A)} (rows listed in order). How many edges does it have?`, edges.length, ['In the adjacency matrix of a simple undirected graph each edge appears twice (at (i, j) and (j, i)), so the number of edges is half the number of 1s.'], [`The matrix has ${ones} ones.`, `${ones}/2 = ${edges.length} edges.`]);
    }
    if (kind === 'oddDegree') {
      const M: number[][] = Array.from({ length: n }, (_, i) => edges.map(([a, b]) => (a === i + 1 || b === i + 1 ? 1 : 0)));
      const degrees = M.map((row) => row.reduce((a, b) => a + b, 0));
      const odd = degrees.filter((d) => d % 2 === 1).length;
      return intBuilt(`A simple graph has the incidence matrix ${rowsText(M)}: rows are the vertices 1, …, ${n}, columns are the edges, and an entry is 1 when the vertex is an endpoint of the edge. How many vertices have odd degree?`, odd, ['In an incidence matrix the degree of a vertex is the sum of its row.'], [`The row sums, which are the degrees of vertices 1 to ${n}, are ${degrees.join(', ')}.`, `${odd} of them are odd.`]);
    }
    const common = A[u - 1].reduce((s, x, w) => s + (x && A[v - 1][w] ? 1 : 0), 0);
    return intBuilt(`A simple undirected graph on vertices 1, …, ${n} has adjacency matrix ${rowsText(A)}. How many vertices are adjacent to both vertex ${u} and vertex ${v}?`, common, ['A common neighbour w has a 1 in both rows u and v at column w. Count the columns where both rows have a 1 (this is the (u, v) entry of A²).'], [`Row ${u} is [${A[u - 1].join(' ')}] and row ${v} is [${A[v - 1].join(' ')}].`, `Both are 1 in ${common} column${common === 1 ? '' : 's'}.`]);
  },
});

interface MatchMeta extends Record<string, unknown> {
  kind: 'matching' | 'deficiency';
  adj: number[][];
  m: number;
}
export function maxMatching(adj: number[][], m: number): number {
  const owner = Array<number>(m).fill(-1);
  const tryAssign = (left: number, seen: boolean[]): boolean => {
    for (const r of adj[left]) {
      if (seen[r]) continue;
      seen[r] = true;
      if (owner[r] < 0 || tryAssign(owner[r], seen)) { owner[r] = left; return true; }
    }
    return false;
  };
  let size = 0;
  for (let l = 0; l < adj.length; l++) if (tryAssign(l, Array<boolean>(m).fill(false))) size++;
  return size;
}

export const hallMatching = makeGenerator<MatchMeta>({
  topic: 'graphs',
  id: 'hallMatching',
  label: 'Matchings and Hall’s Theorem',
  description: 'The size of a maximum matching in a bipartite graph, and how far Hall’s condition fails.',
  makeMeta(level, rng) {
    const n = level === 'easy' ? 3 : level === 'medium' ? 4 : 5;
    const m = level === 'easy' ? 3 : 5;
    const adj = Array.from({ length: n }, () => shuffle(rng, Array.from({ length: m }, (_, i) => i)).slice(0, randomInt(rng, 1, level === 'hard' ? 2 : 3)).sort((a, b) => a - b));
    return { kind: level === 'hard' ? 'deficiency' : 'matching', adj, m };
  },
  build({ kind, adj, m }) {
    const size = maxMatching(adj, m);
    const list = adj.map((nbrs, i) => `applicant ${i + 1} can do ${nbrs.map((j) => `job ${LETTERS[j]}`).join(', ')}`).join('; ');
    const strategy = ['A matching gives each applicant at most one job and each job at most one applicant. Build one greedily and then improve it by re-routing (augmenting paths) until you cannot. Hall’s theorem says all n applicants can be matched exactly when every set S of applicants has at least |S| jobs among them.'];
    if (kind === 'matching') {
      return intBuilt(`Applicants and jobs form a bipartite graph: ${list}. What is the largest number of applicants that can be assigned different jobs (the size of a maximum matching)?`, size, strategy, [`Try assignments, re-routing an applicant to a different job whenever that frees a job for someone else.`, `The most that can be matched is ${size}.`]);
    }
    return intBuilt(`Applicants and jobs form a bipartite graph: ${list}. By Hall’s theorem, the number of applicants that cannot be matched in a maximum matching equals the largest value of |S| − |N(S)| over sets S of applicants (and 0 if this is never positive). How many applicants are left unmatched by a maximum matching?`, adj.length - size, strategy, [`A maximum matching has ${size} pairs among ${adj.length} applicants.`, `So ${adj.length} − ${size} = ${adj.length - size} applicant${adj.length - size === 1 ? ' is' : 's are'} left out.`]);
  },
});

interface DirectedMeta extends Record<string, unknown> {
  kind: 'degree' | 'reach' | 'scc';
  n: number;
  arcs: Pair[];
  v: number;
  inDeg: boolean;
}
export function reachMatrix(n: number, arcs: Pair[]): boolean[][] {
  const R = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j));
  for (const [a, b] of arcs) R[a - 1][b - 1] = true;
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (R[i][k] && R[k][j]) R[i][j] = true;
  return R;
}
export function stronglyConnectedCount(n: number, arcs: Pair[]): number {
  const R = reachMatrix(n, arcs);
  const seen = Array<boolean>(n).fill(false);
  let count = 0;
  for (let i = 0; i < n; i++) {
    if (seen[i]) continue;
    count++;
    for (let j = 0; j < n; j++) if (R[i][j] && R[j][i]) seen[j] = true;
  }
  return count;
}

export const directedGraphs = makeGenerator<DirectedMeta>({
  topic: 'graphs',
  id: 'directedGraphs',
  label: 'Directed Graphs',
  description: 'In- and out-degrees, reachability, and strongly connected components.',
  makeMeta(level, rng) {
    const n = level === 'easy' ? 5 : level === 'medium' ? 6 : 6;
    const all: Pair[] = [];
    for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) if (a !== b) all.push([a, b]);
    const arcs = shuffle(rng, all).slice(0, randomInt(rng, n + (level === 'hard' ? 1 : 0), n + 3)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return { kind: level === 'easy' ? 'degree' : level === 'medium' ? 'reach' : 'scc', n, arcs, v: randomInt(rng, 1, n), inDeg: rng() < 0.5 };
  },
  build({ kind, n, arcs, v, inDeg }) {
    const list = arcs.map(([a, b]) => `${a}→${b}`).join(', ');
    if (kind === 'degree') {
      const answer = arcs.filter(([a, b]) => (inDeg ? b : a) === v).length;
      const which = inDeg ? 'in-degree (arcs entering)' : 'out-degree (arcs leaving)';
      return intBuilt(`A directed graph on vertices 1, …, ${n} has the arcs ${list}. What is the ${which} of vertex ${v}?`, answer, ['The in-degree counts arcs ending at the vertex, and the out-degree counts arcs starting there.'], [`The arcs ${inDeg ? 'ending' : 'starting'} at ${v} are ${arcs.filter(([a, b]) => (inDeg ? b : a) === v).map(([a, b]) => `${a}→${b}`).join(', ') || 'none'}.`, `The ${inDeg ? 'in' : 'out'}-degree is ${answer}.`]);
    }
    if (kind === 'reach') {
      const R = reachMatrix(n, arcs);
      const others = R[v - 1].map((r, j) => (r && j !== v - 1 ? j + 1 : -1)).filter((x) => x > 0);
      return intBuilt(`A directed graph on vertices 1, …, ${n} has the arcs ${list}. How many vertices other than ${v} can be reached from vertex ${v} by following arcs?`, others.length, ['Follow arcs outward from the start vertex, adding each new vertex you find, until nothing new appears (a search).'], [`Starting from ${v}, the reachable vertices are ${others.join(', ') || 'none'}.`, `That is ${others.length}.`]);
    }
    const R = reachMatrix(n, arcs);
    const groups: number[][] = [];
    const seen = Array<boolean>(n).fill(false);
    for (let i = 0; i < n; i++) {
      if (seen[i]) continue;
      const g = [];
      for (let j = 0; j < n; j++) if (R[i][j] && R[j][i]) { seen[j] = true; g.push(j + 1); }
      groups.push(g);
    }
    return intBuilt(`A directed graph on vertices 1, …, ${n} has the arcs ${list}. A strongly connected component is a largest set of vertices in which every vertex can reach every other. How many strongly connected components does it have?`, groups.length, ['Two vertices are in the same component when each can reach the other. Group the vertices this way (a single vertex with no cycle through it is its own component).'], [`The components are ${groups.map((g) => `{${g.join(', ')}}`).join(', ')}.`, `That is ${groups.length} component${groups.length === 1 ? '' : 's'}.`]);
  },
});

interface FlowMeta extends Record<string, unknown> {
  n: number;
  edges: Array<[number, number, number]>;
}
export function maxFlowValue(n: number, edges: Array<[number, number, number]>): number {
  const cap = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (const [u, v, c] of edges) cap[u][v] += c;
  let flow = 0;
  for (;;) {
    const parent = Array<number>(n).fill(-1);
    parent[0] = 0;
    const queue = [0];
    for (let q = 0; q < queue.length && parent[n - 1] < 0; q++) for (let v = 0; v < n; v++) if (parent[v] < 0 && cap[queue[q]][v] > 0) { parent[v] = queue[q]; queue.push(v); }
    if (parent[n - 1] < 0) return flow;
    let bottleneck = Infinity;
    for (let v = n - 1; v !== 0; v = parent[v]) bottleneck = Math.min(bottleneck, cap[parent[v]][v]);
    for (let v = n - 1; v !== 0; v = parent[v]) { cap[parent[v]][v] -= bottleneck; cap[v][parent[v]] += bottleneck; }
    flow += bottleneck;
  }
}

export const networkFlow = makeGenerator<FlowMeta>({
  topic: 'graphs',
  id: 'maxFlow',
  label: 'Maximum Flow',
  description: 'The value of a maximum flow in a small network, which equals the capacity of a minimum cut.',
  makeMeta(level, rng) {
    const n = level === 'easy' ? 5 : level === 'medium' ? 6 : 7;
    for (;;) {
      const all: Array<[number, number]> = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (!(a === 0 && b === n - 1)) all.push([a, b]);
      const chosen = shuffle(rng, all).slice(0, randomInt(rng, n + 1, n + 3));
      const edges = chosen.map(([a, b]): [number, number, number] => [a, b, randomInt(rng, 1, level === 'easy' ? 6 : 9)]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      if (maxFlowValue(n, edges) > 0) return { n, edges };
    }
  },
  build({ n, edges }) {
    const value = maxFlowValue(n, edges);
    const name = (i: number): string => (i === 0 ? 's' : i === n - 1 ? 't' : LETTERS[i - 1]);
    return intBuilt(
      `A network has source s and sink t. Its directed edges, with capacities, are ${edges.map(([a, b, c]) => `${name(a)}→${name(b)} (${c})`).join(', ')}. What is the value of a maximum flow from s to t?`,
      value,
      ['Repeatedly find a path from s to t with spare capacity and push as much as its smallest edge allows (augmenting paths), until none is left. By the max-flow min-cut theorem the answer equals the smallest total capacity of edges leaving a set containing s but not t.'],
      [`Pushing flow along augmenting paths until no path with spare capacity remains gives a total of ${value}.`, `A cut with capacity ${value} confirms that no larger flow is possible.`],
    );
  },
});

// ============================ TREES =========================================================================================

interface PrimMeta extends Record<string, unknown> {
  n: number;
  edges: Array<[number, number, number]>;
  k: number;
}
export function primOrder(n: number, edges: Array<[number, number, number]>): Array<[number, number, number]> {
  const inTree = new Set([0]);
  const order: Array<[number, number, number]> = [];
  while (inTree.size < n) {
    let best: [number, number, number] | null = null;
    for (const e of edges) {
      if (inTree.has(e[0]) === inTree.has(e[1])) continue;
      if (best === null || e[2] < best[2]) best = e;
    }
    if (best === null) break;
    order.push(best);
    inTree.add(best[0]);
    inTree.add(best[1]);
  }
  return order;
}

export const primsAlgorithm = makeGenerator<PrimMeta>({
  topic: 'trees',
  id: 'prim',
  label: 'Prim’s Algorithm',
  description: 'The weight of the k-th edge Prim’s algorithm adds, starting from vertex A.',
  makeMeta(level, rng) {
    const n = level === 'easy' ? 5 : level === 'medium' ? 6 : 7;
    for (;;) {
      const all: Pair[] = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) all.push([a, b]);
      const chosen = shuffle(rng, all).slice(0, randomInt(rng, n + 1, n + 4));
      const weights = shuffle(rng, Array.from({ length: chosen.length }, (_, i) => i + 1));
      const edges = chosen.map(([a, b], i): [number, number, number] => [a, b, weights[i]]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      if (primOrder(n, edges).length === n - 1) return { n, edges, k: level === 'easy' ? 1 : level === 'medium' ? randomInt(rng, 2, 3) : randomInt(rng, 4, n - 1) };
    }
  },
  build({ n, edges, k }) {
    const order = primOrder(n, edges);
    const ordinal = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'][k];
    return intBuilt(
      `A weighted graph has vertices ${LETTERS.slice(0, n).split('').join(', ')} and edges ${edges.map(([a, b, w]) => `${LETTERS[a]}${LETTERS[b]} (${w})`).join(', ')}. Prim’s algorithm starts from vertex A and repeatedly adds the cheapest edge joining a vertex in the tree to a vertex outside it. What is the weight of the ${ordinal} edge it adds?`,
      order[k - 1][2],
      ['Keep the set of tree vertices. At each step look at every edge with exactly one end in the tree and take the lightest one.'],
      order.slice(0, k).map(([a, b, w], i) => `Step ${i + 1}: add ${LETTERS[a]}${LETTERS[b]} with weight ${w}.`),
    );
  },
});

interface BacktrackMeta extends Record<string, unknown> {
  kind: 'queens' | 'queensFixed' | 'subsetSum';
  n: number;
  col: number;
  nums: number[];
  target: number;
}
export function countQueens(n: number, firstCol: number | null): number {
  const cols: number[] = [];
  let count = 0;
  const place = (row: number): void => {
    if (row === n) { count++; return; }
    for (let c = 0; c < n; c++) {
      if (row === 0 && firstCol !== null && c !== firstCol) continue;
      if (cols.every((cc, r) => cc !== c && Math.abs(cc - c) !== row - r)) { cols.push(c); place(row + 1); cols.pop(); }
    }
  };
  place(0);
  return count;
}
export function countSubsets(nums: number[], target: number): number {
  const go = (i: number, left: number): number => (left === 0 ? 1 : i === nums.length || left < 0 ? 0 : go(i + 1, left - nums[i]) + go(i + 1, left));
  // The empty subset has sum 0, so a target of 0 is never used; the recursion above stops as soon as the sum is reached.
  return target > 0 ? go(0, target) : 0;
}

export const backtracking = makeGenerator<BacktrackMeta>({
  topic: 'trees',
  id: 'backtracking',
  label: 'Backtracking',
  description: 'Count the solutions found by exploring a search tree: n-queens placements and subsets with a given sum.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'queens', n: randomChoice(rng, [4, 5, 6]), col: 0, nums: [], target: 0 };
    if (level === 'medium') {
      const n = randomChoice(rng, [5, 6, 7]);
      return { kind: 'queensFixed', n, col: randomInt(rng, 0, n - 1), nums: [], target: 0 };
    }
    const nums = shuffle(rng, Array.from({ length: 15 }, (_, i) => i + 2)).slice(0, randomInt(rng, 7, 9)).sort((a, b) => a - b);
    const picked = shuffle(rng, nums).slice(0, randomInt(rng, 2, 4));
    return { kind: 'subsetSum', n: 0, col: 0, nums, target: picked.reduce((a, b) => a + b, 0) };
  },
  build({ kind, n, col, nums, target }) {
    if (kind === 'subsetSum') {
      const answer = countSubsets(nums, target);
      return intBuilt(`How many subsets of {${nums.join(', ')}} have elements that add up to exactly ${target}? (Backtracking tries to include or skip each element in turn and abandons a branch once the sum is too large.)`, answer, ['Search the include/skip tree. Stop a branch when the running total exceeds the target, count it when the total equals the target.'], [`Exploring the tree and discarding every branch whose sum goes over ${target}, the subsets found add to ${target} exactly ${answer} time${answer === 1 ? '' : 's'}.`]);
    }
    const fixed = kind === 'queensFixed';
    const answer = countQueens(n, fixed ? col : null);
    return intBuilt(
      `In how many ways can ${n} queens be placed on a ${n} × ${n} chessboard so that no two attack each other (no two in the same row, column or diagonal)${fixed ? `, if the queen in the first row must be in column ${col + 1}` : ''}?`,
      answer,
      ['Place queens row by row. In each row try every column not attacked by an earlier queen; if a row has no safe column, backtrack to the previous row and try its next column.'],
      [`Searching the tree of safe placements row by row${fixed ? ` with the first queen in column ${col + 1}` : ''} reaches ${answer} complete placement${answer === 1 ? '' : 's'}.`],
    );
  },
});

type Tree = number | Tree[];
interface GameMeta extends Record<string, unknown> {
  kind: 'minimax' | 'alphabeta';
  tree: Tree;
}
export function minimaxValue(t: Tree, maximizing: boolean): number {
  if (typeof t === 'number') return t;
  const values = t.map((c) => minimaxValue(c, !maximizing));
  return maximizing ? Math.max(...values) : Math.min(...values);
}
export function alphaBetaLeaves(t: Tree): number {
  let leaves = 0;
  const go = (node: Tree, maximizing: boolean, alpha: number, beta: number): number => {
    if (typeof node === 'number') { leaves++; return node; }
    let best = maximizing ? -Infinity : Infinity;
    for (const child of node) {
      const value = go(child, !maximizing, alpha, beta);
      if (maximizing) { best = Math.max(best, value); alpha = Math.max(alpha, best); } else { best = Math.min(best, value); beta = Math.min(beta, best); }
      if (alpha >= beta) break;
    }
    return best;
  };
  go(t, true, -Infinity, Infinity);
  return leaves;
}
const treeText = (t: Tree): string => (typeof t === 'number' ? String(t) : `[${t.map(treeText).join(', ')}]`);
function randomTree(rng: Rng, depth: number, branch: number): Tree {
  return depth === 0 ? randomInt(rng, 1, 9) : Array.from({ length: branch }, () => randomTree(rng, depth - 1, branch));
}

export const gameTrees = makeGenerator<GameMeta>({
  topic: 'trees',
  id: 'gameTrees',
  label: 'Game Trees and Minimax',
  description: 'The value of a game tree under optimal play, and how many leaves alpha–beta pruning examines.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'minimax', tree: randomTree(rng, 2, 3) };
    if (level === 'medium') return { kind: 'minimax', tree: randomTree(rng, 3, 2) };
    return { kind: 'alphabeta', tree: randomTree(rng, 3, 3) };
  },
  build({ kind, tree }) {
    const intro = `A game tree is written as nested lists, with the leaf values shown as numbers (the payoff to the first player, called MAX). MAX moves at the root, and the players alternate between MAX and MIN (who wants the payoff small) at each level. The tree is ${treeText(tree)}.`;
    if (kind === 'minimax') {
      const value = minimaxValue(tree, true);
      return intBuilt(`${intro} If both players play optimally, what is the value of the game at the root?`, value, ['Work from the leaves up. At a MAX node take the largest child value, and at a MIN node the smallest.'], [`Evaluating each level from the bottom, the root (a MAX node) gets value ${value}.`]);
    }
    const leaves = alphaBetaLeaves(tree);
    return intBuilt(`${intro} Alpha–beta pruning evaluates children from left to right, starting with α = −∞ and β = +∞, and stops examining a node’s remaining children as soon as α ≥ β. How many of the leaves does it examine?`, leaves, ['Track α (the best value MAX can already guarantee) and β (the best MIN can). At a node, once α ≥ β the remaining children cannot change the result, so they are skipped along with everything beneath them.'], [`Running the search left to right and cutting off whenever α ≥ β, it looks at ${leaves} of the ${(tree as Tree[]).length ** 3} leaves.`, `The root value is still ${minimaxValue(tree, true)}, the same as plain minimax.`]);
  },
});

// ============================ INDUCTION: PROGRAM CORRECTNESS ================================================================

interface LoopMeta extends Record<string, unknown> {
  kind: 'sumLoop' | 'fastPower' | 'invariant';
  a: number;
  b: number;
  n: number;
  m: number;
}
export function runSumLoop(a: number, b: number, n: number): number {
  let s = 0;
  for (let i = 1; i <= n; i++) s += a * i + b;
  return s;
}
export function runFastPower(base: number, exp: number, m: number): number {
  let r = 1, x = base % m, e = exp;
  while (e > 0) { if (e % 2 === 1) r = (r * x) % m; x = (x * x) % m; e = Math.floor(e / 2); }
  return r;
}
export function runMultiplyLoop(a: number, b: number): { product: number; invariants: number[] } {
  let p = 0, q = a, r = b;
  const invariants = [p + q * r];
  while (r > 0) {
    if (r % 2 === 1) p += q;
    q *= 2;
    r = Math.floor(r / 2);
    invariants.push(p + q * r);
  }
  return { product: p, invariants };
}

export const loopInvariants = makeGenerator<LoopMeta>({
  topic: 'induction',
  id: 'loopInvariants',
  label: 'Loop Invariants and Program Correctness',
  description: 'Trace small loops, and find the quantity a correct loop keeps constant.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'sumLoop', a: randomInt(rng, 1, 4), b: randomInt(rng, 0, 5), n: randomInt(rng, 3, 8), m: 0 };
    if (level === 'medium') return { kind: 'fastPower', a: randomInt(rng, 2, 9), b: randomInt(rng, 5, 30), n: 0, m: randomInt(rng, 7, 40) };
    return { kind: 'invariant', a: randomInt(rng, 3, 15), b: randomInt(rng, 5, 25), n: 0, m: 0 };
  },
  build({ kind, a, b, n, m }) {
    if (kind === 'sumLoop') {
      const s = runSumLoop(a, b, n);
      const terms = Array.from({ length: n }, (_, i) => a * (i + 1) + b);
      return intBuilt(`Consider the program: s = 0; for i = 1 to ${n}: s = s + (${a === 1 ? 'i' : `${a}·i`}${b === 0 ? '' : ` + ${b}`}). What is the value of s when the loop ends? (The invariant is that after k passes s equals the sum of the first k terms.)`, s, ['Trace the loop. After pass k, s holds the sum of the first k terms: the invariant is true before the loop (s = 0, an empty sum), each pass keeps it true, and at the end k = n.'], [`The terms added are ${terms.join(', ')}.`, `Their sum is ${s}.`]);
    }
    if (kind === 'fastPower') {
      const r = runFastPower(a, b, m);
      return intBuilt(`Consider the program: r = 1; x = ${a}; e = ${b}; while e > 0: (if e is odd, r = (r·x) mod ${m}); x = (x·x) mod ${m}; e = e div 2. Its invariant is that r · x^e ≡ ${a}^${b} (mod ${m}) at the start of every pass. What is r when the loop ends?`, r, ['Trace the loop. At the end e = 0, so the invariant says r · x⁰ ≡ a^b, which means r is the answer: the loop computes a^b mod m.'], [`When the loop stops, e = 0 and the invariant gives r ≡ ${a}^${b} (mod ${m}).`, `Tracing it through the binary digits of ${b} gives r = ${r}.`]);
    }
    const { product, invariants } = runMultiplyLoop(a, b);
    return intBuilt(`Consider the program: p = 0; q = ${a}; r = ${b}; while r > 0: (if r is odd, p = p + q); q = 2q; r = r div 2. The quantity p + q·r has the same value at the start of every pass. What is that value?`, invariants[0], ['Compute p + q·r before the loop starts: p = 0, so the invariant equals the product of the starting q and r. Each pass preserves it, so it equals that number at every pass and the loop ends with p = a·b.'], [`Before the first pass p + q·r = 0 + ${a}·${b} = ${a * b}.`, `Every pass keeps this value (checked: ${invariants.slice(0, 4).join(', ')}${invariants.length > 4 ? ', …' : ''}), and at the end r = 0, so p = ${product}.`]);
  },
});

export const generators: ProblemGeneratorModule[] = [
  databaseOps, warshallClosure, topologicalSort, hasseDiagram, graphMatrices, hallMatching, directedGraphs, networkFlow, primsAlgorithm, backtracking, gameTrees, loopInvariants,
];
