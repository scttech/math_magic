// Pure graph logic for the graph sandbox: analysis (degrees, components, bipartite, Euler) and step-by-step
// frames for BFS, DFS, Dijkstra, Prim and Kruskal. Nothing here touches the DOM, so it is easy to test.

export interface GNode {
  x: number;
  y: number;
}
export interface GEdge {
  u: number;
  v: number;
  w: number;
}
export interface Graph {
  nodes: GNode[];
  edges: GEdge[];
  directed: boolean;
}

export const labelOf = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1));

/** Whether an edge between u and v (in that direction, if directed) already exists. */
export function hasEdge(g: Graph, u: number, v: number): boolean {
  return g.edges.some((e) => (e.u === u && e.v === v) || (!g.directed && e.u === v && e.v === u));
}

/** Out-neighbours (all neighbours if undirected) of u as [vertex, edge index], in vertex order. */
export function neighbours(g: Graph, u: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  g.edges.forEach((e, i) => {
    if (e.u === u) out.push([e.v, i]);
    else if (!g.directed && e.v === u) out.push([e.u, i]);
  });
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

export function degrees(g: Graph): { degree: number[]; inDeg: number[]; outDeg: number[] } {
  const inDeg = Array<number>(g.nodes.length).fill(0);
  const outDeg = Array<number>(g.nodes.length).fill(0);
  for (const e of g.edges) {
    outDeg[e.u]++;
    inDeg[e.v]++;
  }
  const degree = outDeg.map((o, i) => o + inDeg[i]);
  return { degree, inDeg, outDeg };
}

/** Connected components of the underlying undirected graph (weak components when directed). */
export function components(g: Graph): number[] {
  const parent = g.nodes.map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (const e of g.edges) parent[find(e.u)] = find(e.v);
  const ids = new Map<number, number>();
  return g.nodes.map((_, i) => {
    const r = find(i);
    if (!ids.has(r)) ids.set(r, ids.size);
    return ids.get(r) ?? 0;
  });
}
export const componentCount = (g: Graph): number => new Set(components(g)).size;

export function isBipartite(g: Graph): boolean {
  const colour = Array<number>(g.nodes.length).fill(-1);
  const adj = g.nodes.map(() => [] as number[]);
  for (const e of g.edges) {
    adj[e.u].push(e.v);
    adj[e.v].push(e.u);
  }
  for (let s = 0; s < g.nodes.length; s++) {
    if (colour[s] !== -1) continue;
    colour[s] = 0;
    const queue = [s];
    for (let q = 0; q < queue.length; q++) {
      for (const v of adj[queue[q]]) {
        if (colour[v] === -1) { colour[v] = 1 - colour[queue[q]]; queue.push(v); }
        else if (colour[v] === colour[queue[q]]) return false;
      }
    }
  }
  return true;
}

/** Strongly connected component count of a directed graph (or components if undirected). */
export function strongComponentCount(g: Graph): number {
  if (!g.directed) return componentCount(g);
  const n = g.nodes.length;
  const R = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j));
  for (const e of g.edges) R[e.u][e.v] = true;
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (R[i][k] && R[k][j]) R[i][j] = true;
  const seen = Array<boolean>(n).fill(false);
  let count = 0;
  for (let i = 0; i < n; i++) {
    if (seen[i]) continue;
    count++;
    for (let j = 0; j < n; j++) if (R[i][j] && R[j][i]) seen[j] = true;
  }
  return count;
}

/** Euler status of an undirected graph: 'circuit', 'path' or 'none'. Isolated vertices are ignored. */
export function eulerStatus(g: Graph): 'circuit' | 'path' | 'none' {
  if (g.directed || g.edges.length === 0) return 'none';
  const { degree } = degrees(g);
  const used = new Set<number>();
  for (const e of g.edges) { used.add(e.u); used.add(e.v); }
  const comps = components(g);
  if (new Set([...used].map((v) => comps[v])).size > 1) return 'none';
  const odd = degree.filter((d) => d % 2 === 1).length;
  return odd === 0 ? 'circuit' : odd === 2 ? 'path' : 'none';
}

export function adjacencyMatrix(g: Graph): number[][] {
  const n = g.nodes.length;
  const A = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (const e of g.edges) {
    A[e.u][e.v] += 1;
    if (!g.directed) A[e.v][e.u] += 1;
  }
  return A;
}
export function matrixPower(A: number[][], k: number): number[][] {
  const n = A.length;
  let result: number[][] = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
  for (let t = 0; t < k; t++) result = result.map((row) => A.map((_, j) => row.reduce((s, x, l) => s + x * A[l][j], 0)));
  return n === 0 ? [] : result;
}

