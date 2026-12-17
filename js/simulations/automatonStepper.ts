// The automata stepper: draw a DFA or NFA (with ε-moves), run it on a string one symbol at a time, and see its
// equivalent DFA and minimal form. It is mounted into a lesson by lessonView.ts.
import { EPS, MACHINE_PRESETS, cloneMachine, countAccepted, isDeterministic, machinePreset, missingTransitions, refinementRounds, removeState, runFrames, setText, shortestAccepted, stateLabel, subsetConstruction } from './automataLogic.ts';
import type { Machine, RunFrame } from './automataLogic.ts';

export interface AutomatonConfig {
  preset?: string;
  input?: string;
}

type Tool = 'move' | 'state' | 'transition' | 'accept' | 'start' | 'delete';
const TOOLS: Array<[Tool, string, string]> = [
  ['move', 'Move', 'Drag a state to rearrange the drawing.'],
  ['state', 'Add state', 'Click an empty spot to add a state (up to 8).'],
  ['transition', 'Add transition', 'Click a state, then the state it goes to (click the same state twice for a loop). It is labelled with the symbol chosen next to “Symbol”.'],
  ['accept', 'Accepting', 'Click a state to make it accepting (a double circle), or to make it ordinary again.'],
  ['start', 'Start', 'Click a state to make it the start state.'],
  ['delete', 'Delete', 'Click a state to remove it, or an arrow to remove all its transitions.'],
];
const W = 600;
const H = 300;
const R = 24;
const MAX_STATES = 8;
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag: string, attrs: Record<string, string | number> = {}, parent?: Element): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (parent) parent.appendChild(el);
  return el;
}
const li = (text: string): HTMLLIElement => { const el = document.createElement('li'); el.textContent = text; return el; };

interface Arrow {
  from: number;
  to: number;
  label: string;
  ids: number[];
}
function arrowsOf(m: Machine): Arrow[] {
  const map = new Map<string, Arrow>();
  m.transitions.forEach((t, i) => {
    const key = `${t.from}>${t.to}`;
    const a = map.get(key) ?? { from: t.from, to: t.to, label: '', ids: [] };
    a.ids.push(i);
    map.set(key, a);
  });
  const order = (s: string): number => (s === EPS ? 99 : s.charCodeAt(0));
  return [...map.values()].map((a) => ({ ...a, label: a.ids.map((i) => m.transitions[i].symbol).sort((x, y) => order(x) - order(y)).join(', ') }));
}

