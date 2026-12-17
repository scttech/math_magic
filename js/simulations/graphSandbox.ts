// The graph sandbox: an interactive drawing of a graph that shows its properties, adjacency matrix and walk counts,
// and steps through BFS, DFS, Dijkstra, Prim and Kruskal. It is mounted into a lesson by lessonView.ts.
import { ALGORITHM_NAMES, NEEDS_START, PRESET_NAMES, adjacencyMatrix, cloneGraph, componentCount, degrees, eulerStatus, framesFor, hasEdge, isBipartite, labelOf, matrixPower, preset, removeNode, strongComponentCount } from './graphLogic.ts';
import type { Algorithm, Frame, Graph } from './graphLogic.ts';

export interface GraphSandboxConfig {
  preset?: string;
  directed?: boolean;
  weighted?: boolean;
  algorithms?: Algorithm[];
}

type Tool = 'move' | 'vertex' | 'edge' | 'delete' | 'weight';
const TOOLS: Array<[Tool, string, string]> = [
  ['move', 'Move', 'Drag a vertex to rearrange the drawing.'],
  ['vertex', 'Add vertex', 'Click an empty spot to add a vertex (up to 12).'],
  ['edge', 'Add edge', 'Click one vertex, then another, to join them.'],
  ['delete', 'Delete', 'Click a vertex or an edge to remove it.'],
  ['weight', 'Edit weight', 'Click an edge to change its weight (1 to 9, then back to 1).'],
];
const W = 600;
const H = 380;
const R = 18;
const MAX_NODES = 12;
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (parent) parent.appendChild(el);
  return el;
}

function plural(n: number, word: string): string {
  if (n === 1) return `1 ${word}`;
  return `${n} ${word === 'vertex' ? 'vertices' : `${word}s`}`;
}