// --- Algorithm frames ---------------------------------------------------------------------------------------------------------------------

export type Algorithm = 'bfs' | 'dfs' | 'dijkstra' | 'prim' | 'kruskal';
export const ALGORITHM_NAMES: Record<Algorithm, string> = {
  bfs: 'Breadth-first search',
  dfs: 'Depth-first search',
  dijkstra: 'Dijkstra’s shortest paths',
  prim: 'Prim’s spanning tree',
  kruskal: 'Kruskal’s spanning tree',
};
export const NEEDS_START: Record<Algorithm, boolean> = { bfs: true, dfs: true, dijkstra: true, prim: true, kruskal: false };

/** One picture of an algorithm in progress. */
export interface Frame {
  text: string;
  visited: number[];
  current: number | null;
  tree: number[];
  rejected: number[];
  info: string[];
}

const names = (list: number[]): string => (list.length === 0 ? '(empty)' : list.map(labelOf).join(', '));

function snapshot(text: string, visited: Set<number>, current: number | null, tree: number[], rejected: number[], info: string[]): Frame {
  return { text, visited: [...visited], current, tree: [...tree], rejected: [...rejected], info };
}

export function bfsFrames(g: Graph, start: number): Frame[] {
  const frames: Frame[] = [];
  const seen = new Set([start]);
  const tree: number[] = [];
  const queue = [start];
  frames.push(snapshot(`Start at ${labelOf(start)}: mark it seen and put it in the queue.`, seen, null, tree, [], [`Queue: ${names(queue)}`]));
  while (queue.length) {
    const u = queue.shift() as number;
    const added: number[] = [];
    for (const [v, id] of neighbours(g, u)) {
      if (seen.has(v)) continue;
      seen.add(v);
      queue.push(v);
      tree.push(id);
      added.push(v);
    }
    frames.push(snapshot(`Take ${labelOf(u)} from the front of the queue. ${added.length ? `Its unseen neighbours ${names(added)} join the queue.` : 'It has no unseen neighbours.'}`, seen, u, tree, [], [`Queue: ${names(queue)}`, `Seen: ${names([...seen])}`]));
  }
  frames.push(snapshot(`The queue is empty. ${seen.size} vertices were reached, in breadth-first order.`, seen, null, tree, [], [`Seen: ${names([...seen])}`]));
  return frames;
}

export function dfsFrames(g: Graph, start: number): Frame[] {
  const frames: Frame[] = [];
  const seen = new Set<number>();
  const tree: number[] = [];
  const path: number[] = [];
  const visit = (u: number, via: number | null): void => {
    seen.add(u);
    path.push(u);
    if (via !== null) tree.push(via);
    frames.push(snapshot(`Visit ${labelOf(u)}.`, seen, u, tree, [], [`Current path: ${path.map(labelOf).join(' → ')}`]));
    for (const [v, id] of neighbours(g, u)) if (!seen.has(v)) visit(v, id);
    path.pop();
    if (path.length) frames.push(snapshot(`${labelOf(u)} has no more unseen neighbours, so back up to ${labelOf(path[path.length - 1])}.`, seen, path[path.length - 1], tree, [], [`Current path: ${path.map(labelOf).join(' → ')}`]));
  };
  visit(start, null);
  frames.push(snapshot(`Done. ${seen.size} vertices were reached, in depth-first order.`, seen, null, tree, [], [`Seen: ${names([...seen])}`]));
  return frames;
}

