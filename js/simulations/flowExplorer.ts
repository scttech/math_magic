// The flow and matching explorer: step through shortest augmenting paths in a capacitated network and see the minimum cut it
// ends on, or match applicants to jobs and see Hall's and König's certificates. It is mounted into a lesson by lessonView.js.
import { FLOW_PRESETS, MATCHING_PRESETS, MAX_SIDE, hallViolator, layers, maxFlow, maxMatching, minVertexCover, parseNetwork } from './flowLogic.ts';
import type { FlowResult, MatchResult, Network } from './flowLogic.ts';

export type FlowPanel = 'flow' | 'matching';
export interface FlowConfig {
  panels?: FlowPanel[];
  preset?: string;
  matching?: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag: string, attrs: Record<string, string | number> = {}, parent?: Element): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (parent) parent.appendChild(el);
  return el;
}
const li = (text: string): HTMLLIElement => { const el = document.createElement('li'); el.textContent = text; return el; };
const LEFT_NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
const RIGHT_NAMES = ['1', '2', '3', '4', '5', '6'];
const list = (names: string[]): string => (names.length === 0 ? 'none' : names.join(', '));

export function mountFlowExplorer(container: HTMLElement, config: FlowConfig = {}): void {
  const panels = config.panels && config.panels.length ? config.panels : (['flow', 'matching'] as FlowPanel[]);
  container.classList.add('gs', 'fe');
  container.innerHTML = `
    <section class="fe-panel" data-panel="flow" hidden>
      <h3>Maximum flow</h3>
      <div class="gs-toolbar">
        <label>Example <select class="fe-preset"></select></label>
      </div>
      <label class="fe-edges-label">Edges, one per line: from to capacity (the source is <b>s</b>, the sink is <b>t</b>)
        <textarea class="fe-edges" rows="9" spellcheck="false"></textarea>
      </label>
      <p class="ce-error fe-error" role="alert" hidden></p>
      <div class="gs-toolbar">
        <button type="button" class="btn btn-secondary fe-back">◀ Back</button>
        <button type="button" class="btn fe-step">Next augmenting path ▶</button>
        <button type="button" class="btn btn-secondary fe-run">Run to the end</button>
        <button type="button" class="btn btn-secondary fe-reset">Reset</button>
      </div>
      <svg class="fe-svg fe-flow-svg" role="img" aria-label="Flow network"></svg>
      <p class="gs-step-text fe-flow-text" aria-live="polite"></p>
      <ul class="gs-props fe-flow-notes"></ul>
    </section>
    <section class="fe-panel" data-panel="matching" hidden>
      <h3>Bipartite matching</h3>
      <div class="gs-toolbar">
        <label>Example <select class="fe-mpreset"></select></label>
        <label>Applicants <input type="number" class="fe-nl" min="1" max="${MAX_SIDE}" value="4" /></label>
        <label>Jobs <input type="number" class="fe-nr" min="1" max="${MAX_SIDE}" value="4" /></label>
      </div>
      <p class="progress-text">Tick the jobs each applicant can do.</p>
      <div class="fe-grid-wrap"></div>
      <div class="gs-toolbar">
        <button type="button" class="btn btn-secondary fe-mback">◀ Back</button>
        <button type="button" class="btn fe-mstep">Next applicant ▶</button>
        <button type="button" class="btn btn-secondary fe-mrun">Run to the end</button>
        <button type="button" class="btn btn-secondary fe-mreset">Reset</button>
      </div>
      <svg class="fe-svg fe-match-svg" role="img" aria-label="Bipartite graph"></svg>
      <p class="gs-step-text fe-match-text" aria-live="polite"></p>
      <ul class="gs-props fe-match-notes"></ul>
    </section>`;
  const q = <T extends Element>(sel: string): T => container.querySelector(sel) as T;
  for (const p of panels) q<HTMLElement>(`[data-panel="${p}"]`).hidden = false;

  // =============================================================================================================================================
  // Flow
  // =============================================================================================================================================
  const presetSel = q<HTMLSelectElement>('.fe-preset');
  const edgesArea = q<HTMLTextAreaElement>('.fe-edges');
  const errorEl = q<HTMLElement>('.fe-error');
  const flowSvg = q<SVGSVGElement>('.fe-flow-svg');
  presetSel.innerHTML = `<option value="">Your own</option>${FLOW_PRESETS.map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}`;

  let network: Network | null = null;
  let result: FlowResult | null = null;
  let stepIdx = 0;

  const W = 640;
  const H = 320;
  function positions(n: Network): Map<string, { x: number; y: number }> {
    const L = layers(n);
    const maxLayer = Math.max(...n.nodes.map((v) => L.get(v) as number));
    const byLayer = new Map<number, string[]>();
    for (const v of n.nodes) byLayer.set(L.get(v) as number, [...(byLayer.get(L.get(v) as number) ?? []), v]);
    const pos = new Map<string, { x: number; y: number }>();
    for (const [layer, names] of byLayer) {
      names.forEach((v, k) => pos.set(v, { x: 50 + (maxLayer === 0 ? 0 : (layer / maxLayer) * (W - 100)), y: (H / (names.length + 1)) * (k + 1) }));
    }
    return pos;
  }

  function drawFlow(): void {
    if (!network || !result) return;
    const n = network;
    const res = result;
    const flow = stepIdx === 0 ? n.edges.map(() => 0) : res.steps[stepIdx - 1].flow;
    const done = stepIdx === res.steps.length;
    const lastPath = stepIdx > 0 ? res.steps[stepIdx - 1] : null;
    const pathEdges = new Map(lastPath ? lastPath.arcs.map((a) => [a.edge, a.forward]) : []);
    const pos = positions(n);
    flowSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    flowSvg.replaceChildren();
    const defs = svgEl('defs', {}, flowSvg);
    const marker = svgEl('marker', { id: 'fe-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 12, markerHeight: 12, orient: 'auto' }, defs);
    svgEl('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'gs-arrow-head' }, marker);
    const sourceSide = new Set(done ? res.sourceSide : []);
    n.edges.forEach((e, i) => {
      const a = pos.get(e.from) as { x: number; y: number };
      const b = pos.get(e.to) as { x: number; y: number };
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const hasReverse = n.edges.some((o) => o.from === e.to && o.to === e.from);
      const bend = hasReverse ? 22 : 0;
      const nx = -uy * bend;
      const ny = ux * bend;
      const x1 = a.x + ux * 20;
      const y1 = a.y + uy * 20;
      const x2 = b.x - ux * 22;
      const y2 = b.y - uy * 22;
      const cx = (x1 + x2) / 2 + nx;
      const cy = (y1 + y2) / 2 + ny;
      const inCut = done && res.cutEdges.includes(i);
      const cls = ['fe-edge'];
      if (flow[i] === e.cap) cls.push('fe-full');
      else if (flow[i] > 0) cls.push('fe-used');
      if (pathEdges.has(i)) cls.push('fe-path');
      if (inCut) cls.push('fe-cut');
      svgEl('path', { d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`, class: cls.join(' '), fill: 'none', 'marker-end': 'url(#fe-arrow)' }, flowSvg);
      const lx = (x1 + 2 * cx + x2) / 4;
      const ly = (y1 + 2 * cy + y2) / 4;
      const label = `${flow[i]}/${e.cap}`;
      svgEl('rect', { x: lx - 20, y: ly - 10, width: 40, height: 20, rx: 6, class: 'gs-weight-bg' }, flowSvg);
      svgEl('text', { x: lx, y: ly + 5, 'text-anchor': 'middle', class: 'gs-weight' }, flowSvg).textContent = label;
    });
    for (const v of n.nodes) {
      const p = pos.get(v) as { x: number; y: number };
      const g = svgEl('g', { class: `gs-node${sourceSide.has(v) ? ' gs-visited' : ''}${lastPath && lastPath.nodes.includes(v) && !done ? ' gs-current' : ''}` }, flowSvg);
      svgEl('circle', { cx: p.x, cy: p.y, r: 19 }, g);
      svgEl('text', { x: p.x, y: p.y + 5, 'text-anchor': 'middle' }, g).textContent = v;
    }
  }

  function flowText(): void {
    if (!network || !result) return;
    const res = result;
    const n = network;
    const textEl = q<HTMLElement>('.fe-flow-text');
    const notes: string[] = [];
    if (stepIdx === 0) {
      textEl.textContent = `Flow value 0. Each edge is labelled flow/capacity. Press “Next augmenting path” to find a route from s to t with spare capacity.`;
      notes.push('Each step finds the shortest route from s to t in the residual network: forward along edges with spare capacity, or backward along edges that already carry flow (which undoes some of it).');
    } else {
      const st = res.steps[stepIdx - 1];
      const undo = st.arcs.filter((a) => !a.forward);
      textEl.textContent = `Step ${stepIdx}: path ${st.nodes.join(' → ')}, bottleneck ${st.bottleneck}. Flow value is now ${st.value}.`;
      notes.push(`The bottleneck is the smallest spare capacity along the path, here ${st.bottleneck}; that much is added to every edge on it.`);
      for (const a of undo) notes.push(`This path goes backwards along ${n.edges[a.edge].from} → ${n.edges[a.edge].to}: it cancels ${st.bottleneck} of the flow there and sends it another way.`);
    }
    if (stepIdx === res.steps.length) {
      const S = res.sourceSide;
      const T = n.nodes.filter((v) => !S.includes(v));
      textEl.textContent = `${stepIdx === 0 ? '' : `Step ${stepIdx}: path ${res.steps[stepIdx - 1].nodes.join(' → ')}, bottleneck ${res.steps[stepIdx - 1].bottleneck}. `}No path from s to t has spare capacity, so the maximum flow is ${res.value}.`;
      notes.push(`Vertices still reachable from s: {${list(S)}}. The rest: {${list(T)}}. Every edge from the first group to the second is full, and every edge back carries nothing.`);
      notes.push(`Those full edges (drawn dashed red) are a minimum cut: ${res.cutEdges.map((i) => `${n.edges[i].from} → ${n.edges[i].to} (${n.edges[i].cap})`).join(' + ')} = ${res.cutCapacity}. Max flow = min cut = ${res.value}.`);
    }
    q<HTMLElement>('.fe-flow-notes').replaceChildren(...notes.map(li));
    q<HTMLButtonElement>('.fe-step').disabled = stepIdx >= res.steps.length;
    q<HTMLButtonElement>('.fe-run').disabled = stepIdx >= res.steps.length;
    q<HTMLButtonElement>('.fe-back').disabled = stepIdx === 0;
  }

  function loadNetwork(): void {
    const parsed = parseNetwork(edgesArea.value);
    if (!parsed.ok) {
      errorEl.hidden = false;
      errorEl.textContent = parsed.error;
      return;
    }
    errorEl.hidden = true;
    network = parsed.network;
    result = maxFlow(network);
    stepIdx = 0;
    redrawFlow();
  }
  function redrawFlow(): void { drawFlow(); flowText(); }

  q<HTMLButtonElement>('.fe-step').addEventListener('click', () => { if (result && stepIdx < result.steps.length) { stepIdx++; redrawFlow(); } });
  q<HTMLButtonElement>('.fe-back').addEventListener('click', () => { if (stepIdx > 0) { stepIdx--; redrawFlow(); } });
  q<HTMLButtonElement>('.fe-run').addEventListener('click', () => { if (result) { stepIdx = result.steps.length; redrawFlow(); } });
  q<HTMLButtonElement>('.fe-reset').addEventListener('click', () => { stepIdx = 0; if (result) redrawFlow(); });
  edgesArea.addEventListener('input', () => { presetSel.value = ''; loadNetwork(); });
  presetSel.addEventListener('change', () => {
    const p = FLOW_PRESETS.find((x) => x[0] === presetSel.value);
    if (!p) return;
    edgesArea.value = p[2];
    loadNetwork();
  });

  // =============================================================================================================================================
  // Matching
  // =============================================================================================================================================
  const mpresetSel = q<HTMLSelectElement>('.fe-mpreset');
  const nlIn = q<HTMLInputElement>('.fe-nl');
  const nrIn = q<HTMLInputElement>('.fe-nr');
  const gridWrap = q<HTMLElement>('.fe-grid-wrap');
  const matchSvg = q<SVGSVGElement>('.fe-match-svg');
  mpresetSel.innerHTML = `<option value="">Your own</option>${MATCHING_PRESETS.map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}`;

  let adj: boolean[][] = [];
  let mres: MatchResult | null = null;
  let mstep = 0;

  const clampSide = (el: HTMLInputElement, fallback: number): number => {
    const v = Math.round(Number(el.value));
    return Number.isFinite(v) ? Math.max(1, Math.min(MAX_SIDE, v)) : fallback;
  };

  function resize(nL: number, nR: number): void {
    adj = Array.from({ length: nL }, (_, l) => Array.from({ length: nR }, (_, r) => adj[l]?.[r] ?? false));
  }

  function drawGrid(): void {
    const nL = adj.length;
    const nR = adj[0]?.length ?? 0;
    const table = document.createElement('table');
    table.className = 'gs-table fe-grid';
    const head = document.createElement('tr');
    head.appendChild(document.createElement('th'));
    for (let r = 0; r < nR; r++) { const th = document.createElement('th'); th.textContent = `Job ${RIGHT_NAMES[r]}`; head.appendChild(th); }
    table.appendChild(head);
    for (let l = 0; l < nL; l++) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.textContent = `Applicant ${LEFT_NAMES[l]}`;
      tr.appendChild(th);
      for (let r = 0; r < nR; r++) {
        const td = document.createElement('td');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = adj[l][r];
        box.setAttribute('aria-label', `Applicant ${LEFT_NAMES[l]} can do job ${RIGHT_NAMES[r]}`);
        box.addEventListener('change', () => { adj[l][r] = box.checked; mpresetSel.value = ''; recompute(); });
        td.appendChild(box);
        tr.appendChild(td);
      }
      table.appendChild(tr);
    }
    gridWrap.replaceChildren(table);
  }

  function drawMatching(): void {
    if (!mres) return;
    const nL = adj.length;
    const nR = adj[0].length;
    const done = mstep === mres.steps.length;
    const step = mstep > 0 ? mres.steps[mstep - 1] : null;
    const matchL = step ? step.matchL : Array(nL).fill(-1);
    const pathSet = new Set(step && step.found ? step.pairs.map(([l, r]) => `${l},${r}`) : []);
    const violator = done ? hallViolator(nL, nR, adj, mres.matchL) : null;
    const cover = done ? minVertexCover(nL, nR, adj, mres.matchL) : null;
    const rowsN = Math.max(nL, nR);
    const H2 = Math.max(120, rowsN * 52 + 20);
    matchSvg.setAttribute('viewBox', `0 0 420 ${H2}`);
    matchSvg.replaceChildren();
    const spread = (i: number, count: number): number => (count === 1 ? H2 / 2 : 30 + (i * (H2 - 60)) / (count - 1));
    const ly = (l: number): number => spread(l, nL);
    const ry = (r: number): number => spread(r, nR);
    const LX = 90;
    const RX = 330;
    for (let l = 0; l < nL; l++) for (let r = 0; r < nR; r++) {
      if (!adj[l][r]) continue;
      const cls = ['fe-medge'];
      if (matchL[l] === r) cls.push('fe-matched');
      if (pathSet.has(`${l},${r}`)) cls.push('fe-path');
      svgEl('line', { x1: LX, y1: ly(l), x2: RX, y2: ry(r), class: cls.join(' ') }, matchSvg);
    }
    const inS = new Set(violator ? violator.S : []);
    const inN = new Set(violator ? violator.N : []);
    for (let l = 0; l < nL; l++) {
      const g = svgEl('g', { class: `gs-node${matchL[l] >= 0 ? ' gs-visited' : ''}${step && step.left === l && !done ? ' gs-current' : ''}${inS.has(l) ? ' fe-hall' : ''}${cover && cover.left.includes(l) ? ' fe-cover' : ''}` }, matchSvg);
      svgEl('circle', { cx: LX, cy: ly(l), r: 17 }, g);
      svgEl('text', { x: LX, y: ly(l) + 5, 'text-anchor': 'middle' }, g).textContent = LEFT_NAMES[l];
    }
    for (let r = 0; r < nR; r++) {
      const used = matchL.includes(r);
      const g = svgEl('g', { class: `gs-node${used ? ' gs-visited' : ''}${inN.has(r) ? ' fe-hall' : ''}${cover && cover.right.includes(r) ? ' fe-cover' : ''}` }, matchSvg);
      svgEl('circle', { cx: RX, cy: ry(r), r: 17 }, g);
      svgEl('text', { x: RX, y: ry(r) + 5, 'text-anchor': 'middle' }, g).textContent = RIGHT_NAMES[r];
    }
    svgEl('text', { x: LX, y: 14, 'text-anchor': 'middle', class: 'fe-side' }, matchSvg).textContent = 'Applicants';
    svgEl('text', { x: RX, y: 14, 'text-anchor': 'middle', class: 'fe-side' }, matchSvg).textContent = 'Jobs';

    const textEl = q<HTMLElement>('.fe-match-text');
    const notes: string[] = [];
    const size = matchL.filter((m) => m >= 0).length;
    if (!step) {
      textEl.textContent = 'No one is matched yet. Press “Next applicant” to try to place applicants A, B, C, … in turn.';
      notes.push('For each new applicant, look for an augmenting path: a path that starts at them, ends at a job nobody holds, and alternates between unused and used pairings. Flipping it makes one more pair.');
    } else if (!step.found) {
      textEl.textContent = `Applicant ${LEFT_NAMES[step.left]} cannot be placed: no augmenting path exists. ${size} matched so far.`;
    } else if (step.pairs.length === 1) {
      textEl.textContent = `Applicant ${LEFT_NAMES[step.left]} takes job ${RIGHT_NAMES[step.pairs[0][1]]}, which was free. ${size} matched so far.`;
    } else {
      textEl.textContent = `Applicant ${LEFT_NAMES[step.left]} needs a job that is taken, so others move: ${step.pairs.map(([l, r]) => `${LEFT_NAMES[l]}→${RIGHT_NAMES[r]}`).join(', ')}. ${size} matched so far.`;
      notes.push('The orange edges are the augmenting path. Each person on it moves to the next job along it, and the last job on the path was free, so the matching grows by one.');
    }
    if (done) {
      const total = mres.size;
      notes.push(`Maximum matching: ${total} pair${total === 1 ? '' : 's'} (${mres.matchL.map((r, l) => (r >= 0 ? `${LEFT_NAMES[l]}–${RIGHT_NAMES[r]}` : '')).filter(Boolean).join(', ') || 'none'}).`);
      if (violator) {
        notes.push(`Not every applicant can be matched. Hall’s condition fails for S = {${list(violator.S.map((l) => LEFT_NAMES[l]))}}: together they can do only ${violator.N.length} job${violator.N.length === 1 ? '' : 's'} ({${list(violator.N.map((r) => RIGHT_NAMES[r]))}}), fewer than ${violator.S.length} people. These are drawn in red.`);
      } else {
        notes.push('Every applicant has a job. Hall’s condition holds: any group of applicants can do at least as many different jobs as there are people in it.');
      }
      if (cover) notes.push(`König’s theorem: ${total} vertices, {${list([...cover.left.map((l) => LEFT_NAMES[l]), ...cover.right.map((r) => RIGHT_NAMES[r])])}} (drawn with a thick outline), touch every possible pairing, and no smaller set can. The matching and this cover have the same size.`);
    }
    q<HTMLElement>('.fe-match-notes').replaceChildren(...notes.map(li));
    q<HTMLButtonElement>('.fe-mstep').disabled = done;
    q<HTMLButtonElement>('.fe-mrun').disabled = done;
    q<HTMLButtonElement>('.fe-mback').disabled = mstep === 0;
  }

  function recompute(): void {
    mres = maxMatching(adj.length, adj[0].length, adj);
    mstep = 0;
    drawMatching();
  }

  function setPreset(id: string): void {
    const p = MATCHING_PRESETS.find((x) => x[0] === id);
    if (!p) return;
    const rows = p[2];
    adj = rows.map((row) => [...row].map((c) => c === '1'));
    nlIn.value = String(rows.length);
    nrIn.value = String(rows[0].length);
    drawGrid();
    recompute();
  }

  q<HTMLButtonElement>('.fe-mstep').addEventListener('click', () => { if (mres && mstep < mres.steps.length) { mstep++; drawMatching(); } });
  q<HTMLButtonElement>('.fe-mback').addEventListener('click', () => { if (mstep > 0) { mstep--; drawMatching(); } });
  q<HTMLButtonElement>('.fe-mrun').addEventListener('click', () => { if (mres) { mstep = mres.steps.length; drawMatching(); } });
  q<HTMLButtonElement>('.fe-mreset').addEventListener('click', () => { mstep = 0; drawMatching(); });
  for (const el of [nlIn, nrIn]) {
    el.addEventListener('input', () => {
      resize(clampSide(nlIn, 4), clampSide(nrIn, 4));
      mpresetSel.value = '';
      drawGrid();
      recompute();
    });
  }
  mpresetSel.addEventListener('change', () => setPreset(mpresetSel.value));

  // ---- start ----------------------------------------------------------------------------------------------------------------------------
  if (panels.includes('flow')) {
    const id = config.preset ?? FLOW_PRESETS[0][0];
    presetSel.value = id;
    edgesArea.value = (FLOW_PRESETS.find((p) => p[0] === id) ?? FLOW_PRESETS[0])[2];
    loadNetwork();
  }
  if (panels.includes('matching')) {
    const id = config.matching ?? MATCHING_PRESETS[0][0];
    mpresetSel.value = id;
    setPreset(id);
  }
}

