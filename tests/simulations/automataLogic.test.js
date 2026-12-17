// The automata stepper's logic, checked against independent brute-force methods.
import { createRng, randomInt } from '../../js/core/rng.ts';
import { EPS, MACHINE_PRESETS, accepts, countAccepted, isDeterministic, machinePreset, missingTransitions, refinementRounds, removeState, runFrames, shortestAccepted, subsetConstruction } from '../../js/simulations/automataLogic.ts';

const strings = (alphabet, maxLen) => {
  const out = [''];
  let layer = [''];
  for (let len = 1; len <= maxLen; len++) {
    layer = layer.flatMap((s) => alphabet.map((a) => s + a));
    out.push(...layer);
  }
  return out;
};

// Path search that does not use sets of states: try every way of reading the input.
function acceptsByPaths(m, input) {
  const go = (state, pos, visitedEps) => {
    if (pos === input.length && m.states[state].accepting) return true;
    for (const t of m.transitions) {
      if (t.from !== state) continue;
      if (t.symbol === EPS) { if (!visitedEps.has(`${t.to}@${pos}`) && go(t.to, pos, new Set([...visitedEps, `${t.to}@${pos}`]))) return true; }
      else if (pos < input.length && t.symbol === input[pos] && go(t.to, pos + 1, new Set())) return true;
    }
    return false;
  };
  return m.states.length > 0 && go(m.start, 0, new Set([`${m.start}@0`]));
}

function randomMachine(rng, withEps) {
  const n = randomInt(rng, 1, 5);
  const states = Array.from({ length: n }, (_, i) => ({ x: i * 50, y: 100, accepting: rng() < 0.4 }));
  const transitions = [];
  for (let t = 0; t < randomInt(rng, 0, 3 * n); t++) {
    const symbols = withEps ? ['0', '1', EPS] : ['0', '1'];
    const tr = { from: randomInt(rng, 0, n - 1), to: randomInt(rng, 0, n - 1), symbol: symbols[randomInt(rng, 0, symbols.length - 1)] };
    if (!transitions.some((o) => o.from === tr.from && o.to === tr.to && o.symbol === tr.symbol)) transitions.push(tr);
  }
  return { states, start: randomInt(rng, 0, n - 1), transitions, alphabet: ['0', '1'] };
}

QUnit.module('simulations/automataLogic', () => {
  QUnit.test('the presets accept the languages they claim', (assert) => {
    const all = strings(['0', '1'], 7);
    const claims = {
      endsWith01: (s) => s.endsWith('01'),
      evenOnes: (s) => (s.match(/1/g) ?? []).length % 2 === 0,
      multipleOf3: (s) => (s === '' ? true : parseInt(s, 2) % 3 === 0),
      contains101: (s) => s.includes('101'),
      nfaEnds01: (s) => s.endsWith('01'),
      nfaEpsilon: (s) => /^(01)*$/.test(s) || /^10*$/.test(s),
    };
    for (const [name, claim] of Object.entries(claims)) for (const s of all) assert.equal(accepts(machinePreset(name), s), claim(s), `${name} on "${s}"`);
    assert.deepEqual(Object.keys(MACHINE_PRESETS).sort(), [...Object.keys(claims), 'empty'].sort());
    assert.ok(isDeterministic(machinePreset('endsWith01')));
    assert.notOk(isDeterministic(machinePreset('nfaEnds01')));
    assert.equal(missingTransitions(machinePreset('endsWith01')), 0);
    assert.equal(missingTransitions(machinePreset('nfaEnds01')), 3);
  });

  QUnit.test('set-based acceptance, the run frames and the subset construction agree with path search', (assert) => {
    const rng = createRng(21);
    const all = strings(['0', '1'], 6);
    for (let t = 0; t < 150; t++) {
      const m = randomMachine(rng, t % 2 === 0);
      const d = subsetConstruction(m);
      const problems = [];
      for (const s of all) {
        const expected = acceptsByPaths(m, s);
        if (accepts(m, s) !== expected) problems.push(`accepts "${s}"`);
        const frames = runFrames(m, s);
        if (frames[frames.length - 1].verdict !== (expected ? 'accept' : 'reject')) problems.push(`verdict "${s}"`);
        if (frames.length !== s.length + 2) problems.push(`frame count "${s}"`);
        let at = 0;
        for (const ch of s) at = d.next[at][m.alphabet.indexOf(ch)];
        if (d.accepting[at] !== expected) problems.push(`subset DFA "${s}"`);
      }
      assert.deepEqual(problems, [], `machine ${t}`);
      assert.ok(d.next.every((row) => row.length === m.alphabet.length && row.every((x) => x >= 0 && x < d.subsets.length)), 'a complete DFA');
    }
  });

  QUnit.test('minimization, shortest string and counts agree with enumeration', (assert) => {
    const rng = createRng(22);
    const all = strings(['0', '1'], 7);
    for (let t = 0; t < 100; t++) {
      const m = randomMachine(rng, t % 3 === 0);
      const d = subsetConstruction(m);
      const classes = refinementRounds(d).at(-1);
      // Two DFA states are equivalent exactly when no string distinguishes them.
      const run = (from, s) => { let at = from; for (const ch of s) at = d.next[at][m.alphabet.indexOf(ch)]; return d.accepting[at]; };
      const distinct = [];
      for (let i = 0; i < d.subsets.length; i++) if (!distinct.some((j) => all.every((s) => run(i, s) === run(j, s)))) distinct.push(i);
      assert.equal(classes.length, distinct.length, 'class count equals the number of distinguishable states');
      assert.equal(classes.flat().length, d.subsets.length, 'every state is in one class');
      const accepted = all.filter((s) => accepts(m, s));
      const byLength = all.filter((s) => s.length <= 6);
      assert.deepEqual(countAccepted(m, 6), Array.from({ length: 7 }, (_, len) => byLength.filter((s) => s.length === len && accepts(m, s)).length));
      const shortest = shortestAccepted(m);
      if (shortest === null) assert.equal(accepted.length, 0);
      else {
        assert.ok(accepts(m, shortest));
        assert.ok(accepted.every((s) => s.length >= shortest.length), 'nothing shorter is accepted');
      }
    }
    assert.equal(shortestAccepted(machinePreset('endsWith01')), '01');
    assert.equal(shortestAccepted(machinePreset('contains101')), '101');
    assert.equal(shortestAccepted(machinePreset('empty')), null);
    assert.equal(refinementRounds(subsetConstruction(machinePreset('endsWith01'))).at(-1).length, 3);
    assert.equal(refinementRounds(subsetConstruction(machinePreset('contains101'))).at(-1).length, 4);
    assert.equal(refinementRounds(subsetConstruction(machinePreset('nfaEnds01'))).at(-1).length, 3);
  });

  QUnit.test('removing a state renumbers the rest, and empty or bad input is safe', (assert) => {
    const m = machinePreset('endsWith01');
    const smaller = removeState(m, 1);
    assert.equal(smaller.states.length, 2);
    assert.ok(smaller.transitions.every((t) => t.from < 2 && t.to < 2));
    assert.equal(smaller.transitions.length, m.transitions.filter((t) => t.from !== 1 && t.to !== 1).length);
    const e = machinePreset('empty');
    assert.deepEqual(runFrames(e, '01'), []);
    assert.equal(accepts(e, ''), false);
    const frames = runFrames(m, '0x1');
    assert.ok(frames.some((f) => /not in the alphabet/.test(f.text)));
    assert.equal(frames.at(-1).verdict, 'reject');
    assert.ok(runFrames(m, '').length === 2);
  });
});
