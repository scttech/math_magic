// The modular explorer's logic, checked against brute force.
import { classMembers, clockResult, euclidSteps, extendedEuclid, gcd, inverseMod, isPrimitiveRoot, mod, multiplicationMap, orderOf, phi, powerSequence, squareTiling } from '../../js/simulations/modularLogic.ts';

const bruteGcd = (a, b) => { for (let d = Math.min(a, b); d >= 1; d--) if (a % d === 0 && b % d === 0) return d; return 0; };

QUnit.module('simulations/modularLogic', () => {
  QUnit.test('gcd, Euclid steps and the extended algorithm', (assert) => {
    const problems = [];
    for (let a = 1; a <= 60; a++) for (let b = 1; b <= 60; b++) {
      const g = bruteGcd(a, b);
      if (gcd(a, b) !== g) problems.push(`gcd ${a},${b}`);
      const steps = euclidSteps(a, b);
      if (steps.some((s) => s.a !== s.q * s.b + s.r || s.r >= s.b)) problems.push(`steps ${a},${b}`);
      if (steps[steps.length - 1].r !== 0 || (steps.length > 1 ? steps[steps.length - 2].r : Math.min(b, a)) !== (steps.length > 1 ? g : steps[0].b)) problems.push(`last ${a},${b}`);
      const e = extendedEuclid(a, b);
      if (e.gcd !== g || a * e.x + b * e.y !== g) problems.push(`extended ${a},${b}`);
    }
    assert.deepEqual(problems, []);
    assert.deepEqual(euclidSteps(48, 18).map((s) => [s.q, s.r]), [[2, 12], [1, 6], [2, 0]]);
    assert.equal(mod(-7, 12), 5);
    assert.equal(mod(47, 12), 11);
  });

  QUnit.test('modular inverses and clock results match brute force', (assert) => {
    const problems = [];
    for (let m = 1; m <= 40; m++) for (let a = -45; a <= 45; a++) {
      let expected = null;
      for (let x = 0; x < m; x++) if (mod(a * x, m) === 1 % m) { expected = x; break; }
      if (inverseMod(a, m) !== expected) problems.push(`inverse ${a} mod ${m}`);
    }
    for (let m = 2; m <= 24; m++) for (let x = -30; x <= 30; x += 7) for (let y = -30; y <= 30; y += 5) {
      if (clockResult(x, y, '+', m) !== mod(mod(x, m) + mod(y, m), m)) problems.push('+');
      if (clockResult(x, y, '−', m) !== mod(mod(x, m) - mod(y, m), m)) problems.push('−');
      if (clockResult(x, y, '×', m) !== mod(mod(x, m) * mod(y, m), m)) problems.push('×');
    }
    assert.deepEqual(problems, []);
    assert.equal(inverseMod(7, 26), 15);
    assert.equal(inverseMod(6, 26), null);
    assert.deepEqual(classMembers(2, 7), [-12, -5, 2, 9, 16, 23]);
  });

  QUnit.test('the square tiling covers the rectangle exactly, ending in squares of side gcd', (assert) => {
    const problems = [];
    for (let a = 1; a <= 40; a++) for (let b = 1; b <= 40; b++) {
      const tiles = squareTiling(a, b);
      const grid = Array.from({ length: b }, () => Array(a).fill(0));
      for (const t of tiles) {
        if (t.x < 0 || t.y < 0 || t.x + t.size > a || t.y + t.size > b) problems.push(`outside ${a}x${b}`);
        for (let y = t.y; y < t.y + t.size; y++) for (let x = t.x; x < t.x + t.size; x++) if (grid[y]?.[x] !== undefined) grid[y][x]++;
      }
      if (!grid.every((row) => row.every((c) => c === 1))) problems.push(`coverage ${a}x${b}`);
      if (Math.min(...tiles.map((t) => t.size)) !== gcd(a, b)) problems.push(`smallest ${a}x${b}`);
    }
    assert.deepEqual(problems, []);
    assert.equal(squareTiling(48, 18).length, 2 + 1 + 2);
  });

  QUnit.test('powers, orders, primitive roots and the multiplication map', (assert) => {
    const problems = [];
    for (let m = 2; m <= 30; m++) for (let a = 1; a <= 40; a++) {
      let value = 1 % m;
      let order = null;
      const seq = [];
      for (let k = 1; k <= m; k++) { value = (value * (a % m)) % m; seq.push(value); if (value === 1 && order === null) order = k; }
      if (JSON.stringify(powerSequence(a, m, m)) !== JSON.stringify(seq)) problems.push(`powers ${a} mod ${m}`);
      const expectedOrder = gcd(a % m, m) === 1 ? order : null;
      if (orderOf(a, m) !== expectedOrder) problems.push(`order ${a} mod ${m}`);
      if (isPrimitiveRoot(a, m) !== (expectedOrder !== null && expectedOrder === phi(m))) problems.push(`primitive ${a} mod ${m}`);
      const map = multiplicationMap(a, m);
      const hits = new Set(map.map((p) => p[1])).size;
      if ((hits === m) !== (gcd(a % m, m) === 1)) problems.push(`map ${a} mod ${m}`);
    }
    assert.deepEqual(problems, []);
    assert.equal(orderOf(3, 7), 6);
    assert.equal(orderOf(2, 9), 6);
    assert.equal(orderOf(2, 7), 3);
    assert.equal(phi(12), 4);
  });
});
