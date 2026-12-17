// The Boolean circuit explorer: type an expression, see it as a circuit you can switch on and off, its truth table, its
// minimal sum of products, and a Karnaugh map with the groups drawn. It is mounted into a lesson by lessonView.js.
import { CIRCUIT_PRESETS, buildCircuit, collectVars, evalCircuit, implicantText, kmapLayout, mintermsOf, minimalCover, parseExpression, sopText, toText, truthTable } from './circuitLogic.ts';
import type { Ast, Circuit, Implicant } from './circuitLogic.ts';

export type CircuitPanel = 'circuit' | 'table' | 'kmap';
export interface CircuitConfig {
  expr?: string;
  panels?: CircuitPanel[];
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag: string, attrs: Record<string, string | number> = {}, parent?: Element): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (parent) parent.appendChild(el);
  return el;
}
const li = (text: string): HTMLLIElement => { const el = document.createElement('li'); el.textContent = text; return el; };
const bit = (b: boolean): string => (b ? '1' : '0');
const GROUP_COLOURS = ['#cfe0ff', '#ffe0b8', '#cfe8d8', '#f6cfe6', '#d9d2f5', '#ffe9a8'];

const COL_W = 118;
const ROW_H = 58;
const NODE_W = 58;
const NODE_H = 34;

