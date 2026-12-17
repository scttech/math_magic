// The graph sandbox's logic: analysis and algorithm frames, checked against independent brute-force methods.
import { createRng, randomInt } from '../../js/core/rng.ts';
import { adjacencyMatrix, components, componentCount, degrees, eulerStatus, framesFor, hasEdge, isBipartite, matrixPower, neighbours, preset, PRESET_NAMES, removeNode, strongComponentCount } from '../../js/simulations/graphLogic.ts';

function randomGraph(rng, directed, weighted) {
  const n = randomInt(rng, 2, 7);
  const nodes = Array.from({ length: n }, (_, i) => ({ x: i * 10, y: 0 }));
  const edges = [];
  const count = randomInt(rng, 0, n + 3);
  for (let t = 0; t < count; t++) {
    const u = randomInt(rng, 0, n - 1), v = randomInt(rng, 0, n - 1);
    if (u === v) continue;
    const g = { nodes, edges, directed };
    if (!hasEdge(g, u, v)) edges.push({ u, v, w: weighted ? randomInt(rng, 1, 9) : 1 });
  }
  return { nodes, edges, directed };
}
const reach = (g, s) => {
  const seen = new Set([s]);
  const stack = [s];
  while (stack.length) {
    const at = stack.pop();
    for (const e of g.edges) {
      if (e.u === at && !seen.has(e.v)) { seen.add(e.v); stack.push(e.v); }
      if (!g.directed && e.v === at && !seen.has(e.u)) { seen.add(e.u); stack.push(e.u); }
    }
  }
  return seen;
};

