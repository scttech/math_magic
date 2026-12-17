// Logic behind the Boolean circuit explorer: parsing expressions, truth tables, the circuit built from an
// expression, and minimal sum-of-products forms by Quine–McCluskey.
export type BinOp = 'and' | 'or' | 'xor' | 'nand' | 'nor' | 'imp';
export type Ast =
  | { t: 'var'; name: string }
  | { t: 'const'; v: boolean }
  | { t: 'not'; a: Ast }
  | { t: 'bin'; op: BinOp; a: Ast; b: Ast };

export type ParseResult = { ok: true; ast: Ast; vars: string[] } | { ok: false; error: string };

export const MAX_VARS = 5;

type Token = { k: 'var' | 'const' | 'not' | 'and' | 'or' | 'xor' | 'nand' | 'nor' | 'imp' | 'lp' | 'rp' | 'post'; v?: string };

const WORDS: Record<string, Token['k']> = { and: 'and', or: 'or', not: 'not', xor: 'xor', nand: 'nand', nor: 'nor' };

function tokenize(src: string): Token[] | string {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '(') { out.push({ k: 'lp' }); i++; continue; }
    if (c === ')') { out.push({ k: 'rp' }); i++; continue; }
    if (c === '¬' || c === '!' || c === '~') { out.push({ k: 'not' }); i++; continue; }
    if (c === "'" || c === '’') { out.push({ k: 'post' }); i++; continue; }
    if (c === '∧' || c === '·' || c === '&' || c === '*' || c === '.') { out.push({ k: 'and' }); i++; continue; }
    if (c === '∨' || c === '+' || c === '|') { out.push({ k: 'or' }); i++; continue; }
    if (c === '⊕' || c === '^') { out.push({ k: 'xor' }); i++; continue; }
    if (c === '↑') { out.push({ k: 'nand' }); i++; continue; }
    if (c === '↓') { out.push({ k: 'nor' }); i++; continue; }
    if (c === '→') { out.push({ k: 'imp' }); i++; continue; }
    if (c === '-' && src[i + 1] === '>') { out.push({ k: 'imp' }); i += 2; continue; }
    if (c === '0' || c === '1') { out.push({ k: 'const', v: c }); i++; continue; }
    if (/[A-Za-z]/.test(c)) {
      let j = i;
      while (j < src.length && /[A-Za-z]/.test(src[j])) j++;
      const word = src.slice(i, j);
      const kw = WORDS[word.toLowerCase()];
      if (kw) out.push({ k: kw });
      else for (const ch of word) out.push({ k: 'var', v: ch }); // "AB" means A·B
      i = j;
      continue;
    }
    return `I do not understand “${c}”.`;
  }
  return out;
}

/**
 * Grammar, loosest to tightest: → (right), + / ∨ / OR / NOR, ⊕ / XOR, · / ∧ / AND / NAND (or just writing terms side by side),
 * then ¬ / NOT in front or ' behind.
 */