export function mountAutomatonStepper(container: HTMLElement, config: AutomatonConfig = {}): void {
  const presetName = config.preset ?? 'endsWith01';
  let machine = cloneMachine(machinePreset(presetName));
  let tool: Tool = 'move';
  let selected: number | null = null;
  let dragging: number | null = null;
  let symbol = machine.alphabet[0];
  let input = config.input ?? '';
  let frames: RunFrame[] = [];
  let step = -1;
  let timer: number | null = null;

  container.classList.add('gs', 'as');
  container.innerHTML = `
    <div class="gs-toolbar">
      <div class="gs-tools" role="group" aria-label="Drawing tools"></div>
      <label>Symbol <select class="as-symbol"></select></label>
      <label>Example <select class="gs-preset"></select></label>
    </div>
    <svg class="gs-canvas" viewBox="0 0 ${W} ${H}" role="img" aria-label="State diagram drawing area"></svg>
    <p class="gs-hint progress-text"></p>
    <div class="gs-algo">
      <label>Input string <input type="text" class="as-input" autocomplete="off" spellcheck="false" size="16" /></label>
      <button type="button" class="btn secondary gs-back">Back</button>
      <button type="button" class="btn gs-step">Step</button>
      <button type="button" class="btn secondary gs-play">Play</button>
      <button type="button" class="btn secondary gs-reset">Reset</button>
    </div>
    <div class="as-tape" aria-label="Input tape"></div>
    <p class="gs-step-text" aria-live="polite"></p>
    <h3>About this machine</h3>
    <ul class="gs-props"></ul>
    <details class="as-subset"><summary>Equivalent DFA (subset construction)</summary><div class="as-subset-body"></div></details>
    <details class="as-min"><summary>Minimization (partition refinement)</summary><div class="as-min-body"></div></details>`;

  const q = <T extends Element>(sel: string): T => container.querySelector(sel) as T;
  const svg = q<SVGSVGElement>('.gs-canvas');
  const toolsEl = q<HTMLElement>('.gs-tools');
  const symbolSel = q<HTMLSelectElement>('.as-symbol');
  const presetSel = q<HTMLSelectElement>('.gs-preset');
  const hint = q<HTMLElement>('.gs-hint');
  const inputEl = q<HTMLInputElement>('.as-input');
  const backBtn = q<HTMLButtonElement>('.gs-back');
  const stepBtn = q<HTMLButtonElement>('.gs-step');
  const playBtn = q<HTMLButtonElement>('.gs-play');
  const resetBtn = q<HTMLButtonElement>('.gs-reset');
  const tapeEl = q<HTMLElement>('.as-tape');
  const stepText = q<HTMLElement>('.gs-step-text');
  const propsEl = q<HTMLElement>('.gs-props');
  const subsetBody = q<HTMLElement>('.as-subset-body');
  const minBody = q<HTMLElement>('.as-min-body');

  inputEl.value = input;
  for (const [id, label] of TOOLS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn secondary gs-tool';
    b.dataset.tool = id;
    b.textContent = label;
    b.addEventListener('click', () => { tool = id; selected = null; render(); });
    toolsEl.appendChild(b);
  }
  for (const [id, label] of Object.entries(MACHINE_PRESETS)) presetSel.add(new Option(label, id));
  presetSel.value = presetName;

  function fillSymbols(): void {
    symbolSel.replaceChildren(...[...machine.alphabet, EPS].map((s) => new Option(s === EPS ? 'ε (empty move)' : s, s)));
    if (!machine.alphabet.includes(symbol) && symbol !== EPS) symbol = machine.alphabet[0];
    symbolSel.value = symbol;
  }
  fillSymbols();

  function stopPlaying(): void {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
    playBtn.textContent = 'Play';
  }
  function resetRun(): void {
    stopPlaying();
    frames = [];
    step = -1;
  }
  function machineChanged(): void {
    resetRun();
    render();
  }
  function ensureFrames(): void {
    if (frames.length === 0) frames = runFrames(machine, input);
  }

  presetSel.addEventListener('change', () => {
    machine = cloneMachine(machinePreset(presetSel.value));
    selected = null;
    fillSymbols();
    machineChanged();
  });
  symbolSel.addEventListener('change', () => { symbol = symbolSel.value; });
  inputEl.addEventListener('input', () => { input = inputEl.value.replace(/\s+/g, ''); resetRun(); render(); });
  stepBtn.addEventListener('click', () => {
    ensureFrames();
    if (step < frames.length - 1) step++;
    if (step >= frames.length - 1) stopPlaying();
    render();
  });
  backBtn.addEventListener('click', () => { stopPlaying(); if (step >= 0) step--; render(); });
  resetBtn.addEventListener('click', () => { resetRun(); render(); });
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
    }, 900);
  });

  // --- Editing ------------------------------------------------------------------------------------------------------------------------------

  const point = (ev: PointerEvent): { x: number; y: number } => {
    const rect = svg.getBoundingClientRect();
    return { x: Math.max(R, Math.min(W - R, ((ev.clientX - rect.left) * W) / rect.width)), y: Math.max(R + 40, Math.min(H - R, ((ev.clientY - rect.top) * H) / rect.height)) };
  };
  const hit = (ev: Event, attr: string): number | null => {
    const t = (ev.target as Element).closest(`[${attr}]`);
    return t ? Number(t.getAttribute(attr)) : null;
  };

  svg.addEventListener('pointerdown', (ev) => {
    const node = hit(ev, 'data-state');
    const arrow = hit(ev, 'data-arrow');
    if (tool === 'move' && node !== null) {
      dragging = node;
      svg.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    } else if (tool === 'state' && node === null && arrow === null && machine.states.length < MAX_STATES) {
      const p = point(ev);
      machine.states.push({ x: Math.round(p.x), y: Math.round(p.y), accepting: false });
      machineChanged();
    } else if (tool === 'transition' && node !== null) {
      if (selected === null) { selected = node; render(); return; }
      if (!machine.transitions.some((t) => t.from === selected && t.to === node && t.symbol === symbol)) machine.transitions.push({ from: selected, to: node, symbol });
      selected = null;
      machineChanged();
    } else if (tool === 'accept' && node !== null) {
      machine.states[node].accepting = !machine.states[node].accepting;
      machineChanged();
    } else if (tool === 'start' && node !== null) {
      machine.start = node;
      machineChanged();
    } else if (tool === 'delete') {
      if (node !== null) { machine = removeState(machine, node); machineChanged(); }
      else if (arrow !== null) {
        const a = arrowsOf(machine)[arrow];
        machine.transitions = machine.transitions.filter((_, i) => !a.ids.includes(i));
        machineChanged();
      }
    }
  });
  svg.addEventListener('pointermove', (ev) => {
    if (dragging === null) return;
    const p = point(ev);
    machine.states[dragging].x = Math.round(p.x);
    machine.states[dragging].y = Math.round(p.y);
    renderCanvas();
  });
  const endDrag = (): void => { dragging = null; };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  // --- Rendering ----------------------------------------------------------------------------------------------------------------------------

  function renderCanvas(): void {
    svg.replaceChildren();
    const frame = step >= 0 ? frames[step] : null;
    const defs = svgEl('defs', {}, svg);
    const marker = svgEl('marker', { id: 'as-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 12, markerHeight: 12, orient: 'auto-start-reverse' }, defs);
    svgEl('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'gs-arrow-head' }, marker);

    const arrows = arrowsOf(machine);
    arrows.forEach((a, index) => {
      const used = frame !== null && a.ids.some((i) => frame.used.includes(i));
      const cls = `gs-edge${used ? ' as-used' : ''}`;
      const s = machine.states[a.from];
      let d: string;
      let lx: number;
      let ly: number;
      if (a.from === a.to) {
        d = `M ${s.x - 12} ${s.y - R + 3} C ${s.x - 42} ${s.y - R - 52} ${s.x + 42} ${s.y - R - 52} ${s.x + 12} ${s.y - R + 3}`;
        lx = s.x;
        ly = s.y - R - 40;
      } else {
        const t = machine.states[a.to];
        const dx = t.x - s.x;
        const dy = t.y - s.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const reverse = arrows.some((o) => o.from === a.to && o.to === a.from);
        const bend = reverse ? 30 : 0;
        const cx = (s.x + t.x) / 2 - uy * bend;
        const cy = (s.y + t.y) / 2 + ux * bend;
        d = `M ${s.x + ux * R} ${s.y + uy * R} Q ${cx} ${cy} ${t.x - ux * (R + 3)} ${t.y - uy * (R + 3)}`;
        lx = (s.x + t.x) / 4 + cx / 2 - uy * (reverse ? 6 : 12);
        ly = (s.y + t.y) / 4 + cy / 2 + ux * (reverse ? 6 : 12);
      }
      svgEl('path', { d, class: cls, fill: 'none', 'marker-end': 'url(#as-arrow)' }, svg);
      svgEl('path', { d, class: 'gs-edge-hit', 'data-arrow': index, fill: 'none' }, svg);
      const text = svgEl('text', { x: lx, y: ly, class: 'as-label', 'text-anchor': 'middle' }, svg);
      text.textContent = a.label;
    });

    if (machine.states.length > 0) {
      const s = machine.states[machine.start];
      svgEl('path', { d: `M ${s.x - R - 40} ${s.y} L ${s.x - R - 3} ${s.y}`, class: 'gs-edge', fill: 'none', 'marker-end': 'url(#as-arrow)' }, svg);
    }
    machine.states.forEach((s, i) => {
      const cls = ['gs-node'];
      if (frame?.active.includes(i)) cls.push('gs-visited');
      if (frame?.verdict && frame.active.includes(i) && s.accepting) cls.push('as-accepted');
      if (selected === i) cls.push('gs-selected');
      const g = svgEl('g', { class: cls.join(' '), 'data-state': i }, svg);
      svgEl('circle', { cx: s.x, cy: s.y, r: R }, g);
      if (s.accepting) svgEl('circle', { cx: s.x, cy: s.y, r: R - 5, class: 'as-inner' }, g);
      const t = svgEl('text', { x: s.x, y: s.y + 5, 'text-anchor': 'middle' }, g);
      t.textContent = stateLabel(i);
    });
    if (machine.states.length === 0) {
      const t = svgEl('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', class: 'gs-empty' }, svg);
      t.textContent = 'Choose “Add state” and click here to start drawing.';
    }
  }

  function renderTape(): void {
    const frame = step >= 0 ? frames[step] : null;
    const chars = [...input];
    tapeEl.replaceChildren(...chars.map((ch, i) => {
      const cell = document.createElement('span');
      cell.className = 'as-cell';
      if (frame && i < frame.consumed) cell.classList.add('as-read');
      if (frame && i === frame.consumed - 1) cell.classList.add('as-just-read');
      if (frame && !machine.alphabet.includes(ch) && i < frame.consumed) cell.classList.add('as-bad');
      cell.textContent = ch;
      return cell;
    }));
    if (frame?.verdict) {
      const v = document.createElement('strong');
      v.className = frame.verdict === 'accept' ? 'as-verdict as-yes' : 'as-verdict as-no';
      v.textContent = frame.verdict === 'accept' ? ' Accepted' : ' Rejected';
      tapeEl.appendChild(v);
    }
  }

  function renderProps(): void {
    const n = machine.states.length;
    if (n === 0) { propsEl.replaceChildren(); subsetBody.replaceChildren(); minBody.replaceChildren(); return; }
    const det = isDeterministic(machine);
    const missing = missingTransitions(machine);
    const items = [`${n} state${n === 1 ? '' : 's'}, ${machine.transitions.length} transition${machine.transitions.length === 1 ? '' : 's'}, alphabet {${machine.alphabet.join(', ')}}.`];
    if (det) items.push(missing === 0 ? 'It is a DFA: every state has exactly one transition for every symbol.' : `It is deterministic but incomplete: ${missing} state/symbol pair${missing === 1 ? ' has' : 's have'} no transition, so a missing move sends the machine to an implicit dead state.`);
    else items.push(machine.transitions.some((t) => t.symbol === EPS) ? 'It is an NFA with ε-moves: a state may have several moves on a symbol, and ε-moves cost no input.' : 'It is an NFA: some state has two or more transitions on the same symbol.');
    const shortest = shortestAccepted(machine);
    items.push(shortest === null ? 'It accepts no string at all (its language is empty).' : `The shortest string it accepts is ${shortest === '' ? 'the empty string ε' : `“${shortest}”`}.`);
    const counts = countAccepted(machine, 6);
    items.push(`Accepted strings by length 0, 1, …, 6: ${counts.join(', ')} (there are ${machine.alphabet.length}ⁿ strings of length n).`);
    propsEl.replaceChildren(...items.map(li));

    const d = subsetConstruction(machine);
    const table = document.createElement('table');
    table.className = 'gs-table';
    const head = table.createTHead().insertRow();
    for (const h of ['DFA state', 'Set of machine states', ...machine.alphabet.map((a) => `on ${a}`), 'Accepting?']) { const th = document.createElement('th'); th.textContent = h; head.appendChild(th); }
    const body = table.createTBody();
    d.subsets.forEach((subset, i) => {
      const tr = body.insertRow();
      [`D${i}${i === 0 ? ' (start)' : ''}`, setText(subset), ...d.next[i].map((t) => `D${t}`), d.accepting[i] ? 'yes' : 'no'].forEach((cell) => { tr.insertCell().textContent = cell; });
    });
    const note = document.createElement('p');
    note.className = 'progress-text';
    note.textContent = `Each DFA state stands for the set of machine states that could be active at once. ${d.subsets.length} DFA state${d.subsets.length === 1 ? ' is' : 's are'} reachable${d.subsets.some((s) => s.length === 0) ? ' (the empty set is the dead state)' : ''}.`;
    subsetBody.replaceChildren(table, note);

    const rounds = refinementRounds(d);
    const roundText = (r: number[][]): string => r.map((cls) => `{${cls.map((i) => `D${i}`).join(', ')}}`).join('  ');
    const list = document.createElement('ul');
    rounds.forEach((r, i) => list.appendChild(li(`${i === 0 ? 'Start: accepting vs. not' : `Round ${i}`}: ${roundText(r)}`)));
    const last = rounds[rounds.length - 1];
    const summary = document.createElement('p');
    summary.textContent = `No class splits any further, so the minimal DFA for this language has ${last.length} state${last.length === 1 ? '' : 's'}.`;
    minBody.replaceChildren(list, summary);
  }

  function render(): void {
    toolsEl.querySelectorAll<HTMLButtonElement>('.gs-tool').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
    hint.textContent = (TOOLS.find((t) => t[0] === tool)?.[2] ?? '') + (tool === 'transition' && selected !== null ? ` Now click the state that ${stateLabel(selected)} goes to.` : '');
    const frame = step >= 0 ? frames[step] : null;
    backBtn.disabled = step < 0;
    stepBtn.disabled = machine.states.length === 0 || (frames.length > 0 && step >= frames.length - 1);
    playBtn.disabled = machine.states.length === 0;
    const bad = [...input].filter((c) => !machine.alphabet.includes(c));
    stepText.textContent = frame ? frame.text : machine.states.length === 0 ? '' : bad.length ? `Note: “${[...new Set(bad)].join('')}” is not in the alphabet {${machine.alphabet.join(', ')}}.` : 'Type a string and press Step (or Play) to run the machine on it.';
    renderCanvas();
    renderTape();
    renderProps();
  }

  render();
}