export function mountCircuitExplorer(container: HTMLElement, config: CircuitConfig = {}): void {
  const panels = config.panels && config.panels.length ? config.panels : (['circuit', 'table', 'kmap'] as CircuitPanel[]);
  container.classList.add('gs', 'ce');
  container.innerHTML = `
    <div class="gs-toolbar">
      <label class="ce-expr-label">Expression <input type="text" class="ce-expr" spellcheck="false" autocomplete="off" /></label>
      <label>Example <select class="ce-preset"></select></label>
    </div>
    <p class="progress-text ce-help">Write it with · or ∧ (and), + or ∨ (or), ¬ or ' (not), ⊕ (xor), → (implies), or the words AND, OR, NOT, XOR, NAND, NOR. Up to five letters.</p>
    <p class="ce-error" role="alert" hidden></p>
    <div class="ce-body">
      <section class="ce-panel" data-panel="circuit" hidden>
        <h3>The circuit</h3>
        <div class="gs-toolbar ce-switches" role="group" aria-label="Input switches"></div>
        <svg class="ce-svg" role="img" aria-label="Logic circuit"></svg>
        <p class="gs-step-text ce-summary" aria-live="polite"></p>
      </section>
      <section class="ce-panel" data-panel="table" hidden>
        <h3>Truth table</h3>
        <div class="ce-table-wrap"></div>
        <p class="progress-text ce-minterms"></p>
      </section>
      <section class="ce-panel" data-panel="kmap" hidden>
        <h3>Simplest form and Karnaugh map</h3>
        <p class="gs-step-text ce-sop" aria-live="polite"></p>
        <div class="ce-kmap-wrap"></div>
        <ul class="gs-props ce-kmap-notes"></ul>
      </section>
    </div>`;
  const q = <T extends Element>(sel: string): T => container.querySelector(sel) as T;
  for (const p of panels) q<HTMLElement>(`[data-panel="${p}"]`).hidden = false;

  const exprIn = q<HTMLInputElement>('.ce-expr');
  const presetSel = q<HTMLSelectElement>('.ce-preset');
  const errorEl = q<HTMLElement>('.ce-error');
  const svg = q<SVGSVGElement>('.ce-svg');
  const switches = q<HTMLElement>('.ce-switches');

  presetSel.innerHTML = `<option value="">Type your own</option>${CIRCUIT_PRESETS.map(([e, label], i) => `<option value="${i}">${label}: ${e}</option>`).join('')}`;

  let ast: Ast | null = null;
  let vars: string[] = [];
  let circuit: Circuit | null = null;
  let values: Record<string, boolean> = {};

  function currentIndex(): number {
    return vars.reduce((s, v, k) => s + (values[v] ? 1 << (vars.length - 1 - k) : 0), 0);
  }

  function drawCircuit(): void {
    if (!circuit || !ast) return;
    const wires = evalCircuit(circuit, values);
    const maxRows = Math.max(...Array.from({ length: circuit.levels + 1 }, (_, l) => circuit!.nodes.filter((n) => n.level === l).length));
    const width = 40 + (circuit.levels + 1) * COL_W + 60;
    const height = Math.max(110, maxRows * ROW_H + 30);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.replaceChildren();
    const pos = (id: number): { x: number; y: number } => {
      const n = circuit!.nodes[id];
      const count = circuit!.nodes.filter((m) => m.level === n.level).length;
      return { x: 30 + n.level * COL_W, y: height / 2 + (n.row - (count - 1) / 2) * ROW_H };
    };
    // Wires first, so the boxes sit on top of them.
    for (const n of circuit.nodes) {
      n.inputs.forEach((src, k) => {
        const a = pos(src);
        const b = pos(n.id);
        const ax = a.x + (circuit!.nodes[src].kind === 'gate' ? NODE_W / 2 : 16);
        const bx = b.x - NODE_W / 2;
        const by = b.y + (n.inputs.length === 2 ? (k === 0 ? -9 : 9) : 0);
        const mid = (ax + bx) / 2;
        svgEl('path', { d: `M ${ax} ${a.y} C ${mid} ${a.y}, ${mid} ${by}, ${bx} ${by}`, class: `ce-wire${wires[src] ? ' ce-on' : ''}`, fill: 'none' }, svg);
      });
    }
    const out = pos(circuit.output);
    const outStart = out.x + (circuit.nodes[circuit.output].kind === 'gate' ? NODE_W / 2 : 16);
    svgEl('line', { x1: outStart, y1: out.y, x2: outStart + 38, y2: out.y, class: `ce-wire${wires[circuit.output] ? ' ce-on' : ''}` }, svg);
    const outDot = svgEl('circle', { cx: outStart + 50, cy: out.y, r: 13, class: `ce-out${wires[circuit.output] ? ' ce-on' : ''}` }, svg);
    outDot.setAttribute('aria-label', `Output ${bit(wires[circuit.output])}`);
    svgEl('text', { x: outStart + 50, y: out.y + 5, 'text-anchor': 'middle', class: 'ce-val' }, svg).textContent = bit(wires[circuit.output]);

    for (const n of circuit.nodes) {
      const p = pos(n.id);
      const on = wires[n.id];
      if (n.kind === 'gate') {
        const g = svgEl('g', { class: `ce-gate${on ? ' ce-on' : ''}` }, svg);
        svgEl('rect', { x: p.x - NODE_W / 2, y: p.y - NODE_H / 2, width: NODE_W, height: NODE_H, rx: 8 }, g);
        svgEl('text', { x: p.x, y: p.y + 4, 'text-anchor': 'middle', class: 'ce-gate-label' }, g).textContent = n.label;
        svgEl('text', { x: p.x + NODE_W / 2 - 4, y: p.y - NODE_H / 2 - 4, 'text-anchor': 'end', class: 'ce-val ce-val-small' }, g).textContent = bit(on);
      } else {
        const g = svgEl('g', { class: `ce-input${on ? ' ce-on' : ''}${n.kind === 'input' ? ' ce-toggle' : ''}`, tabindex: n.kind === 'input' ? 0 : -1 }, svg);
        svgEl('circle', { cx: p.x, cy: p.y, r: 16 }, g);
        svgEl('text', { x: p.x, y: p.y + 5, 'text-anchor': 'middle', class: 'ce-input-label' }, g).textContent = n.label;
        if (n.kind === 'input') {
          g.setAttribute('role', 'button');
          g.setAttribute('aria-label', `Input ${n.label} is ${bit(on)}. Click to switch.`);
          const flip = (): void => { values[n.label] = !values[n.label]; refresh(); };
          g.addEventListener('click', flip);
          g.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); flip(); } });
        }
      }
    }
    const inputsText = vars.map((v) => `${v} = ${bit(values[v])}`).join(', ');
    q<HTMLElement>('.ce-summary').textContent = `With ${inputsText} the output is ${bit(wires[circuit.output])}. The circuit uses ${circuit.gateCount} gate${circuit.gateCount === 1 ? '' : 's'} and signals pass through at most ${circuit.levels} level${circuit.levels === 1 ? '' : 's'}. Click an input (or its button) to flip it.`;
  }

  function drawSwitches(): void {
    switches.replaceChildren();
    for (const v of vars) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-secondary ce-switch';
      btn.setAttribute('aria-pressed', String(!!values[v]));
      btn.textContent = `${v} = ${bit(!!values[v])}`;
      btn.addEventListener('click', () => { values[v] = !values[v]; refresh(); });
      switches.appendChild(btn);
    }
  }

  function drawTable(): void {
    if (!ast) return;
    const rows = truthTable(ast, vars);
    const cur = currentIndex();
    const table = document.createElement('table');
    table.className = 'gs-table ce-table';
    const head = document.createElement('tr');
    for (const v of [...vars, 'Output']) { const th = document.createElement('th'); th.textContent = v; head.appendChild(th); }
    table.appendChild(head);
    for (const r of rows) {
      const tr = document.createElement('tr');
      if (r.index === cur) tr.className = 'ce-current';
      tr.tabIndex = 0;
      tr.title = 'Click to set the inputs to this row';
      for (const b of [...r.inputs, r.output]) { const td = document.createElement('td'); td.textContent = bit(b); tr.appendChild(td); }
      tr.lastElementChild?.classList.add(r.output ? 'ce-true' : 'ce-false');
      const pick = (): void => { vars.forEach((v, k) => { values[v] = r.inputs[k]; }); refresh(); };
      tr.addEventListener('click', pick);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      table.appendChild(tr);
    }
    q<HTMLElement>('.ce-table-wrap').replaceChildren(table);
    const mins = mintermsOf(rows);
    q<HTMLElement>('.ce-minterms').textContent = mins.length === 0
      ? 'The output is 0 in every row, so this expression is a contradiction (always false).'
      : mins.length === rows.length
        ? 'The output is 1 in every row, so this expression is a tautology (always true).'
        : `The output is 1 in rows ${mins.join(', ')} (${mins.length} of ${rows.length}). Writing one product term per such row gives the canonical sum of products with ${mins.length} term${mins.length === 1 ? '' : 's'}.`;
  }

  function drawKmap(): void {
    if (!ast) return;
    const rows = truthTable(ast, vars);
    const mins = mintermsOf(rows);
    const cover: Implicant[] = minimalCover(vars.length, mins);
    const simple = sopText(cover, vars);
    const original = toText(ast);
    const literals = cover.reduce((s, imp) => s + [...imp.bits].filter((c) => c !== '-').length, 0);
    q<HTMLElement>('.ce-sop').textContent = `Simplest sum of products: ${simple}${cover.length > 0 ? ` (${cover.length} term${cover.length === 1 ? '' : 's'}, ${literals} letter${literals === 1 ? '' : 's'})` : ''}`;
    const notes: string[] = [];
    if (simple === original) notes.push('The expression you typed is already in its simplest sum-of-products form.');
    else notes.push(`You typed ${original}; it has the same truth table as ${simple}.`);
    const wrap = q<HTMLElement>('.ce-kmap-wrap');
    const layout = kmapLayout(vars.length);
    if (!layout) {
      wrap.replaceChildren();
      notes.push(vars.length < 2 ? 'A Karnaugh map needs two to four letters.' : 'A Karnaugh map is drawn for up to four letters; with five, use the simplest form above.');
      q<HTMLElement>('.ce-kmap-notes').replaceChildren(...notes.map(li));
      return;
    }
    // Which group colours each minterm sits in; a cell inside several groups shows stripes of the first two.
    const groupsOf = (m: number): number[] => cover.map((imp, i) => (imp.covers.includes(m) ? i : -1)).filter((i) => i >= 0);
    const rowVars = vars.slice(0, layout.rowVars);
    const colVars = vars.slice(layout.rowVars);
    const table = document.createElement('table');
    table.className = 'gs-table ce-kmap';
    const head = document.createElement('tr');
    const corner = document.createElement('th');
    corner.textContent = `${rowVars.join('')} \\ ${colVars.join('')}`;
    head.appendChild(corner);
    for (const code of layout.colCodes) { const th = document.createElement('th'); th.textContent = code; head.appendChild(th); }
    table.appendChild(head);
    layout.cell.forEach((cells, r) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.textContent = layout.rowCodes[r];
      tr.appendChild(th);
      for (const m of cells) {
        const td = document.createElement('td');
        td.textContent = bit(rows[m].output);
        td.title = `Row ${m}`;
        const gs = groupsOf(m);
        if (gs.length === 1) td.style.background = GROUP_COLOURS[gs[0] % GROUP_COLOURS.length];
        else if (gs.length > 1) td.style.background = `linear-gradient(135deg, ${gs.slice(0, 3).map((g) => GROUP_COLOURS[g % GROUP_COLOURS.length]).join(', ')})`;
        if (m === currentIndex()) td.classList.add('ce-current-cell');
        if (rows[m].output) td.classList.add('ce-true');
        tr.appendChild(td);
      }
      table.appendChild(tr);
    });
    wrap.replaceChildren(table);
    cover.forEach((imp, i) => {
      const size = imp.bits.split('').filter((c) => c === '-').length;
      const cellsInGroup = 1 << size;
      notes.push(`Group ${i + 1} (${['blue', 'orange', 'green', 'pink', 'purple', 'yellow'][i % 6]}) covers ${cellsInGroup} cell${cellsInGroup === 1 ? '' : 's'}: ${implicantText(imp, vars)}. ${size === 0 ? 'Nothing can be dropped from it.' : `${size} letter${size === 1 ? ' has' : 's have'} dropped out because it takes both values inside the group.`}`);
    });
    notes.push('Neighbouring cells differ in exactly one letter, including across the left–right and top–bottom edges, which is why groups can wrap around.');
    q<HTMLElement>('.ce-kmap-notes').replaceChildren(...notes.map(li));
  }

  function refresh(): void {
    drawSwitches();
    drawCircuit();
    drawTable();
    drawKmap();
  }

  function update(): void {
    const parsed = parseExpression(exprIn.value);
    if (!parsed.ok) {
      errorEl.hidden = false;
      errorEl.textContent = parsed.error;
      container.classList.add('ce-invalid');
      return;
    }
    errorEl.hidden = true;
    container.classList.remove('ce-invalid');
    ast = parsed.ast;
    vars = parsed.vars;
    circuit = buildCircuit(ast, vars);
    const next: Record<string, boolean> = {};
    for (const v of vars) next[v] = values[v] ?? false;
    values = next;
    refresh();
  }

  exprIn.value = config.expr ?? CIRCUIT_PRESETS[0][0];
  exprIn.addEventListener('input', () => { presetSel.value = ''; update(); });
  presetSel.addEventListener('change', () => {
    if (presetSel.value === '') return;
    exprIn.value = CIRCUIT_PRESETS[Number(presetSel.value)][0];
    update();
  });
  update();
}