export function parseExpression(src: string): ParseResult {
  const lexed = tokenize(src);
  if (typeof lexed === 'string') return { ok: false, error: lexed };
  const toks: Token[] = lexed;
  if (toks.length === 0) return { ok: false, error: 'Type an expression, for example A·B + ¬C.' };
  let pos = 0;
  const peek = (): Token | undefined => toks[pos];
  const fail = (m: string): never => { throw new Error(m); };

  function parseImp(): Ast {
    const left = parseOr();
    if (peek()?.k === 'imp') { pos++; return { t: 'bin', op: 'imp', a: left, b: parseImp() }; }
    return left;
  }
  function parseOr(): Ast {
    let left = parseXor();
    while (peek()?.k === 'or' || peek()?.k === 'nor') {
      const op = toks[pos++].k as 'or' | 'nor';
      left = { t: 'bin', op, a: left, b: parseXor() };
    }
    return left;
  }
  function parseXor(): Ast {
    let left = parseAnd();
    while (peek()?.k === 'xor') { pos++; left = { t: 'bin', op: 'xor', a: left, b: parseAnd() }; }
    return left;
  }
  function startsOperand(t: Token | undefined): boolean {
    return !!t && (t.k === 'var' || t.k === 'const' || t.k === 'lp' || t.k === 'not');
  }
  function parseAnd(): Ast {
    let left = parseUnary();
    for (;;) {
      const t = peek();
      if (t?.k === 'and' || t?.k === 'nand') { pos++; left = { t: 'bin', op: t.k, a: left, b: parseUnary() }; }
      else if (startsOperand(t)) left = { t: 'bin', op: 'and', a: left, b: parseUnary() };
      else return left;
    }
  }
  function parseUnary(): Ast {
    if (peek()?.k === 'not') { pos++; return { t: 'not', a: parseUnary() }; }
    let a = parseAtom();
    while (peek()?.k === 'post') { pos++; a = { t: 'not', a }; }
    return a;
  }
  function parseAtom(): Ast {
    const t = toks[pos++];
    if (!t) return fail('The expression ends too soon: an operand is missing.');
    if (t.k === 'var') return { t: 'var', name: t.v as string };
    if (t.k === 'const') return { t: 'const', v: t.v === '1' };
    if (t.k === 'lp') {
      const inner = parseImp();
      if (toks[pos++]?.k !== 'rp') return fail('A closing parenthesis is missing.');
      return inner;
    }
    return fail('An operand (a letter, 0, 1 or a bracketed part) was expected here.');
  }
  try {
    const ast = parseImp();
    if (pos < toks.length) return { ok: false, error: 'Something is left over after the expression; check the brackets and operators.' };
    const vars = collectVars(ast);
    if (vars.length > MAX_VARS) return { ok: false, error: `Use at most ${MAX_VARS} different letters (this has ${vars.length}).` };
    return { ok: true, ast, vars };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export function collectVars(ast: Ast): string[] {
  const seen = new Set<string>();
  const walk = (n: Ast): void => {
    if (n.t === 'var') seen.add(n.name);
    else if (n.t === 'not') walk(n.a);
    else if (n.t === 'bin') { walk(n.a); walk(n.b); }
  };
  walk(ast);
  return [...seen].sort((x, y) => (x.toLowerCase() === y.toLowerCase() ? (x < y ? -1 : 1) : x.toLowerCase() < y.toLowerCase() ? -1 : 1));
}

export function applyOp(op: BinOp, a: boolean, b: boolean): boolean {
  switch (op) {
    case 'and': return a && b;
    case 'or': return a || b;
    case 'xor': return a !== b;
    case 'nand': return !(a && b);
    case 'nor': return !(a || b);
    case 'imp': return !a || b;
  }
}

export function evaluate(ast: Ast, env: Record<string, boolean>): boolean {
  switch (ast.t) {
    case 'var': return !!env[ast.name];
    case 'const': return ast.v;
    case 'not': return !evaluate(ast.a, env);
    case 'bin': return applyOp(ast.op, evaluate(ast.a, env), evaluate(ast.b, env));
  }
}

const OP_SYMBOL: Record<BinOp, string> = { and: '∧', or: '∨', xor: '⊕', nand: '↑', nor: '↓', imp: '→' };
const PRECEDENCE: Record<BinOp, number> = { imp: 1, or: 2, nor: 2, xor: 3, and: 4, nand: 4 };

/** The expression written with the standard symbols and the fewest brackets that keep its meaning. */
export function toText(ast: Ast, parentPrec = 0): string {
  switch (ast.t) {
    case 'var': return ast.name;
    case 'const': return ast.v ? '1' : '0';
    case 'not': return `¬${ast.a.t === 'bin' ? `(${toText(ast.a)})` : toText(ast.a, 5)}`;
    case 'bin': {
      const p = PRECEDENCE[ast.op];
      // Left-associative operators bracket an equal-precedence right operand; → is right-associative.
      const left = toText(ast.a, ast.op === 'imp' ? p + 1 : p);
      const right = toText(ast.b, ast.op === 'imp' ? p : p + 1);
      const s = `${left} ${OP_SYMBOL[ast.op]} ${right}`;
      return p < parentPrec ? `(${s})` : s;
    }
  }
}

export interface TableRow { inputs: boolean[]; output: boolean; index: number }

/** All rows of the truth table, the first variable being the most significant bit (row 0 is all false). */
export function truthTable(ast: Ast, vars: string[]): TableRow[] {
  const n = vars.length;
  const rows: TableRow[] = [];
  for (let index = 0; index < 1 << n; index++) {
    const inputs = vars.map((_, k) => ((index >> (n - 1 - k)) & 1) === 1);
    const env: Record<string, boolean> = {};
    vars.forEach((v, k) => { env[v] = inputs[k]; });
    rows.push({ inputs, output: evaluate(ast, env), index });
  }
  return rows;
}

export function mintermsOf(rows: TableRow[]): number[] {
  return rows.filter((r) => r.output).map((r) => r.index);
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Quine–McCluskey
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** A product term over n variables: bits[k] is '1' (variable), '0' (complemented variable) or '-' (not used). */
export interface Implicant { bits: string; covers: number[] }

function coversOf(bits: string): number[] {
  const out: number[] = [];
  const n = bits.length;
  for (let m = 0; m < 1 << n; m++) {
    let ok = true;
    for (let k = 0; k < n && ok; k++) {
      const bit = (m >> (n - 1 - k)) & 1;
      if (bits[k] !== '-' && Number(bits[k]) !== bit) ok = false;
    }
    if (ok) out.push(m);
  }
  return out;
}

export function primeImplicants(n: number, minterms: number[]): Implicant[] {
  if (minterms.length === 0) return [];
  let level = new Set(minterms.map((m) => m.toString(2).padStart(n, '0')));
  const primes: string[] = [];
  while (level.size > 0) {
    const next = new Set<string>();
    const used = new Set<string>();
    const arr = [...level];
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        let diff = -1;
        let ok = true;
        for (let k = 0; k < n; k++) {
          if (arr[i][k] !== arr[j][k]) {
            if (arr[i][k] === '-' || arr[j][k] === '-' || diff !== -1) { ok = false; break; }
            diff = k;
          }
        }
        if (ok && diff !== -1) {
          next.add(arr[i].slice(0, diff) + '-' + arr[i].slice(diff + 1));
          used.add(arr[i]);
          used.add(arr[j]);
        }
      }
    }
    for (const a of arr) if (!used.has(a)) primes.push(a);
    level = next;
  }
  return primes.map((bits) => ({ bits, covers: coversOf(bits).filter((m) => minterms.includes(m)) }));
}

const literalCount = (imp: Implicant): number => [...imp.bits].filter((c) => c !== '-').length;

/** A smallest set of prime implicants covering every minterm: fewest terms first, then fewest literals. */
export function minimalCover(n: number, minterms: number[]): Implicant[] {
  const primes = primeImplicants(n, minterms);
  if (primes.length === 0) return [];
  const targets = new Set(minterms);
  // Essential primes are forced; the rest are searched exhaustively (there are few).
  const chosen: Implicant[] = [];
  const covered = new Set<number>();
  for (const m of minterms) {
    const owners = primes.filter((p) => p.covers.includes(m));
    if (owners.length === 1 && !chosen.includes(owners[0])) {
      chosen.push(owners[0]);
      owners[0].covers.forEach((c) => covered.add(c));
    }
  }
  const remaining = [...targets].filter((m) => !covered.has(m));
  if (remaining.length === 0) return sortImplicants(chosen);
  const pool = primes.filter((p) => !chosen.includes(p) && p.covers.some((c) => remaining.includes(c)));
  let best: Implicant[] | null = null;
  const search = (idx: number, picked: Implicant[], still: number[]): void => {
    if (still.length === 0) {
      if (!best || picked.length < best.length || (picked.length === best.length && picked.reduce((s, p) => s + literalCount(p), 0) < best.reduce((s, p) => s + literalCount(p), 0))) best = [...picked];
      return;
    }
    if (best && picked.length >= best.length) return;
    if (idx >= pool.length) return;
    const p = pool[idx];
    search(idx + 1, [...picked, p], still.filter((m) => !p.covers.includes(m)));
    search(idx + 1, picked, still);
  };
  search(0, [], remaining);
  return sortImplicants([...chosen, ...(best ?? [])]);
}

function sortImplicants(list: Implicant[]): Implicant[] {
  return [...list].sort((a, b) => (a.covers[0] - b.covers[0]) || (a.bits < b.bits ? -1 : 1));
}

export function implicantText(imp: Implicant, vars: string[]): string {
  const lits: string[] = [];
  for (let k = 0; k < imp.bits.length; k++) {
    if (imp.bits[k] === '1') lits.push(vars[k]);
    else if (imp.bits[k] === '0') lits.push(`¬${vars[k]}`);
  }
  return lits.length === 0 ? '1' : lits.join(' ∧ ');
}

export function sopText(cover: Implicant[], vars: string[]): string {
  if (cover.length === 0) return '0';
  return cover.map((imp) => implicantText(imp, vars)).join(' ∨ ');
}

/** True when the sum of these terms is true exactly on the given minterms. */
export function coverMatches(cover: Implicant[], n: number, minterms: number[]): boolean {
  const covered = new Set<number>();
  for (const imp of cover) for (const m of coversOf(imp.bits)) covered.add(m);
  if (covered.size !== minterms.length) return false;
  return minterms.every((m) => covered.has(m));
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Karnaugh map layout
// ---------------------------------------------------------------------------------------------------------------------------------------------

export interface KmapLayout { rowVars: number; colVars: number; rowCodes: string[]; colCodes: string[]; cell: number[][] }

const GRAY: Record<number, string[]> = { 0: [''], 1: ['0', '1'], 2: ['00', '01', '11', '10'] };

/** Grid of minterm numbers for 2–4 variables, Gray-code ordered so neighbouring cells differ in one variable. */
export function kmapLayout(n: number): KmapLayout | null {
  if (n < 2 || n > 4) return null;
  const rowVars = Math.floor(n / 2);
  const colVars = n - rowVars;
  const rowCodes = GRAY[rowVars];
  const colCodes = GRAY[colVars];
  const cell = rowCodes.map((r) => colCodes.map((c) => parseInt(r + c, 2)));
  return { rowVars, colVars, rowCodes, colCodes, cell };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The circuit
// ---------------------------------------------------------------------------------------------------------------------------------------------

export type GateKind = BinOp | 'not';
export interface CircuitNode {
  id: number;
  kind: 'input' | 'const' | 'gate';
  label: string;
  gate?: GateKind;
  inputs: number[];
  level: number;
  row: number;
}
export interface Circuit { nodes: CircuitNode[]; output: number; levels: number; gateCount: number }

/** Builds the circuit of an expression; identical subexpressions are drawn once and their output is fanned out. */
export function buildCircuit(ast: Ast, vars: string[]): Circuit {
  const nodes: CircuitNode[] = [];
  const byKey = new Map<string, number>();
  const add = (key: string, make: () => Omit<CircuitNode, 'id' | 'row'>): number => {
    const found = byKey.get(key);
    if (found !== undefined) return found;
    const id = nodes.length;
    nodes.push({ ...make(), id, row: 0 });
    byKey.set(key, id);
    return id;
  };
  for (const v of vars) add(`in:${v}`, () => ({ kind: 'input', label: v, inputs: [], level: 0 }));
  const build = (n: Ast): number => {
    switch (n.t) {
      case 'var': return byKey.get(`in:${n.name}`) as number;
      case 'const': return add(`const:${n.v}`, () => ({ kind: 'const', label: n.v ? '1' : '0', inputs: [], level: 0 }));
      case 'not': {
        const a = build(n.a);
        return add(`not:${a}`, () => ({ kind: 'gate', gate: 'not', label: 'NOT', inputs: [a], level: nodes[a].level + 1 }));
      }
      case 'bin': {
        const a = build(n.a);
        const b = build(n.b);
        const commutative = n.op !== 'imp';
        const [x, y] = commutative && a > b ? [b, a] : [a, b];
        return add(`${n.op}:${x},${y}`, () => ({ kind: 'gate', gate: n.op, label: n.op.toUpperCase(), inputs: [a, b], level: Math.max(nodes[a].level, nodes[b].level) + 1 }));
      }
    }
  };
  const output = build(ast);
  // Keep only what the output uses (an unused input letter cannot occur, but the output may be just a variable).
  const maxLevel = nodes.reduce((m, n) => Math.max(m, n.level), 0);
  const perLevel = new Map<number, number>();
  for (const n of nodes) {
    n.row = perLevel.get(n.level) ?? 0;
    perLevel.set(n.level, n.row + 1);
  }
  return { nodes, output, levels: maxLevel, gateCount: nodes.filter((n) => n.kind === 'gate').length };
}

/** The value on every wire (indexed by node id) for the given input values. */
export function evalCircuit(circuit: Circuit, env: Record<string, boolean>): boolean[] {
  const vals: boolean[] = [];
  for (const n of circuit.nodes) {
    if (n.kind === 'input') vals[n.id] = !!env[n.label];
    else if (n.kind === 'const') vals[n.id] = n.label === '1';
    else if (n.gate === 'not') vals[n.id] = !vals[n.inputs[0]];
    else vals[n.id] = applyOp(n.gate as BinOp, vals[n.inputs[0]], vals[n.inputs[1]]);
  }
  return vals;
}

export const CIRCUIT_PRESETS: Array<[string, string]> = [
  ['A·B + ¬C', 'AND-OR with an inverter'],
  ['A ⊕ B', 'Exclusive or'],
  ['(A ⊕ B) ⊕ C', 'Sum bit of a full adder'],
  ['A·B + C·(A ⊕ B)', 'Carry bit of a full adder'],
  ['¬(A·B)', 'NAND'],
  ['A·B + A·¬B', 'Simplifies to A'],
  ['A·B·C + A·B·¬C + A·¬B·C + ¬A·B·C', 'Majority-style: simplifies a lot'],
  ['¬A·¬B·¬C·D + ¬A·B·¬C·D + A·¬B·¬C·D + A·B·¬C·D + A·B·C·D', 'Four variables: try the Karnaugh map'],
  ['A → B', 'Implication'],
];