QUnit.module('simulations/graphLogic', () => {
  QUnit.test('every preset is a valid graph', (assert) => {
    for (const name of Object.keys(PRESET_NAMES)) {
      const g = preset(name);
      assert.ok(g.edges.every((e) => e.u >= 0 && e.v >= 0 && e.u < g.nodes.length && e.v < g.nodes.length && e.u !== e.v), name);
      assert.equal(new Set(g.edges.map((e) => `${e.u},${e.v}`)).size, g.edges.length, `${name} has no repeated edges`);
    }
    const facts = { house: ['path', false], path5: ['path', true], cycle5: ['circuit', false], k4: ['none', false], k33: ['none', true], petersen: ['none', false] };
    for (const [name, [euler, bipartite]] of Object.entries(facts)) {
      assert.equal(eulerStatus(preset(name)), euler, `${name} Euler`);
      assert.equal(isBipartite(preset(name)), bipartite, `${name} bipartite`);
    }
    assert.equal(componentCount(preset('twoParts')), 2);
    assert.equal(strongComponentCount(preset('directed')), 2);
  });

  QUnit.test('components, degrees and bipartiteness match brute force', (assert) => {
    const rng = createRng(11);
    for (let t = 0; t < 300; t++) {
      const g = randomGraph(rng, false, false);
      const ids = components(g);
      for (let i = 0; i < g.nodes.length; i++) {
        const r = reach(g, i);
        for (let j = 0; j < g.nodes.length; j++) assert.equal(ids[i] === ids[j], r.has(j));
      }
      const { degree } = degrees(g);
      assert.equal(degree.reduce((a, b) => a + b, 0), 2 * g.edges.length, 'handshake');
      // Bipartite: try every 2-colouring.
      let found = false;
      for (let mask = 0; mask < 1 << g.nodes.length && !found; mask++) if (g.edges.every((e) => ((mask >> e.u) & 1) !== ((mask >> e.v) & 1))) found = true;
      assert.equal(isBipartite(g), found);
    }
  });

  QUnit.test('Euler status agrees with a search for an Euler trail', (assert) => {
    const rng = createRng(12);
    for (let t = 0; t < 200; t++) {
      const g = randomGraph(rng, false, false);
      if (g.edges.length === 0 || g.edges.length > 9) continue;
      const used = new Array(g.edges.length).fill(false);
      const trail = (at, left) => {
        if (left === 0) return { circuit: at === startAt, ok: true };
        let best = null;
        g.edges.forEach((e, i) => {
          if (used[i] || (e.u !== at && e.v !== at)) return;
          used[i] = true;
          const r = trail(e.u === at ? e.v : e.u, left - 1);
          used[i] = false;
          if (r && (!best || r.circuit)) best = r;
        });
        return best;
      };
      let startAt = 0;
      let kind = 'none';
      for (let s = 0; s < g.nodes.length; s++) {
        startAt = s;
        const r = trail(s, g.edges.length);
        if (r) { if (r.circuit) kind = 'circuit'; else if (kind === 'none') kind = 'path'; }
      }
      assert.equal(eulerStatus(g), kind, JSON.stringify(g.edges));
    }
  });

  QUnit.test('searches reach exactly the reachable vertices, with shortest hops for BFS', (assert) => {
    const rng = createRng(13);
    for (const directed of [false, true]) for (let t = 0; t < 200; t++) {
      const g = randomGraph(rng, directed, false);
      const s = randomInt(rng, 0, g.nodes.length - 1);
      const expected = [...reach(g, s)].sort((a, b) => a - b);
      for (const algorithm of ['bfs', 'dfs']) {
        const frames = framesFor(algorithm, g, s);
        const last = frames[frames.length - 1];
        assert.deepEqual([...last.visited].sort((a, b) => a - b), expected, `${algorithm} reaches the same set`);
        assert.equal(last.tree.length, expected.length - 1, 'a spanning tree of the reached part');
      }
      // BFS tree paths are shortest in number of edges.
      const hops = new Map([[s, 0]]);
      for (let pass = 0; pass < g.nodes.length; pass++) for (const e of g.edges) {
        if (hops.has(e.u) && (!hops.has(e.v) || hops.get(e.v) > hops.get(e.u) + 1)) hops.set(e.v, hops.get(e.u) + 1);
        if (!g.directed && hops.has(e.v) && (!hops.has(e.u) || hops.get(e.u) > hops.get(e.v) + 1)) hops.set(e.u, hops.get(e.v) + 1);
      }
      const bfs = framesFor('bfs', g, s);
      const tree = bfs[bfs.length - 1].tree;
      const depth = new Map([[s, 0]]);
      for (let pass = 0; pass < g.nodes.length; pass++) for (const id of tree) {
        const e = g.edges[id];
        if (depth.has(e.u) && !depth.has(e.v)) depth.set(e.v, depth.get(e.u) + 1);
        if (!g.directed && depth.has(e.v) && !depth.has(e.u)) depth.set(e.u, depth.get(e.v) + 1);
      }
      for (const [v, d] of depth) assert.equal(d, hops.get(v));
    }
  });

  QUnit.test('Dijkstra matches Bellman–Ford', (assert) => {
    const rng = createRng(14);
    for (const directed of [false, true]) for (let t = 0; t < 200; t++) {
      const g = randomGraph(rng, directed, true);
      const s = randomInt(rng, 0, g.nodes.length - 1);
      const dist = Array(g.nodes.length).fill(Infinity);
      dist[s] = 0;
      for (let pass = 0; pass < g.nodes.length; pass++) for (const e of g.edges) {
        if (dist[e.u] + e.w < dist[e.v]) dist[e.v] = dist[e.u] + e.w;
        if (!g.directed && dist[e.v] + e.w < dist[e.u]) dist[e.u] = dist[e.v] + e.w;
      }
      const frames = framesFor('dijkstra', g, s);
      const last = frames[frames.length - 1];
      // Distances from the shortest-path tree.
      const fromTree = new Map([[s, 0]]);
      for (let pass = 0; pass < g.nodes.length; pass++) for (const id of last.tree) {
        const e = g.edges[id];
        if (fromTree.has(e.u) && !fromTree.has(e.v)) fromTree.set(e.v, fromTree.get(e.u) + e.w);
        if (!g.directed && fromTree.has(e.v) && !fromTree.has(e.u)) fromTree.set(e.u, fromTree.get(e.v) + e.w);
      }
      dist.forEach((d, v) => assert.equal(fromTree.has(v) ? fromTree.get(v) : Infinity, d, `vertex ${v}`));
      const text = last.info[0];
      dist.forEach((d, v) => assert.ok(text.includes(`${String.fromCharCode(65 + v)} = ${d === Infinity ? '∞' : d}`)));
    }
  });

  QUnit.test('Prim and Kruskal find a minimum spanning tree', (assert) => {
    const rng = createRng(15);
    for (let t = 0; t < 200; t++) {
      const g = randomGraph(rng, false, true);
      if (componentCount(g) !== 1 || g.edges.length > 12) continue;
      const n = g.nodes.length;
      // Brute force: the cheapest set of n − 1 edges that connects everything.
      let best = Infinity;
      for (let mask = 0; mask < 1 << g.edges.length; mask++) {
        const chosen = g.edges.filter((_, i) => mask & (1 << i));
        if (chosen.length !== n - 1) continue;
        const sub = { nodes: g.nodes, edges: chosen, directed: false };
        if (componentCount(sub) === 1) best = Math.min(best, chosen.reduce((a, e) => a + e.w, 0));
      }
      for (const algorithm of ['prim', 'kruskal']) {
        const frames = framesFor(algorithm, g, 0);
        const tree = frames[frames.length - 1].tree;
        assert.equal(tree.length, n - 1);
        assert.equal(tree.reduce((a, id) => a + g.edges[id].w, 0), best, algorithm);
      }
    }
  });

  QUnit.test('walk counts, vertex removal and frames behave', (assert) => {
    const rng = createRng(16);
    for (let t = 0; t < 100; t++) {
      const g = randomGraph(rng, t % 2 === 0, false);
      const k = randomInt(rng, 1, 4);
      const P = matrixPower(adjacencyMatrix(g), k);
      const walks = (at, to, left) => (left === 0 ? (at === to ? 1 : 0) : neighbours(g, at).reduce((s, [v]) => s + walks(v, to, left - 1), 0));
      for (let i = 0; i < g.nodes.length; i++) for (let j = 0; j < g.nodes.length; j++) assert.equal(P[i][j], walks(i, j, k));
    }
    const g = preset('house');
    const smaller = removeNode(g, 1);
    assert.equal(smaller.nodes.length, g.nodes.length - 1);
    assert.ok(smaller.edges.every((e) => e.u < smaller.nodes.length && e.v < smaller.nodes.length));
    assert.equal(smaller.edges.length, g.edges.filter((e) => e.u !== 1 && e.v !== 1).length);
    assert.deepEqual(framesFor('bfs', { nodes: [], edges: [], directed: false }, 0), []);
    for (const algorithm of ['bfs', 'dfs', 'dijkstra', 'prim', 'kruskal']) {
      const frames = framesFor(algorithm, preset('weighted'), 0);
      assert.ok(frames.length >= 3, algorithm);
      assert.ok(frames.every((f) => f.text.length > 5 && !/undefined|NaN/.test(f.text + f.info.join())));
    }
  });
});
