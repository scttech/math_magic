// The flow and matching explorer's logic, checked against brute force.
import { FLOW_PRESETS, MATCHING_PRESETS, flowValue, hallViolator, layers, maxFlow, maxMatching, minVertexCover, networkText, parseNetwork } from '../../js/simulations/flowLogic.ts';
import { createRng, randomInt } from '../../js/core/rng.ts';

function randomNetwork(rng) {
  const inner = randomInt(rng, 1, 4);
  const names = ['s', ...['a', 'b', 'c', 'd'].slice(0, inner), 't'];
  const lines = [];
  for (let i = 0; i < names.length; i++) for (let j = 0; j < names.length; j++) {
    if (i === j || names[j] === 's' || names[i] === 't') continue;
    if (rng() < 0.45) lines.push(`${names[i]} ${names[j]} ${randomInt(rng, 1, 9)}`);
  }
  if (!lines.some((l) => l.split(' ')[1] === 't')) lines.push(`${names[0]} t ${randomInt(rng, 1, 9)}`);
  return parseNetwork(lines.join('\n'));
}

/** Smallest capacity over all s–t cuts, by trying every subset of the other vertices. */
function bruteMinCut(n) {
  const others = n.nodes.filter((v) => v !== 's' && v !== 't');
  let best = Infinity;
  for (let mask = 0; mask < 1 << others.length; mask++) {
    const side = new Set(['s', ...others.filter((_, k) => (mask >> k) & 1)]);
    const cap = n.edges.filter((e) => side.has(e.from) && !side.has(e.to)).reduce((s, e) => s + e.cap, 0);
    best = Math.min(best, cap);
  }
  return best;
}

function legalFlow(n, flow) {
  const problems = [];
  n.edges.forEach((e, i) => { if (flow[i] < 0 || flow[i] > e.cap) problems.push(`edge ${i} out of range`); });
  for (const v of n.nodes) {
    if (v === 's' || v === 't') continue;
    const inn = n.edges.reduce((s, e, i) => s + (e.to === v ? flow[i] : 0), 0);
    const out = n.edges.reduce((s, e, i) => s + (e.from === v ? flow[i] : 0), 0);
    if (inn !== out) problems.push(`conservation at ${v}`);
  }
  return problems;
}

