// The modular-arithmetic explorer: a clock for arithmetic mod m, Euclid's algorithm (steps, extended form and a tiling
// of squares), and powers and orders drawn on the clock. It is mounted into a lesson by lessonView.ts.
import { classMembers, clockResult, euclidSteps, extendedEuclid, gcd, inverseMod, isPrimitiveRoot, mod, multiplicationMap, orderOf, phi, powerSequence, squareTiling } from './modularLogic.ts';
import type { ClockOp } from './modularLogic.ts';

export type ModularPanel = 'clock' | 'euclid' | 'powers';
export interface ModularConfig {
  panels?: ModularPanel[];
  m?: number;
  a?: number;
  b?: number;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag: string, attrs: Record<string, string | number> = {}, parent?: Element): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (parent) parent.appendChild(el);
  return el;
}
const li = (text: string): HTMLLIElement => { const el = document.createElement('li'); el.textContent = text; return el; };
const minus = (n: number): string => (n < 0 ? `−${-n}` : String(n));

function readInt(input: HTMLInputElement, lo: number, hi: number, fallback: number): number {
  const v = Number(input.value.replace('−', '-'));
  if (!Number.isInteger(v)) return fallback;
  return Math.max(lo, Math.min(hi, v));
}

/** Position of the number k on a clock with m places (0 at the top, going clockwise). */
const CLOCK = { size: 300, cx: 150, cy: 150, r: 112 };
function place(k: number, m: number, radius = CLOCK.r): { x: number; y: number } {
  const angle = -Math.PI / 2 + (2 * Math.PI * k) / m;
  return { x: CLOCK.cx + radius * Math.cos(angle), y: CLOCK.cy + radius * Math.sin(angle) };
}
function drawFace(svg: SVGSVGElement, m: number): void {
  svg.replaceChildren();
  const defs = svgEl('defs', {}, svg);
  const marker = svgEl('marker', { id: 'me-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 11, markerHeight: 11, orient: 'auto' }, defs);
  svgEl('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'gs-arrow-head' }, marker);
  svgEl('circle', { cx: CLOCK.cx, cy: CLOCK.cy, r: CLOCK.r + 22, class: 'me-face' }, svg);
}
function drawNumbers(svg: SVGSVGElement, m: number, marked: Map<number, string>): void {
  for (let k = 0; k < m; k++) {
    const p = place(k, m);
    const cls = marked.get(k);
    svgEl('circle', { cx: p.x, cy: p.y, r: 14, class: `me-dot${cls ? ` ${cls}` : ''}` }, svg);
    const t = svgEl('text', { x: p.x, y: p.y + 4.5, 'text-anchor': 'middle', class: 'me-num' }, svg);
    t.textContent = String(k);
  }
}
function arrow(svg: SVGSVGElement, from: number, to: number, m: number, cls: string): void {
  if (from === to) {
    const p = place(from, m, CLOCK.r + 22);
    const q = place(from, m, CLOCK.r + 36);
    svgEl('circle', { cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2, r: 9, class: `me-loop ${cls}`, fill: 'none' }, svg);
    return;
  }
  const a = place(from, m);
  const b = place(to, m);
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  svgEl('line', { x1: a.x + ux * 15, y1: a.y + uy * 15, x2: b.x - ux * 17, y2: b.y - uy * 17, class: `me-arrow ${cls}`, 'marker-end': 'url(#me-arrow)' }, svg);
}

export function mountModularExplorer(container: HTMLElement, config: ModularConfig = {}): void {
  const panels = config.panels && config.panels.length ? config.panels : (['clock', 'euclid', 'powers'] as ModularPanel[]);
  container.classList.add('gs', 'me');
  container.innerHTML = `
    <section class="me-panel" data-panel="clock" hidden>
      <h3>Clock arithmetic</h3>
      <div class="gs-toolbar">
        <label>Clock size m <input type="number" class="me-m" min="2" max="24" value="${config.m ?? 12}" /></label>
        <label><input type="number" class="me-x" value="9" /></label>
        <select class="me-op" aria-label="Operation"><option>+</option><option>−</option><option>×</option></select>
        <label><input type="number" class="me-y" value="7" /></label>
      </div>
      <svg class="me-svg me-clock-svg" viewBox="0 0 ${CLOCK.size} ${CLOCK.size}" role="img" aria-label="Clock face"></svg>
      <p class="gs-step-text me-clock-text" aria-live="polite"></p>
      <ul class="gs-props me-clock-notes"></ul>
    </section>
    <section class="me-panel" data-panel="euclid" hidden>
      <h3>Euclid’s algorithm</h3>
      <div class="gs-toolbar">
        <label>a <input type="number" class="me-ea" min="1" max="500" value="${config.a ?? 48}" /></label>
        <label>b <input type="number" class="me-eb" min="1" max="500" value="${config.b ?? 18}" /></label>
      </div>
      <div class="me-euclid-body"></div>
    </section>
    <section class="me-panel" data-panel="powers" hidden>
      <h3>Powers and orders</h3>
      <div class="gs-toolbar">
        <label>a <input type="number" class="me-pa" min="1" max="200" value="${config.a ?? 3}" /></label>
        <label>modulo m <input type="number" class="me-pm" min="2" max="24" value="${config.m ?? 7}" /></label>
        <label>Draw <select class="me-pmode"><option value="powers">Powers a, a², a³, …</option><option value="times">The map i → a·i</option></select></label>
      </div>
      <svg class="me-svg me-powers-svg" viewBox="0 0 ${CLOCK.size} ${CLOCK.size}" role="img" aria-label="Clock face showing powers"></svg>
      <ul class="gs-props me-powers-notes"></ul>
    </section>`;
  const q = <T extends Element>(sel: string): T => container.querySelector(sel) as T;
  for (const p of panels) q<HTMLElement>(`[data-panel="${p}"]`).hidden = false;

  // --- Clock -----------------------------------------------------------------------------------------------------------------------------
  const clockSvg = q<SVGSVGElement>('.me-clock-svg');
  const mIn = q<HTMLInputElement>('.me-m');
  const xIn = q<HTMLInputElement>('.me-x');
  const yIn = q<HTMLInputElement>('.me-y');
  const opSel = q<HTMLSelectElement>('.me-op');
  function renderClock(): void {
    const m = readInt(mIn, 2, 24, 12);
    const x = readInt(xIn, -999, 999, 0);
    const y = readInt(yIn, -999, 999, 0);
    const op = opSel.value as ClockOp;
    const rx = mod(x, m);
    const ry = mod(y, m);
    const result = clockResult(x, y, op, m);
    drawFace(clockSvg, m);
    arrow(clockSvg, rx, result, m, 'me-first');
    if (ry !== rx) arrow(clockSvg, ry, result, m, 'me-second');
    drawNumbers(clockSvg, m, new Map([[ry, 'me-second-dot'], [rx, 'me-first-dot'], [result, 'me-result-dot']]));
    const center = svgEl('text', { x: CLOCK.cx, y: CLOCK.cy + 6, 'text-anchor': 'middle', class: 'me-center' }, clockSvg);
    center.textContent = `mod ${m}`;
    q<HTMLElement>('.me-clock-text').textContent = `${minus(x)} ${op} ${minus(y)} ≡ ${result} (mod ${m}).`;
    const notes = [
      `On a clock with ${m} places, ${minus(x)} lands on ${rx}: ${minus(x)} = ${Math.floor(x / m)}·${m} ${rx >= 0 ? '+' : '−'} ${rx}, so ${minus(x)} ≡ ${rx}. Likewise ${minus(y)} lands on ${ry}.`,
      `Do the operation, then wrap around: ${rx} ${op} ${ry} = ${op === '+' ? rx + ry : op === '−' ? rx - ry : rx * ry}, which lands on ${result}. You get the same place whether you reduce before or after, which is why congruence respects +, − and ×.`,
      `The numbers that land on ${result} form one congruence class: …, ${classMembers(result, m).map(minus).join(', ')}, …`,
    ];
    q<HTMLElement>('.me-clock-notes').replaceChildren(...notes.map(li));
  }
  for (const el of [mIn, xIn, yIn, opSel]) el.addEventListener('input', renderClock);

  // --- Euclid ----------------------------------------------------------------------------------------------------------------------------
  const eaIn = q<HTMLInputElement>('.me-ea');
  const ebIn = q<HTMLInputElement>('.me-eb');
  const euclidBody = q<HTMLElement>('.me-euclid-body');
  function renderEuclid(): void {
    const a = readInt(eaIn, 1, 500, 48);
    const b = readInt(ebIn, 1, 500, 18);
    const steps = euclidSteps(a, b);
    const g = gcd(a, b);
    const e = extendedEuclid(a, b);
    const body: Node[] = [];
    const list = document.createElement('ol');
    for (const s of steps) list.appendChild(li(`${s.a} = ${s.q} × ${s.b} + ${s.r}`));
    const h1 = document.createElement('p');
    h1.innerHTML = '<strong>Division steps</strong> (the last nonzero remainder is the gcd):';
    body.push(h1, list);
    const result = document.createElement('p');
    result.textContent = `gcd(${a}, ${b}) = ${g}. Working back through the steps (the extended algorithm): ${g} = ${a} × ${minus(e.x)} + ${b} × ${minus(e.y)}.`;
    body.push(result);
    const inv = document.createElement('ul');
    inv.className = 'gs-props';
    if (g === 1) {
      const ia = b > 1 ? inverseMod(a, b) : null;
      const ib = a > 1 ? inverseMod(b, a) : null;
      if (ia !== null) inv.appendChild(li(`gcd = 1, so ${a} has an inverse modulo ${b}: ${a} × ${ia} = ${a * ia} = ${Math.floor((a * ia) / b)}·${b} + ${mod(a * ia, b)}, so ${a}⁻¹ ≡ ${ia} (mod ${b}).`));
      if (ib !== null) inv.appendChild(li(`Also ${b}⁻¹ ≡ ${ib} (mod ${a}).`));
      if (ia === null && ib === null) inv.appendChild(li('One of the numbers is 1, so the inverse question is trivial.'));
    } else {
      inv.appendChild(li(`gcd = ${g} ≠ 1, so ${a} has no inverse modulo ${b}, and ${b} has none modulo ${a}.`));
    }
    body.push(inv);
    // The tiling picture.
    const tiles = squareTiling(a, b);
    const scale = Math.min(520 / a, 300 / b);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${a * scale + 2} ${b * scale + 2}`);
    svg.setAttribute('class', 'me-svg me-tiling');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `A ${a} by ${b} rectangle cut into squares`);
    const colours = ['#cfe0ff', '#cfe8d8', '#ffe9a8', '#f6cfe6', '#d9d2f5'];
    const distinct = [...new Set(tiles.map((t) => t.size))];
    for (const t of tiles) {
      svgEl('rect', { x: t.x * scale + 1, y: t.y * scale + 1, width: t.size * scale, height: t.size * scale, fill: colours[distinct.indexOf(t.size) % colours.length], class: 'me-tile' }, svg);
      if (t.size * scale > 22) {
        const tx = svgEl('text', { x: (t.x + t.size / 2) * scale + 1, y: (t.y + t.size / 2) * scale + 5, 'text-anchor': 'middle', class: 'me-num' }, svg);
        tx.textContent = String(t.size);
      }
    }
    const cap = document.createElement('p');
    cap.className = 'progress-text';
    cap.textContent = `The same algorithm as geometry: cut the biggest squares possible off the ${a} × ${b} rectangle, then off what is left, and so on. The last (smallest) squares have side ${g}, the gcd, and they tile the whole rectangle.`;
    body.push(svg as unknown as Node, cap);
    euclidBody.replaceChildren(...body);
  }
  for (const el of [eaIn, ebIn]) el.addEventListener('input', renderEuclid);

  // --- Powers ----------------------------------------------------------------------------------------------------------------------------
  const paIn = q<HTMLInputElement>('.me-pa');
  const pmIn = q<HTMLInputElement>('.me-pm');
  const pmode = q<HTMLSelectElement>('.me-pmode');
  const powersSvg = q<SVGSVGElement>('.me-powers-svg');
  function renderPowers(): void {
    const m = readInt(pmIn, 2, 24, 7);
    const a = readInt(paIn, 1, 200, 3);
    const ra = mod(a, m);
    drawFace(powersSvg, m);
    const order = orderOf(a, m);
    const notes: string[] = [];
    if (pmode.value === 'powers') {
      const seq = powerSequence(a, m, m + 1);
      let prev = 1 % m;
      const shown = new Set<number>();
      const drawn = new Set<string>();
      for (let k = 0; k < Math.min(m + 1, order ?? m + 1); k++) {
        const key = `${prev}>${seq[k]}`;
        if (!drawn.has(key)) { drawn.add(key); arrow(powersSvg, prev, seq[k], m, 'me-first'); }
        shown.add(seq[k]);
        prev = seq[k];
      }
      drawNumbers(powersSvg, m, new Map([...shown].map((v) => [v, 'me-first-dot'] as [number, string]).concat([[1 % m, 'me-result-dot']])));
      notes.push(`Powers of ${a} mod ${m}: ${seq.slice(0, order ?? m).join(', ')}${order === null ? ', …' : ''}.`);
    } else {
      const map = multiplicationMap(a, m);
      for (const [i, j] of map) if (i !== j) arrow(powersSvg, i, j, m, 'me-first');
      drawNumbers(powersSvg, m, new Map(map.filter(([i, j]) => i === j).map(([i]) => [i, 'me-result-dot'] as [number, string])));
      const hits = new Set(map.map((p) => p[1])).size;
      notes.push(gcd(ra, m) === 1 ? `Multiplying by ${a} sends the ${m} places to ${hits} different places: every place is hit exactly once, because gcd(${a}, ${m}) = 1. The arrows form a permutation.` : `Multiplying by ${a} sends the ${m} places to only ${hits} different places, since gcd(${a}, ${m}) = ${gcd(ra, m)} ≠ 1. Several places collide and some are never reached, so there is no inverse.`);
    }
    if (order === null) notes.push(`gcd(${a}, ${m}) = ${gcd(ra, m)} ≠ 1, so the powers of ${a} never return to 1 and ${a} has no order.`);
    else {
      notes.push(`The order of ${a} mod ${m} is ${order}: ${a}^${order} ≡ 1 (mod ${m}), and no smaller positive power is.`);
      notes.push(`φ(${m}) = ${phi(m)}; the order always divides it (${phi(m)} = ${phi(m) / order} × ${order}).`);
      notes.push(isPrimitiveRoot(a, m) ? `${a} is a primitive root mod ${m}: its powers visit every unit.` : `${a} is not a primitive root mod ${m}: its order ${order} is less than φ(${m}) = ${phi(m)}.`);
    }
    q<HTMLElement>('.me-powers-notes').replaceChildren(...notes.map(li));
  }
  for (const el of [paIn, pmIn, pmode]) el.addEventListener('input', renderPowers);

  if (panels.includes('clock')) renderClock();
  if (panels.includes('euclid')) renderEuclid();
  if (panels.includes('powers')) renderPowers();
}
