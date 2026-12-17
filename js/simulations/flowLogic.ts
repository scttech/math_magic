// Logic behind the flow and matching explorer: maximum flow by shortest augmenting paths (Edmonds–Karp) with the
// minimum cut it ends on, and maximum bipartite matching by augmenting paths with Hall's and König's certificates.

export interface FlowEdge { from: string; to: string; cap: number }
export interface Network { nodes: string[]; edges: FlowEdge[] }
export type NetworkResult = { ok: true; network: Network } | { ok: false; error: string };

export const SOURCE = 's';
export const SINK = 't';
export const MAX_FLOW_NODES = 10;
export const MAX_FLOW_EDGES = 24;
export const MAX_CAPACITY = 99;

/** Each line is "from to capacity", for example "s a 10". Commas, colons and arrows between the words are allowed. */
export function parseNetwork(text: string): NetworkResult {
  const nodes: string[] = [SOURCE];
  const edges: FlowEdge[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return { ok: false, error: 'Add at least one edge, for example “s a 10”.' };
  for (const line of lines) {
    const words = line.replace(/->|→|[,:;]/g, ' ').split(/\s+/).filter(Boolean);
    if (words.length !== 3) return { ok: false, error: `“${line}” should have three parts: from, to, capacity.` };
    const [from, to, capText] = words;
    for (const name of [from, to]) {
      if (!/^[A-Za-z0-9]{1,3}$/.test(name)) return { ok: false, error: `Vertex names are one to three letters or digits; “${name}” is not.` };
    }
    if (from === to) return { ok: false, error: `“${line}” joins a vertex to itself.` };
    if (to === SOURCE) return { ok: false, error: 'No edge may enter the source s.' };
    if (from === SINK) return { ok: false, error: 'No edge may leave the sink t.' };
    if (!/^\d+$/.test(capText) || Number(capText) < 1 || Number(capText) > MAX_CAPACITY) return { ok: false, error: `Capacities are whole numbers from 1 to ${MAX_CAPACITY}; “${capText}” is not.` };
    if (edges.some((e) => e.from === from && e.to === to)) return { ok: false, error: `The edge ${from} → ${to} is listed twice.` };
    for (const name of [from, to]) if (!nodes.includes(name)) nodes.push(name);
    edges.push({ from, to, cap: Number(capText) });
  }
  if (!nodes.includes(SINK)) return { ok: false, error: 'There is no sink: some edge must lead to a vertex named t.' };
  if (nodes.length > MAX_FLOW_NODES) return { ok: false, error: `Use at most ${MAX_FLOW_NODES} vertices.` };
  if (edges.length > MAX_FLOW_EDGES) return { ok: false, error: `Use at most ${MAX_FLOW_EDGES} edges.` };
  // s first, t last, the rest in the order they appeared.
  const middle = nodes.filter((n) => n !== SOURCE && n !== SINK);
  return { ok: true, network: { nodes: [SOURCE, ...middle, SINK], edges } };
}

export function networkText(n: Network): string {
  return n.edges.map((e) => `${e.from} ${e.to} ${e.cap}`).join('\n');
}

export interface PathArc { edge: number; forward: boolean }
export interface FlowStep {
  arcs: PathArc[];
  nodes: string[];
  bottleneck: number;
  flow: number[];
  value: number;
}
export interface FlowResult {
  steps: FlowStep[];
  flow: number[];
  value: number;
  /** Vertices still reachable from s in the final residual network. */
  sourceSide: string[];
  cutEdges: number[];
  cutCapacity: number;
}

export function flowValue(n: Network, flow: number[]): number {
  return n.edges.reduce((s, e, i) => s + (e.from === SOURCE ? flow[i] : 0) - (e.to === SOURCE ? flow[i] : 0), 0);
}

/** Shortest augmenting paths in the residual network. Each step records the path, its bottleneck and the flow afterwards. */
export function maxFlow(n: Network): FlowResult {
  const flow = n.edges.map(() => 0);
  const steps: FlowStep[] = [];
  for (;;) {
    const parent = new Map<string, { arc: PathArc; from: string }>();
    const seen = new Set<string>([SOURCE]);
    const queue = [SOURCE];
    while (queue.length > 0 && !seen.has(SINK)) {
      const u = queue.shift() as string;
      n.edges.forEach((e, i) => {
        if (e.from === u && flow[i] < e.cap && !seen.has(e.to)) { seen.add(e.to); parent.set(e.to, { arc: { edge: i, forward: true }, from: u }); queue.push(e.to); }
        if (e.to === u && flow[i] > 0 && !seen.has(e.from)) { seen.add(e.from); parent.set(e.from, { arc: { edge: i, forward: false }, from: u }); queue.push(e.from); }
      });
    }
    if (!seen.has(SINK)) {
      const sourceSide = n.nodes.filter((v) => seen.has(v));
      const cutEdges = n.edges.map((e, i) => i).filter((i) => seen.has(n.edges[i].from) && !seen.has(n.edges[i].to));
      return { steps, flow: [...flow], value: flowValue(n, flow), sourceSide, cutEdges, cutCapacity: cutEdges.reduce((s, i) => s + n.edges[i].cap, 0) };
    }
    const arcs: PathArc[] = [];
    const nodes: string[] = [SINK];
    for (let v = SINK; v !== SOURCE;) {
      const p = parent.get(v) as { arc: PathArc; from: string };
      arcs.unshift(p.arc);
      nodes.unshift(p.from);
      v = p.from;
    }
    const spare = (a: PathArc): number => (a.forward ? n.edges[a.edge].cap - flow[a.edge] : flow[a.edge]);
    const bottleneck = Math.min(...arcs.map(spare));
    for (const a of arcs) flow[a.edge] += a.forward ? bottleneck : -bottleneck;
    steps.push({ arcs, nodes, bottleneck, flow: [...flow], value: flowValue(n, flow) });
  }
}

/** Layer index of each vertex (distance from s along edges, with t pushed to the last layer), for drawing. */
export function layers(n: Network): Map<string, number> {
  const dist = new Map<string, number>([[SOURCE, 0]]);
  const queue = [SOURCE];
  while (queue.length > 0) {
    const u = queue.shift() as string;
    for (const e of n.edges) if (e.from === u && !dist.has(e.to)) { dist.set(e.to, (dist.get(u) as number) + 1); queue.push(e.to); }
  }
  let deepest = 0;
  for (const v of n.nodes) if (v !== SINK) deepest = Math.max(deepest, dist.get(v) ?? 0);
  for (const v of n.nodes) if (!dist.has(v)) dist.set(v, 1); // not reachable from s: park it beside the first layer
  dist.set(SINK, deepest + 1);
  return dist;
}

export const FLOW_PRESETS: Array<[string, string, string]> = [
  ['textbook', 'A small network', 's a 10\ns b 10\na b 2\na c 4\na d 8\nb d 9\nc t 10\nd c 6\nd t 10'],
  ['bottleneck', 'One thin edge', 's a 20\na b 3\nb t 20\ns c 5\nc t 5'],
  ['cross', 'Why undoing flow matters', 's a 1\ns b 1\na b 1\na t 1\nb t 1'],
  ['wide', 'Two routes sharing an edge', 's a 8\ns b 6\na c 5\na d 5\nb d 4\nb c 3\nc t 9\nd t 7'],
];

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Bipartite matching
// ---------------------------------------------------------------------------------------------------------------------------------------------

export type Bipartite = boolean[][]; // adj[l][r]

export interface MatchStep {
  left: number;
  found: boolean;
  /** The edges (left, right) along the augmenting path that the matching now uses, from the new left vertex outwards. */
  pairs: Array<[number, number]>;
  /** For each left vertex the right vertex it is matched to, or −1, after this step. */
  matchL: number[];
}

export interface MatchResult { steps: MatchStep[]; matchL: number[]; size: number }

/** Takes the left vertices in order and looks for an augmenting path for each. */
export function maxMatching(nL: number, nR: number, adj: Bipartite): MatchResult {
  const matchL: number[] = Array(nL).fill(-1);
  const matchR: number[] = Array(nR).fill(-1);
  const steps: MatchStep[] = [];
  for (let l = 0; l < nL; l++) {
    const seen: boolean[] = Array(nR).fill(false);
    const path: Array<[number, number]> = [];
    const dfs = (u: number): boolean => {
      for (let r = 0; r < nR; r++) {
        if (!adj[u][r] || seen[r]) continue;
        seen[r] = true;
        if (matchR[r] === -1 || dfs(matchR[r])) {
          matchL[u] = r;
          matchR[r] = u;
          path.unshift([u, r]);
          return true;
        }
      }
      return false;
    };
    const found = dfs(l);
    steps.push({ left: l, found, pairs: found ? path : [], matchL: [...matchL] });
  }
  return { steps, matchL: [...matchL], size: matchL.filter((m) => m >= 0).length };
}

/** Left vertices that can be reached from the unmatched ones by alternating paths, and the right vertices on those paths. */
function alternatingReach(nL: number, nR: number, adj: Bipartite, matchL: number[], starts: number[]): { left: Set<number>; right: Set<number> } {
  const matchR: number[] = Array(nR).fill(-1);
  matchL.forEach((r, l) => { if (r >= 0) matchR[r] = l; });
  const left = new Set<number>(starts);
  const right = new Set<number>();
  const queue = [...starts];
  while (queue.length > 0) {
    const l = queue.shift() as number;
    for (let r = 0; r < nR; r++) {
      if (!adj[l][r] || right.has(r)) continue;
      right.add(r);
      const next = matchR[r];
      if (next >= 0 && !left.has(next)) { left.add(next); queue.push(next); }
    }
  }
  return { left, right };
}

/** When some left vertex stays unmatched in a maximum matching: a set S of left vertices with fewer than |S| neighbours. */
export function hallViolator(nL: number, nR: number, adj: Bipartite, matchL: number[]): { S: number[]; N: number[] } | null {
  const free = matchL.findIndex((m) => m < 0);
  if (free < 0) return null;
  const reach = alternatingReach(nL, nR, adj, matchL, [free]);
  return { S: [...reach.left].sort((a, b) => a - b), N: [...reach.right].sort((a, b) => a - b) };
}

/** König: a smallest set of vertices touching every edge. Its size equals the size of a maximum matching. */
export function minVertexCover(nL: number, nR: number, adj: Bipartite, matchL: number[]): { left: number[]; right: number[] } {
  const free: number[] = [];
  matchL.forEach((m, l) => { if (m < 0) free.push(l); });
  const reach = alternatingReach(nL, nR, adj, matchL, free);
  const left: number[] = [];
  for (let l = 0; l < nL; l++) if (!reach.left.has(l)) left.push(l);
  return { left, right: [...reach.right].sort((a, b) => a - b) };
}

export const MAX_SIDE = 6;

export const MATCHING_PRESETS: Array<[string, string, string[]]> = [
  ['jobs', 'Applicants and jobs', ['1100', '1010', '0110', '0001']],
  ['hall', 'Hall’s condition fails', ['110', '110', '110', '001']],
  ['chain', 'A chain that needs rearranging', ['1100', '0110', '0011', '0001']],
  ['perfect', 'A perfect matching', ['1110', '1100', '0111', '0011']],
];