export function dijkstraFrames(g: Graph, start: number): Frame[] {
  const n = g.nodes.length;
  const dist = Array<number>(n).fill(Infinity);
  const via = Array<number>(n).fill(-1);
  const done = new Set<number>();
  const frames: Frame[] = [];
  dist[start] = 0;
  const table = (): string => dist.map((d, i) => `${labelOf(i)} = ${d === Infinity ? '∞' : d}`).join(', ');
  const treeNow = (): number[] => via.filter((e) => e >= 0);
  frames.push(snapshot(`Start: the distance to ${labelOf(start)} is 0 and every other distance is unknown (∞).`, done, start, [], [], [`Distances: ${table()}`]));
  for (;;) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done.has(i) && dist[i] < Infinity && (u === -1 || dist[i] < dist[u])) u = i;
    if (u === -1) break;
    done.add(u);
    const improved: string[] = [];
    for (const [v, id] of neighbours(g, u)) {
      if (done.has(v)) continue;
      const alt = dist[u] + g.edges[id].w;
      if (alt < dist[v]) { dist[v] = alt; via[v] = id; improved.push(`${labelOf(v)} to ${alt}`); }
    }
    frames.push(snapshot(`Finalize ${labelOf(u)} (distance ${dist[u]}), the closest vertex not yet finished. ${improved.length ? `Shorter routes found: ${improved.join(', ')}.` : 'No distances improve.'}`, done, u, treeNow(), [], [`Distances: ${table()}`]));
  }
  const unreachable = dist.map((d, i) => (d === Infinity ? i : -1)).filter((i) => i >= 0);
  frames.push(snapshot(`Done. ${unreachable.length ? `${names(unreachable)} cannot be reached from ${labelOf(start)}.` : `Every vertex is reachable from ${labelOf(start)}.`} The highlighted edges form a shortest-path tree.`, done, null, treeNow(), [], [`Distances: ${table()}`]));
  return frames;
}

export function primFrames(g: Graph, start: number): Frame[] {
  const inTree = new Set([start]);
  const tree: number[] = [];
  const frames: Frame[] = [];
  let total = 0;
  frames.push(snapshot(`Start the tree at ${labelOf(start)}.`, inTree, start, tree, [], ['Total weight: 0']));
  for (;;) {
    let best = -1;
    g.edges.forEach((e, i) => {
      if (inTree.has(e.u) === inTree.has(e.v)) return;
      if (best === -1 || e.w < g.edges[best].w) best = i;
    });
    if (best === -1) break;
    const e = g.edges[best];
    const added = inTree.has(e.u) ? e.v : e.u;
    inTree.add(added);
    tree.push(best);
    total += e.w;
    frames.push(snapshot(`The cheapest edge leaving the tree is ${labelOf(e.u)}–${labelOf(e.v)} (weight ${e.w}). Add it, bringing in ${labelOf(added)}.`, inTree, added, tree, [], [`Total weight: ${total}`]));
  }
  frames.push(snapshot(inTree.size === g.nodes.length ? `Done: a minimum spanning tree with total weight ${total}.` : `Done. The graph is not connected, so this tree covers only ${inTree.size} of ${g.nodes.length} vertices (total weight ${total}).`, inTree, null, tree, [], [`Total weight: ${total}`]));
  return frames;
}

export function kruskalFrames(g: Graph): Frame[] {
  const parent = g.nodes.map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const order = g.edges.map((_, i) => i).sort((a, b) => g.edges[a].w - g.edges[b].w || a - b);
  const tree: number[] = [];
  const rejected: number[] = [];
  const touched = new Set<number>();
  const frames: Frame[] = [];
  let total = 0;
  frames.push(snapshot('Sort the edges by weight, then consider them from lightest to heaviest.', touched, null, tree, rejected, [`Order: ${order.map((i) => `${labelOf(g.edges[i].u)}${labelOf(g.edges[i].v)}(${g.edges[i].w})`).join(', ') || '(no edges)'}`, 'Total weight: 0']));
  for (const id of order) {
    const e = g.edges[id];
    const ru = find(e.u);
    const rv = find(e.v);
    if (ru === rv) {
      rejected.push(id);
      frames.push(snapshot(`${labelOf(e.u)}–${labelOf(e.v)} (weight ${e.w}) would close a cycle, so skip it.`, touched, null, tree, rejected, [`Total weight: ${total}`]));
    } else {
      parent[ru] = rv;
      tree.push(id);
      total += e.w;
      touched.add(e.u);
      touched.add(e.v);
      frames.push(snapshot(`${labelOf(e.u)}–${labelOf(e.v)} (weight ${e.w}) joins two separate pieces, so add it.`, touched, null, tree, rejected, [`Total weight: ${total}`]));
    }
  }
  const pieces = new Set(g.nodes.map((_, i) => find(i))).size;
  frames.push(snapshot(pieces === 1 ? `Done: a minimum spanning tree with total weight ${total}.` : `Done. The graph is not connected, so the result is a spanning forest with ${pieces} pieces (total weight ${total}).`, touched, null, tree, rejected, [`Total weight: ${total}`]));
  return frames;
}

export function framesFor(algorithm: Algorithm, g: Graph, start: number): Frame[] {
  if (g.nodes.length === 0) return [];
  const s = Math.min(Math.max(start, 0), g.nodes.length - 1);
  if (algorithm === 'bfs') return bfsFrames(g, s);
  if (algorithm === 'dfs') return dfsFrames(g, s);
  if (algorithm === 'dijkstra') return dijkstraFrames(g, s);
  if (algorithm === 'prim') return primFrames(g, s);
  return kruskalFrames(g);
}