export function mountGraphSandbox(container: HTMLElement, config: GraphSandboxConfig = {}): void {
  let graph: Graph = cloneGraph(preset(config.preset ?? 'house'));
  if (config.directed !== undefined) graph.directed = config.directed;
  let weighted = config.weighted ?? false;
  const algorithms: Algorithm[] = config.algorithms && config.algorithms.length ? config.algorithms : ['bfs', 'dfs', 'dijkstra', 'prim', 'kruskal'];
  let tool: Tool = 'move';
  let selected: number | null = null;
  let dragging: number | null = null;
  let algorithm: Algorithm = algorithms[0];
  let start = 0;
  let frames: Frame[] = [];
  let step = -1;
  let timer: number | null = null;
  let power = 1;

  container.classList.add('gs');
  container.innerHTML = `
    <div class="gs-toolbar">
      <div class="gs-tools" role="group" aria-label="Drawing tools"></div>
      <label>Example <select class="gs-preset"></select></label>
      <label class="gs-check"><input type="checkbox" class="gs-directed" /> Directed</label>
      <label class="gs-check"><input type="checkbox" class="gs-weighted" /> Show weights</label>
    </div>
    <svg class="gs-canvas" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph drawing area"></svg>
    <p class="gs-hint progress-text"></p>
    <div class="gs-algo">
      <label>Algorithm <select class="gs-algo-select"></select></label>
      <label class="gs-start-label">Start at <select class="gs-start"></select></label>
      <button type="button" class="btn secondary gs-back">Back</button>
      <button type="button" class="btn gs-step">Step</button>
      <button type="button" class="btn secondary gs-play">Play</button>
      <button type="button" class="btn secondary gs-reset">Reset</button>
    </div>
    <p class="gs-step-text" aria-live="polite"></p>
    <ul class="gs-info"></ul>
    <h3>About this graph</h3>
    <ul class="gs-props"></ul>
    <h3>Adjacency matrix</h3>
    <label>Show <select class="gs-power"></select></label>
    <div class="gs-matrix"></div>
    <p class="progress-text gs-matrix-note"></p>`;

  const q = <T extends Element>(sel: string): T => container.querySelector(sel) as T;
  const svg = q<SVGSVGElement>('.gs-canvas');
  const toolsEl = q<HTMLElement>('.gs-tools');
  const presetSel = q<HTMLSelectElement>('.gs-preset');
  const directedBox = q<HTMLInputElement>('.gs-directed');
  const weightedBox = q<HTMLInputElement>('.gs-weighted');
  const hint = q<HTMLElement>('.gs-hint');
  const algoSel = q<HTMLSelectElement>('.gs-algo-select');
  const startSel = q<HTMLSelectElement>('.gs-start');
  const startLabel = q<HTMLElement>('.gs-start-label');
  const backBtn = q<HTMLButtonElement>('.gs-back');
  const stepBtn = q<HTMLButtonElement>('.gs-step');
  const playBtn = q<HTMLButtonElement>('.gs-play');
  const resetBtn = q<HTMLButtonElement>('.gs-reset');
  const stepText = q<HTMLElement>('.gs-step-text');
  const infoEl = q<HTMLElement>('.gs-info');
  const propsEl = q<HTMLElement>('.gs-props');
  const powerSel = q<HTMLSelectElement>('.gs-power');
  const matrixEl = q<HTMLElement>('.gs-matrix');
  const matrixNote = q<HTMLElement>('.gs-matrix-note');

  // --- Static controls ---------------------------------------------------------------------------------------------------------------------

  for (const [id, label] of TOOLS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn secondary gs-tool';
    b.dataset.tool = id;
    b.textContent = label;
    b.addEventListener('click', () => { tool = id; selected = null; render(); });
    toolsEl.appendChild(b);
  }
  for (const [id, label] of Object.entries(PRESET_NAMES)) presetSel.add(new Option(label, id));
  presetSel.value = config.preset ?? 'house';
  for (const a of algorithms) algoSel.add(new Option(ALGORITHM_NAMES[a], a));
  for (let k = 1; k <= 5; k++) powerSel.add(new Option(k === 1 ? 'A (walks of length 1)' : `A^${k} (walks of length ${k})`, String(k)));
  directedBox.checked = graph.directed;
  weightedBox.checked = weighted;

  function stopPlaying(): void {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
    playBtn.textContent = 'Play';
  }
  function resetAlgorithm(): void {
    stopPlaying();
    frames = [];
    step = -1;
  }
  function graphChanged(): void {
    resetAlgorithm();
    if (start >= graph.nodes.length) start = 0;
    render();
  }

  presetSel.addEventListener('change', () => {
    graph = cloneGraph(preset(presetSel.value));
    directedBox.checked = graph.directed;
    weighted = presetSel.value === 'weighted';
    weightedBox.checked = weighted;
    selected = null;
    graphChanged();
  });
  directedBox.addEventListener('change', () => { graph.directed = directedBox.checked; graphChanged(); });
  weightedBox.addEventListener('change', () => { weighted = weightedBox.checked; render(); });
  algoSel.addEventListener('change', () => { algorithm = algoSel.value as Algorithm; resetAlgorithm(); render(); });
  startSel.addEventListener('change', () => { start = Number(startSel.value); resetAlgorithm(); render(); });
  powerSel.addEventListener('change', () => { power = Number(powerSel.value); renderMatrix(); });

  function ensureFrames(): void {
    if (frames.length === 0) frames = framesFor(algorithm, graph, start);
  }
  stepBtn.addEventListener('click', () => {
    ensureFrames();
    if (step < frames.length - 1) step++;
    if (step >= frames.length - 1) stopPlaying();
    render();
  });
  backBtn.addEventListener('click', () => { stopPlaying(); if (step >= 0) step--; render(); });
  resetBtn.addEventListener('click', () => { resetAlgorithm(); render(); });
  playBtn.addEventListener('click', () => {
    if (timer !== null) { stopPlaying(); return; }
    ensureFrames();
    if (frames.length === 0) return;
    if (step >= frames.length - 1) step = -1;
    playBtn.textContent = 'Pause';
    timer = window.setInterval(() => {
      if (!container.isConnected) { stopPlaying(); return; }
      if (step < frames.length - 1) step++;
      if (step >= frames.length - 1) stopPlaying();
      render();
    }, 1000);
  });

  // --- Drawing and editing -------------------------------------------------------------------------------------------------------------------

  const point = (ev: PointerEvent): { x: number; y: number } => {
    const rect = svg.getBoundingClientRect();
    return { x: Math.max(R, Math.min(W - R, ((ev.clientX - rect.left) * W) / rect.width)), y: Math.max(R, Math.min(H - R, ((ev.clientY - rect.top) * H) / rect.height)) };
  };
  const hitNode = (ev: Event): number | null => {
    const t = (ev.target as Element).closest('[data-node]');
    return t ? Number((t as HTMLElement).dataset.node ?? (t as SVGElement).getAttribute('data-node')) : null;
  };
  const hitEdge = (ev: Event): number | null => {
    const t = (ev.target as Element).closest('[data-edge]');
    return t ? Number(t.getAttribute('data-edge')) : null;
  };

  svg.addEventListener('pointerdown', (ev) => {
    const node = hitNode(ev);
    const edge = hitEdge(ev);
    if (tool === 'move' && node !== null) {
      dragging = node;
      svg.setPointerCapture(ev.pointerId);
      ev.preventDefault();
      return;
    }
    if (tool === 'vertex' && node === null && edge === null && graph.nodes.length < MAX_NODES) {
      const p = point(ev);
      graph.nodes.push({ x: Math.round(p.x), y: Math.round(p.y) });
      graphChanged();
    } else if (tool === 'edge' && node !== null) {
      if (selected === null) selected = node;
      else if (selected === node) selected = null;
      else {
        if (!hasEdge(graph, selected, node)) graph.edges.push({ u: selected, v: node, w: weighted ? Math.floor(Math.random() * 9) + 1 : 1 });
        selected = null;
        graphChanged();
        return;
      }
      render();
    } else if (tool === 'delete') {
      if (node !== null) { graph = removeNode(graph, node); graphChanged(); }
      else if (edge !== null) { graph.edges.splice(edge, 1); graphChanged(); }
    } else if (tool === 'weight' && edge !== null) {
      graph.edges[edge].w = (graph.edges[edge].w % 9) + 1;
      if (!weighted) { weighted = true; weightedBox.checked = true; }
      graphChanged();
    }
  });
  svg.addEventListener('pointermove', (ev) => {
    if (dragging === null) return;
    const p = point(ev);
    graph.nodes[dragging].x = Math.round(p.x);
    graph.nodes[dragging].y = Math.round(p.y);
    renderCanvas();
  });
  const endDrag = (): void => { dragging = null; };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  function renderCanvas(): void {
    svg.replaceChildren();
    const frame = step >= 0 ? frames[step] : null;
    const defs = svgEl('defs', {}, svg);
    const marker = svgEl('marker', { id: 'gs-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 12, markerHeight: 12, orient: 'auto-start-reverse' }, defs);
    svgEl('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'gs-arrow-head' }, marker);

    graph.edges.forEach((e, i) => {
      const a = graph.nodes[e.u];
      const b = graph.nodes[e.v];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const curved = graph.directed && graph.edges.some((o) => o.u === e.v && o.v === e.u);
      const bend = curved ? 26 : 0;
      const cx = (a.x + b.x) / 2 - uy * bend;
      const cy = (a.y + b.y) / 2 + ux * bend;
      const x1 = a.x + ux * R;
      const y1 = a.y + uy * R;
      const x2 = b.x - ux * (R + (graph.directed ? 2 : 0));
      const y2 = b.y - uy * (R + (graph.directed ? 2 : 0));
      const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
      const cls = ['gs-edge'];
      if (frame?.tree.includes(i)) cls.push('gs-tree');
      if (frame?.rejected.includes(i)) cls.push('gs-rejected');
      const attrs: Record<string, string | number> = { d, class: cls.join(' '), fill: 'none' };
      if (graph.directed) attrs['marker-end'] = 'url(#gs-arrow)';
      svgEl('path', attrs, svg);
      svgEl('path', { d, class: 'gs-edge-hit', 'data-edge': i, fill: 'none' }, svg);
      if (weighted) {
        const lx = (x1 + 2 * cx + x2) / 4;
        const ly = (y1 + 2 * cy + y2) / 4;
        svgEl('circle', { cx: lx, cy: ly, r: 10, class: 'gs-weight-bg' }, svg);
        const t = svgEl('text', { x: lx, y: ly + 4, class: 'gs-weight', 'text-anchor': 'middle' }, svg);
        t.textContent = String(e.w);
      }
    });

    graph.nodes.forEach((n, i) => {
      const cls = ['gs-node'];
      if (frame?.visited.includes(i)) cls.push('gs-visited');
      if (frame?.current === i) cls.push('gs-current');
      if (selected === i) cls.push('gs-selected');
      const g = svgEl('g', { class: cls.join(' '), 'data-node': i }, svg);
      svgEl('circle', { cx: n.x, cy: n.y, r: R }, g);
      const t = svgEl('text', { x: n.x, y: n.y + 5, 'text-anchor': 'middle' }, g);
      t.textContent = labelOf(i);
    });
    if (graph.nodes.length === 0) {
      const t = svgEl('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', class: 'gs-empty' }, svg);
      t.textContent = 'Choose “Add vertex” and click here to start drawing.';
    }
  }

  function renderProps(): void {
    const n = graph.nodes.length;
    const m = graph.edges.length;
    const { degree, inDeg, outDeg } = degrees(graph);
    const items: string[] = [`${plural(n, 'vertex')} and ${plural(m, graph.directed ? 'arc' : 'edge')}.`];
    if (n > 0) {
      if (graph.directed) {
        items.push(`In-degrees: ${inDeg.map((d, i) => `${labelOf(i)} = ${d}`).join(', ')}. Out-degrees: ${outDeg.map((d, i) => `${labelOf(i)} = ${d}`).join(', ')}.`);
        items.push(`Sum of in-degrees = ${inDeg.reduce((a, b) => a + b, 0)}, sum of out-degrees = ${outDeg.reduce((a, b) => a + b, 0)}; both equal the number of arcs (${m}).`);
        items.push(`${plural(strongComponentCount(graph), 'strongly connected component')} and ${plural(componentCount(graph), 'weakly connected component')}.`);
      } else {
        items.push(`Degrees: ${degree.map((d, i) => `${labelOf(i)} = ${d}`).join(', ')}.`);
        items.push(`Handshake check: the degrees add to ${degree.reduce((a, b) => a + b, 0)}, which is 2 × ${m}.`);
        const c = componentCount(graph);
        items.push(c === 1 ? 'The graph is connected.' : `The graph has ${c} connected components.`);
        items.push(isBipartite(graph) ? 'It is bipartite (it can be 2-coloured).' : 'It is not bipartite (it has an odd cycle).');
        const euler = eulerStatus(graph);
        items.push(euler === 'circuit' ? 'It has an Euler circuit: every degree is even.' : euler === 'path' ? 'It has an Euler path but no circuit: exactly two vertices have odd degree.' : `It has no Euler path: ${componentCount(graph) > 1 && m > 0 && degree.filter((d) => d % 2 === 1).length <= 2 ? 'its edges are not all in one connected piece.' : `${degree.filter((d) => d % 2 === 1).length} vertices have odd degree (at most two are allowed), or it is disconnected.`}`);
      }
    }
    propsEl.replaceChildren(...items.map((text) => { const li = document.createElement('li'); li.textContent = text; return li; }));
  }

  function renderMatrix(): void {
    const n = graph.nodes.length;
    if (n === 0) { matrixEl.replaceChildren(); matrixNote.textContent = ''; return; }
    const M = matrixPower(adjacencyMatrix(graph), power);
    const table = document.createElement('table');
    table.className = 'gs-table';
    const head = table.createTHead().insertRow();
    head.appendChild(document.createElement('th'));
    for (let j = 0; j < n; j++) { const th = document.createElement('th'); th.scope = 'col'; th.textContent = labelOf(j); head.appendChild(th); }
    const body = table.createTBody();
    M.forEach((row, i) => {
      const tr = body.insertRow();
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = labelOf(i);
      tr.appendChild(th);
      row.forEach((x) => { const td = tr.insertCell(); td.textContent = String(x); if (x > 0) td.className = 'gs-nonzero'; });
    });
    matrixEl.replaceChildren(table);
    matrixNote.textContent = power === 1 ? 'A 1 means the two vertices are joined (for a directed graph, from the row to the column).' : `The entry in row i, column j is the number of walks of length ${power} from i to j.`;
  }

  function render(): void {
    toolsEl.querySelectorAll<HTMLButtonElement>('.gs-tool').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
    hint.textContent = (TOOLS.find((t) => t[0] === tool)?.[2] ?? '') + (tool === 'edge' && selected !== null ? ` Now click the vertex to join to ${labelOf(selected)}.` : '');
    startSel.replaceChildren(...graph.nodes.map((_, i) => new Option(labelOf(i), String(i), false, i === start)));
    startLabel.hidden = !NEEDS_START[algorithm];
    algoSel.value = algorithm;
    const frame = step >= 0 ? frames[step] : null;
    backBtn.disabled = step < 0;
    stepBtn.disabled = graph.nodes.length === 0 || (frames.length > 0 && step >= frames.length - 1);
    playBtn.disabled = graph.nodes.length === 0;
    stepText.textContent = frame ? frame.text : graph.nodes.length === 0 ? '' : 'Choose an algorithm and press Step (or Play) to watch it run on this graph.';
    infoEl.replaceChildren(...(frame ? frame.info : []).map((text) => { const li = document.createElement('li'); li.textContent = text; return li; }));
    renderCanvas();
    renderProps();
    renderMatrix();
  }

  render();
}
