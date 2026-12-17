// Pure logic for the modular-arithmetic explorer: clock arithmetic, Euclid's algorithm (plain, extended and as a
// tiling of squares), modular inverses, and powers and orders. No DOM here, so it is easy to test.

export const mod = (a: number, m: number): number => ((a % m) + m) % m;
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const phi = (n: number): number => Array.from({ length: n }, (_, i) => i + 1).filter((k) => gcd(k, n) === 1).length;

export interface EuclidStep {
  a: number;
  b: number;
  q: number;
  r: number;
}
/** The division steps a = q·b + r of Euclid's algorithm, ending when the remainder is 0. */
export function euclidSteps(a: number, b: number): EuclidStep[] {
  const steps: EuclidStep[] = [];
  let x = a;
  let y = b;
  while (y !== 0) {
    steps.push({ a: x, b: y, q: Math.floor(x / y), r: x % y });
    [x, y] = [y, x % y];
  }
  return steps;
}

export interface ExtendedResult {
  gcd: number;
  x: number;
  y: number;
}
/** gcd(a, b) = a·x + b·y, by the extended Euclidean algorithm. */
export function extendedEuclid(a: number, b: number): ExtendedResult {
  let [r0, r1] = [a, b];
  let [s0, s1] = [1, 0];
  let [t0, t1] = [0, 1];
  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
    [t0, t1] = [t1, t0 - q * t1];
  }
  return { gcd: r0, x: s0, y: t0 };
}

/** The inverse of a modulo m in 1..m−1 (0 when m = 1), or null if gcd(a, m) ≠ 1. */
export function inverseMod(a: number, m: number): number | null {
  if (m < 1) return null;
  const e = extendedEuclid(mod(a, m), m);
  if (e.gcd !== 1) return m === 1 ? 0 : null;
  return mod(e.x, m);
}

export interface Square {
  x: number;
  y: number;
  size: number;
}
/** Euclid's algorithm as geometry: cut the biggest possible squares off an a × b rectangle until nothing is left. */
export function squareTiling(a: number, b: number): Square[] {
  const squares: Square[] = [];
  let x = 0;
  let y = 0;
  let w = a;
  let h = b;
  while (w > 0 && h > 0) {
    if (w >= h) {
      const count = Math.floor(w / h);
      for (let i = 0; i < count; i++) squares.push({ x: x + i * h, y, size: h });
      x += count * h;
      w -= count * h;
    } else {
      const count = Math.floor(h / w);
      for (let i = 0; i < count; i++) squares.push({ x, y: y + i * w, size: w });
      y += count * w;
      h -= count * w;
    }
  }
  return squares;
}

/** a^1, a^2, …, a^count mod m. */
export function powerSequence(a: number, m: number, count: number): number[] {
  const out: number[] = [];
  let value = 1 % m;
  for (let k = 1; k <= count; k++) {
    value = (value * mod(a, m)) % m;
    out.push(value);
  }
  return out;
}
/** The smallest k ≥ 1 with a^k ≡ 1 (mod m), or null when a is not a unit mod m. */
export function orderOf(a: number, m: number): number | null {
  if (m < 2 || gcd(mod(a, m), m) !== 1) return null;
  const seq = powerSequence(a, m, m);
  return seq.indexOf(1) + 1;
}
export const isPrimitiveRoot = (a: number, m: number): boolean => orderOf(a, m) === phi(m);

/** The map i → a·i (mod m) as pairs. */
export function multiplicationMap(a: number, m: number): Array<[number, number]> {
  return Array.from({ length: m }, (_, i): [number, number] => [i, (mod(a, m) * i) % m]);
}

/** The first few members of the congruence class r mod m, from just below zero upward. */
export function classMembers(r: number, m: number, before = 2, after = 3): number[] {
  const base = mod(r, m);
  return Array.from({ length: before + after + 1 }, (_, i) => base + (i - before) * m);
}

export type ClockOp = '+' | '−' | '×';
export function clockResult(x: number, y: number, op: ClockOp, m: number): number {
  return mod(op === '+' ? x + y : op === '−' ? x - y : x * y, m);
}