// --- Presets --------------------------------------------------------------------------------------------------------------------------------

const ring = (n: number, cx: number, cy: number, r: number, start = -Math.PI / 2): GNode[] =>
  Array.from({ length: n }, (_, i) => ({ x: Math.round(cx + r * Math.cos(start + (2 * Math.PI * i) / n)), y: Math.round(cy + r * Math.sin(start + (2 * Math.PI * i) / n)) }));
const edgesOf = (pairs: Array<[number, number] | [number, number, number]>): GEdge[] => pairs.map(([u, v, w]) => ({ u, v, w: w ?? 1 }));

export const PRESET_NAMES: Record<string, string> = {
  house: 'House',
  path5: 'Path on 5 vertices',
  cycle5: 'Cycle on 5 vertices',
  k4: 'Complete graph K4',
  k33: 'K3,3',
  petersen: 'Petersen graph',
  twoParts: 'Two components',
  weighted: 'Weighted graph',
  directed: 'Directed graph',
  empty: 'Empty',
};

export function preset(name: string): Graph {
  switch (name) {
    case 'house':
      return { directed: false, nodes: [{ x: 300, y: 50 }, { x: 180, y: 140 }, { x: 420, y: 140 }, { x: 180, y: 300 }, { x: 420, y: 300 }], edges: edgesOf([[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]]) };
    case 'path5':
      return { directed: false, nodes: [0, 1, 2, 3, 4].map((i) => ({ x: 90 + i * 110, y: 190 })), edges: edgesOf([[0, 1], [1, 2], [2, 3], [3, 4]]) };
    case 'cycle5':
      return { directed: false, nodes: ring(5, 300, 190, 130), edges: edgesOf([[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]) };
    case 'k4':
      return { directed: false, nodes: ring(4, 300, 190, 130, -Math.PI / 4), edges: edgesOf([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]) };
    case 'k33':
      return { directed: false, nodes: [0, 1, 2].map((i) => ({ x: 170, y: 80 + i * 110 })).concat([0, 1, 2].map((i) => ({ x: 430, y: 80 + i * 110 }))), edges: edgesOf([[0, 3], [0, 4], [0, 5], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4], [2, 5]]) };
    case 'petersen':
      return { directed: false, nodes: ring(5, 300, 190, 150).concat(ring(5, 300, 190, 70)), edges: edgesOf([[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [1, 6], [2, 7], [3, 8], [4, 9], [5, 7], [7, 9], [9, 6], [6, 8], [8, 5]]) };
    case 'twoParts':
      return { directed: false, nodes: [{ x: 120, y: 120 }, { x: 240, y: 70 }, { x: 250, y: 220 }, { x: 400, y: 100 }, { x: 500, y: 190 }, { x: 410, y: 280 }], edges: edgesOf([[0, 1], [1, 2], [0, 2], [3, 4], [4, 5]]) };
    case 'weighted':
      return { directed: false, nodes: [{ x: 90, y: 190 }, { x: 230, y: 70 }, { x: 230, y: 310 }, { x: 390, y: 70 }, { x: 390, y: 310 }, { x: 520, y: 190 }], edges: edgesOf([[0, 1, 7], [0, 2, 4], [1, 2, 2], [1, 3, 5], [2, 4, 8], [3, 4, 3], [3, 5, 6], [4, 5, 1]]) };
    case 'directed':
      return { directed: true, nodes: ring(6, 300, 190, 140), edges: edgesOf([[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 3], [1, 4]]) };
    default:
      return { directed: false, nodes: [], edges: [] };
  }
}

/** A copy that can be edited without changing the preset or another graph. */
export const cloneGraph = (g: Graph): Graph => ({ directed: g.directed, nodes: g.nodes.map((n) => ({ ...n })), edges: g.edges.map((e) => ({ ...e })) });

/** Removes vertex v and the edges at it, renumbering the vertices after it. */
export function removeNode(g: Graph, v: number): Graph {
  return {
    directed: g.directed,
    nodes: g.nodes.filter((_, i) => i !== v).map((n) => ({ ...n })),
    edges: g.edges.filter((e) => e.u !== v && e.v !== v).map((e) => ({ u: e.u > v ? e.u - 1 : e.u, v: e.v > v ? e.v - 1 : e.v, w: e.w })),
  };
}
