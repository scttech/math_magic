// The Boolean circuit explorer's logic, checked against brute force.
import { buildCircuit, collectVars, coverMatches, evalCircuit, evaluate, kmapLayout, mintermsOf, minimalCover, parseExpression, primeImplicants, sopText, toText, truthTable } from '../../js/simulations/circuitLogic.ts';
import { createRng, randomInt } from '../../js/core/rng.ts';

const OPS = ['and', 'or', 'xor', 'nand', 'nor', 'imp'];
function randomAst(rng, vars, depth) {
  if (depth === 0 || rng() < 0.25) return rng() < 0.08 ? { t: 'const', v: rng() < 0.5 } : { t: 'var', name: vars[randomInt(rng, 0, vars.length - 1)] };
  if (rng() < 0.2) return { t: 'not', a: randomAst(rng, vars, depth - 1) };
  return { t: 'bin', op: OPS[randomInt(rng, 0, OPS.length - 1)], a: randomAst(rng, vars, depth - 1), b: randomAst(rng, vars, depth - 1) };
}
const tableOf = (ast, vars) => truthTable(ast, vars).map((r) => r.output).join('');

QUnit.module('simulations/circuitLogic', () => {
  QUnit.test('parsing understands the different ways of writing operators', (assert) => {
    const same = [['A·B + ¬C', 'A AND B OR NOT C'], ['A·B + ¬C', "AB + C'"], ['A ∧ B ∨ ¬C', 'A & B | !C'], ['A ⊕ B', 'A xor B'], ['A → B', 'A -> B'], ['A → B', '¬A + B'], ['¬(A·B)', 'A NAND B'], ['¬(A+B)', 'A NOR B'], ['A+B·C', 'A + (B·C)']];
    const problems = [];
    for (const [x, y] of same) {
      const px = parseExpression(x);
      const py = parseExpression(y);
      if (!px.ok || !py.ok) { problems.push(`parse ${x} / ${y}`); continue; }
      const vars = collectVars(px.ast);
      if (tableOf(px.ast, vars) !== tableOf(py.ast, collectVars(py.ast))) problems.push(`${x} vs ${y}`);
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('precedence: AND binds tighter than XOR, which binds tighter than OR', (assert) => {
    const p = parseExpression('A + B ⊕ C·D');
    assert.ok(p.ok);
    const env = (a, b, c, d) => ({ A: a, B: b, C: c, D: d });
    const problems = [];
    for (let m = 0; m < 16; m++) {
      const [a, b, c, d] = [8, 4, 2, 1].map((k) => (m & k) !== 0);
      if (evaluate(p.ast, env(a, b, c, d)) !== (a || (b !== (c && d)))) problems.push(m);
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('bad input gives an error rather than throwing', (assert) => {
    for (const bad of ['', 'A +', '(A', 'A)', '+ A', 'A $ B', 'ABCDEF', 'A → → B']) {
      const r = parseExpression(bad);
      assert.notOk(r.ok, `rejects "${bad}"`);
      assert.ok(typeof r.error === 'string' && r.error.length > 0);
    }
  });

  QUnit.test('toText round-trips: the text of a random expression parses back to the same function', (assert) => {
    const problems = [];
    const letters = ['A', 'B', 'C', 'D'];
    for (let seed = 1; seed <= 250; seed++) {
      const rng = createRng(seed);
      const ast = randomAst(rng, letters, 4);
      const text = toText(ast);
      const back = parseExpression(text);
      if (!back.ok) { problems.push(`#${seed} ${text} fails: ${back.error}`); continue; }
      // Compare over the same variable list so constants-only or variable-free cases line up.
      const vars = collectVars(ast);
      if (tableOf(ast, vars) !== tableOf(back.ast, vars)) problems.push(`#${seed} ${text}`);
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('the circuit computes the same function as the expression, with shared subexpressions', (assert) => {
    const problems = [];
    for (let seed = 1; seed <= 150; seed++) {
      const rng = createRng(seed);
      const ast = randomAst(rng, ['A', 'B', 'C'], 4);
      const vars = collectVars(ast);
      const circuit = buildCircuit(ast, vars);
      for (const row of truthTable(ast, vars)) {
        const env = {};
        vars.forEach((v, k) => { env[v] = row.inputs[k]; });
        if (evalCircuit(circuit, env)[circuit.output] !== row.output) problems.push(`#${seed} row ${row.index}`);
      }
      for (const n of circuit.nodes) for (const i of n.inputs) if (circuit.nodes[i].level >= n.level) problems.push(`#${seed} level`);
    }
    assert.deepEqual(problems, []);
    const shared = parseExpression('(A·B) + (A·B)·C');
    const c = buildCircuit(shared.ast, collectVars(shared.ast));
    assert.equal(c.nodes.filter((n) => n.gate === 'and').length, 2, 'A·B is built once and fanned out');
  });

  QUnit.test('minimal sums: correct, and as few terms as any sum of products (all functions of 2 and 3 variables)', (assert) => {
    const problems = [];
    for (const n of [2, 3]) {
      // Every product term over n variables, as a pattern of 1 / 0 / -.
      const patterns = [];
      const build = (prefix) => { if (prefix.length === n) { patterns.push(prefix); return; } for (const c of ['0', '1', '-']) build(prefix + c); };
      build('');
      const covers = (p) => { const out = []; for (let m = 0; m < 1 << n; m++) { let ok = true; for (let k = 0; k < n; k++) if (p[k] !== '-' && Number(p[k]) !== ((m >> (n - 1 - k)) & 1)) ok = false; if (ok) out.push(m); } return out; };
      for (let f = 0; f < 1 << (1 << n); f++) {
        const minterms = [];
        for (let m = 0; m < 1 << n; m++) if ((f >> m) & 1) minterms.push(m);
        const set = new Set(minterms);
        const cover = minimalCover(n, minterms);
        if (!coverMatches(cover, n, minterms)) problems.push(`n=${n} f=${f} wrong`);
        // Brute force: the fewest product terms (each inside the function) whose union is the function.
        const inside = patterns.filter((p) => covers(p).every((m) => set.has(m)));
        let best = minterms.length === 0 ? 0 : Infinity;
        const search = (idx, used, got) => {
          if (used >= best) return;
          if (got.size === minterms.length) { best = used; return; }
          if (idx >= inside.length) return;
          const add = new Set(got);
          covers(inside[idx]).forEach((m) => add.add(m));
          search(idx + 1, used + 1, add);
          search(idx + 1, used, got);
        };
        search(0, 0, new Set());
        if (cover.length !== best) problems.push(`n=${n} f=${f} ${cover.length} terms vs best ${best}`);
      }
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('minimal sums for 4 and 5 variables are correct and every term is prime', (assert) => {
    const problems = [];
    for (let seed = 1; seed <= 120; seed++) {
      const rng = createRng(seed);
      const n = seed % 2 === 0 ? 4 : 5;
      const minterms = [];
      for (let m = 0; m < 1 << n; m++) if (rng() < 0.4) minterms.push(m);
      const cover = minimalCover(n, minterms);
      if (!coverMatches(cover, n, minterms)) problems.push(`#${seed} wrong`);
      const primes = new Set(primeImplicants(n, minterms).map((p) => p.bits));
      for (const imp of cover) if (!primes.has(imp.bits)) problems.push(`#${seed} ${imp.bits} not prime`);
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('sopText and simplification of known cases', (assert) => {
    const cases = [['A·B + A·¬B', 'A'], ['A + ¬A', '1'], ['A·¬A', '0'], ['A ⊕ B', '¬A ∧ B ∨ A ∧ ¬B']];
    for (const [expr, expected] of cases) {
      const p = parseExpression(expr);
      const vars = collectVars(p.ast);
      const text = sopText(minimalCover(vars.length, mintermsOf(truthTable(p.ast, vars))), vars);
      assert.ok(text === expected || (expr === 'A ⊕ B' && text === 'A ∧ ¬B ∨ ¬A ∧ B'), `${expr} → ${text}`);
    }
  });

  QUnit.test('the Karnaugh layout is a Gray-code arrangement that holds every minterm once', (assert) => {
    assert.equal(kmapLayout(1), null);
    assert.equal(kmapLayout(5), null);
    for (const n of [2, 3, 4]) {
      const k = kmapLayout(n);
      const flat = k.cell.flat();
      assert.deepEqual([...flat].sort((a, b) => a - b), [...Array(1 << n).keys()]);
      const diff = (a, b) => { let x = a ^ b, c = 0; while (x) { c += x & 1; x >>= 1; } return c; };
      const rows = k.cell.length;
      const cols = k.cell[0].length;
      const problems = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (diff(k.cell[r][c], k.cell[r][(c + 1) % cols]) !== (cols > 1 ? 1 : 0)) problems.push(`row ${r} col ${c}`);
        if (diff(k.cell[r][c], k.cell[(r + 1) % rows][c]) !== (rows > 1 ? 1 : 0)) problems.push(`col ${c} row ${r}`);
      }
      assert.deepEqual(problems, [], `n=${n} neighbours differ in one variable (also across the edges)`);
    }
  });
});