QUnit.module('simulations/flowLogic', () => {
  QUnit.test('parseNetwork accepts the presets and reports mistakes', (assert) => {
    for (const [, , text] of FLOW_PRESETS) {
      const r = parseNetwork(text);
      assert.ok(r.ok);
      assert.equal(networkText(r.network), text);
    }
    for (const bad of ['', 's a', 's a x', 's a 0', 's a 100', 's s 3', 'a s 3\ns t 1', 's t 1\nt a 2', 's a 3', 's a 3\ns a 4\na t 1', 'toolong a 3\na t 1', 's a 3 4']) {
      const r = parseNetwork(bad);
      assert.notOk(r.ok, `rejects ${JSON.stringify(bad)}`);
      assert.ok(r.error);
    }
    const r = parseNetwork('s -> a: 4\na → t, 3');
    assert.ok(r.ok);
    assert.deepEqual(r.network.nodes, ['s', 'a', 't']);
  });

  QUnit.test('max flow is legal at every step, grows every step, and equals the brute-force minimum cut', (assert) => {
    const problems = [];
    for (let seed = 1; seed <= 150; seed++) {
      const r = randomNetwork(createRng(seed));
      if (!r.ok) { problems.push(`#${seed} ${r.error}`); continue; }
      const res = maxFlow(r.network);
      let previous = 0;
      for (const st of res.steps) {
        legalFlow(r.network, st.flow).forEach((p) => problems.push(`#${seed} ${p}`));
        if (st.value !== previous + st.bottleneck || st.bottleneck < 1) problems.push(`#${seed} value jump`);
        if (st.nodes[0] !== 's' || st.nodes[st.nodes.length - 1] !== 't') problems.push(`#${seed} path ends`);
        previous = st.value;
      }
      if (res.value !== flowValue(r.network, res.flow)) problems.push(`#${seed} value mismatch`);
      if (res.value !== bruteMinCut(r.network)) problems.push(`#${seed} flow ${res.value} vs min cut ${bruteMinCut(r.network)}`);
      if (res.cutCapacity !== res.value) problems.push(`#${seed} cut capacity`);
      if (!res.cutEdges.every((i) => res.flow[i] === r.network.edges[i].cap)) problems.push(`#${seed} cut edge not saturated`);
      const back = r.network.edges.filter((e, i) => !res.sourceSide.includes(e.from) && res.sourceSide.includes(e.to));
      if (back.some((e) => res.flow[r.network.edges.indexOf(e)] !== 0)) problems.push(`#${seed} flow backward across cut`);
      if (res.sourceSide.includes('t') || !res.sourceSide.includes('s')) problems.push(`#${seed} source side`);
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('known flow values and layering', (assert) => {
    const value = (id) => maxFlow(parseNetwork(FLOW_PRESETS.find((p) => p[0] === id)[2]).network).value;
    assert.equal(value('bottleneck'), 8);
    assert.equal(value('cross'), 2);
    const net = parseNetwork(FLOW_PRESETS[0][2]).network;
    const L = layers(net);
    assert.equal(L.get('s'), 0);
    assert.ok(L.get('t') > Math.max(...net.nodes.filter((v) => v !== 't').map((v) => L.get(v))));
  });

  QUnit.test('matching: maximum size agrees with brute force over all assignments', (assert) => {
    const problems = [];
    for (let seed = 1; seed <= 200; seed++) {
      const rng = createRng(seed);
      const nL = randomInt(rng, 1, 5);
      const nR = randomInt(rng, 1, 5);
      const adj = Array.from({ length: nL }, () => Array.from({ length: nR }, () => rng() < 0.4));
      const res = maxMatching(nL, nR, adj);
      // Brute force: try every way of giving each left vertex a distinct right neighbour or nothing.
      let best = 0;
      const go = (l, used, count) => {
        if (l === nL) { best = Math.max(best, count); return; }
        go(l + 1, used, count);
        for (let r = 0; r < nR; r++) if (adj[l][r] && !((used >> r) & 1)) go(l + 1, used | (1 << r), count + 1);
      };
      go(0, 0, 0);
      if (res.size !== best) problems.push(`#${seed} size ${res.size} vs ${best}`);
      // Validity: each matched pair is an edge, no right vertex used twice, and every step grows the matching by 0 or 1.
      const used = new Set();
      res.matchL.forEach((r, l) => { if (r >= 0) { if (!adj[l][r] || used.has(r)) problems.push(`#${seed} bad pair`); used.add(r); } });
      let prev = 0;
      for (const st of res.steps) {
        const size = st.matchL.filter((m) => m >= 0).length;
        if (size !== prev + (st.found ? 1 : 0)) problems.push(`#${seed} step growth`);
        if (st.found && st.pairs.length === 0) problems.push(`#${seed} empty path`);
        if (st.found && !st.pairs.every(([l, r]) => adj[l][r] && st.matchL[l] === r)) problems.push(`#${seed} path not in matching`);
        prev = size;
      }
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('Hall violator and König cover are valid certificates', (assert) => {
    const problems = [];
    for (let seed = 1; seed <= 250; seed++) {
      const rng = createRng(seed);
      const nL = randomInt(rng, 1, 5);
      const nR = randomInt(rng, 1, 5);
      const adj = Array.from({ length: nL }, () => Array.from({ length: nR }, () => rng() < 0.35));
      const res = maxMatching(nL, nR, adj);
      const cover = minVertexCover(nL, nR, adj, res.matchL);
      if (cover.left.length + cover.right.length !== res.size) problems.push(`#${seed} cover size`);
      for (let l = 0; l < nL; l++) for (let r = 0; r < nR; r++) if (adj[l][r] && !cover.left.includes(l) && !cover.right.includes(r)) problems.push(`#${seed} uncovered ${l},${r}`);
      const h = hallViolator(nL, nR, adj, res.matchL);
      if (res.size === nL) { if (h !== null) problems.push(`#${seed} violator on a perfect matching`); continue; }
      if (!h) { problems.push(`#${seed} missing violator`); continue; }
      const neighbours = new Set();
      for (const l of h.S) for (let r = 0; r < nR; r++) if (adj[l][r]) neighbours.add(r);
      if (neighbours.size >= h.S.length) problems.push(`#${seed} |N(S)|=${neighbours.size} not < |S|=${h.S.length}`);
      if (neighbours.size !== h.N.length) problems.push(`#${seed} N mismatch`);
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('matching presets behave as described', (assert) => {
    const run = (id) => {
      const rows = MATCHING_PRESETS.find((p) => p[0] === id)[2];
      const adj = rows.map((row) => [...row].map((c) => c === '1'));
      return { adj, res: maxMatching(rows.length, rows[0].length, adj) };
    };
    assert.equal(run('perfect').res.size, 4);
    const hall = run('hall');
    assert.equal(hall.res.size, 3);
    assert.ok(hallViolator(4, 3, hall.adj, hall.res.matchL));
  });
});
