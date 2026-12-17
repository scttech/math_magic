// Uniform checks over every registered Discrete Mathematics generator, plus the
// course's lessons: every problem must be reproducible, solvable by its own
// displayed answer, explained consistently and safe to put in a URL.
import '../../../js/generators/discrete/index.ts';
import { createRng } from '../../../js/core/rng.ts';
import { getByGrade, getById, listGrades, listTopics } from '../../../js/core/registry.ts';
import { buildProblemSet } from '../../../js/core/problemSet.js';
import { DISCRETE_LESSONS } from '../../../js/core/discreteLessons.ts';
import { LESSONS, listGradesWithLessons } from '../../../js/core/lessons.js';
import { gradeLabel, topicLabel } from '../../../js/app/topicLabels.js';
import { parseFormula, evaluate } from '../../../js/core/propositionalLogic.ts';
import { mod, modPow, modInverse, gcd, factorize } from '../../../js/generators/discrete/numberTheory.ts';
import { _internal as _induction } from '../../../js/generators/discrete/induction.ts';

const generators = getByGrade('discrete');
const SEEDS = 120;

const produce = (generatorModule, difficulty, seed) => generatorModule.generate({ difficulty, rng: createRng(seed * 7919 + difficulty.length) });

QUnit.module('generators/discrete (every generator)', () => {
  QUnit.test('the course is registered with the topics from chapters 1, 2, 4 and 5', (assert) => {
    assert.ok(listGrades().includes('discrete'));
    assert.deepEqual(listTopics('discrete'), ['propositionalLogic', 'quantifiers', 'inference', 'sets', 'functions', 'numberTheory', 'induction']);
    assert.equal(gradeLabel('discrete'), 'Discrete Mathematics');
    assert.equal(gradeLabel('6'), 'Grade 6');
    for (const topic of listTopics('discrete')) assert.notEqual(topicLabel(topic), topic, `${topic} has a display label`);
  });

  QUnit.test('generator ids are unique, namespaced and well formed', (assert) => {
    assert.ok(generators.length >= 27, `found ${generators.length}`);
    assert.equal(new Set(generators.map((g) => g.id)).size, generators.length);
    for (const g of generators) {
      assert.ok(g.id.startsWith(`discrete.${g.topic}.`), g.id);
      assert.ok(g.label && g.description, `${g.id} has a label and description`);
      assert.deepEqual(g.difficulties, ['easy', 'medium', 'hard']);
      assert.equal(typeof g.explain, 'function', `${g.id} has help`);
    }
  });

  for (const g of generators) {
    QUnit.test(`${g.id}: reproducible, self-consistent, explained and URL-safe across every difficulty`, (assert) => {
      let failures = 0;
      const fail = (message) => {
        failures += 1;
        if (failures <= 5) assert.ok(false, message);
      };
      for (const difficulty of g.difficulties) {
        for (let seed = 0; seed < SEEDS; seed++) {
          const tag = `[${difficulty} #${seed}]`;
          const problem = produce(g, difficulty, seed);
          const again = produce(g, difficulty, seed);
          if (problem.promptText !== again.promptText || problem.answerDisplay !== again.answerDisplay) fail(`${tag} not reproducible`);
          if (!problem.promptText || !problem.answerDisplay) fail(`${tag} empty prompt or answer`);
          if (problem.meta.generatorId !== g.id || problem.meta.difficulty !== difficulty) fail(`${tag} wrong meta`);
          if (!problem.checkAnswer(problem.answerDisplay)) fail(`${tag} rejects its own answer "${problem.answerDisplay}" for: ${problem.promptText}`);
          if (problem.checkAnswer('') || problem.checkAnswer('   ')) fail(`${tag} accepts a blank answer`);
          if (problem.checkAnswer('zzz not an answer')) fail(`${tag} accepts nonsense`);
          const restored = JSON.parse(JSON.stringify(problem.meta));
          const help = g.explain(restored);
          if (help.finalAnswerDisplay !== problem.answerDisplay) fail(`${tag} help answer "${help.finalAnswerDisplay}" differs from "${problem.answerDisplay}"`);
          if (!help.strategy.length || !help.workedSteps.length || [...help.strategy, ...help.workedSteps].some((s) => typeof s !== 'string' || s.length === 0)) fail(`${tag} help has empty steps`);
          const url = new URLSearchParams({ meta: JSON.stringify(problem.meta), prompt: problem.promptText });
          if (url.toString().length > 6000) fail(`${tag} help URL is too long`);
        }
      }
      assert.equal(failures, 0, `${failures} failures`);
    });

    QUnit.test(`${g.id}: produces a mix of answers, not one repeated answer`, (assert) => {
      for (const difficulty of g.difficulties) {
        const answers = new Set(Array.from({ length: SEEDS }, (_, seed) => produce(g, difficulty, seed).answerDisplay));
        assert.ok(answers.size >= 2, `[${difficulty}] saw ${answers.size} distinct answer(s)`);
      }
    });
  }

  QUnit.test('the quiz can build mixed problem sets for the course, reproducibly', (assert) => {
    const topics = listTopics('discrete');
    const first = buildProblemSet({ grade: 'discrete', topics, difficulty: 'medium', count: 30, seed: 12345 });
    const second = buildProblemSet({ grade: 'discrete', topics, difficulty: 'medium', count: 30, seed: 12345 });
    assert.deepEqual(first.map((p) => p.promptText), second.map((p) => p.promptText));
    assert.ok(new Set(first.map((p) => p.topic)).size >= 4, 'draws from several topics');
  });
});

QUnit.module('generators/discrete (answers worth checking by hand)', () => {
  QUnit.test('evaluateFormula agrees with an independent evaluation', (assert) => {
    const g = getById('discrete.propositionalLogic.evaluateFormula');
    for (let seed = 0; seed < 100; seed++) {
      const problem = produce(g, 'hard', seed);
      const formula = parseFormula(problem.meta.formula);
      assert.equal(problem.answerDisplay, evaluate(formula, problem.meta.assignment) ? 'True' : 'False');
    }
  });

  QUnit.test('truth-table answers have 2^n entries', (assert) => {
    const g = getById('discrete.propositionalLogic.truthTableColumn');
    for (const difficulty of g.difficulties) {
      for (let seed = 0; seed < 40; seed++) {
        const problem = produce(g, difficulty, seed);
        const n = new Set(problem.meta.formula.match(/[a-z]/g)).size;
        assert.equal(problem.answerDisplay.length, 2 ** n);
      }
    }
  });

  QUnit.test('every kind of cardinality problem has a known value', (assert) => {
    const g = getById('discrete.sets.cardinality');
    const seen = new Set();
    for (const difficulty of g.difficulties) {
      for (let seed = 0; seed < 150; seed++) seen.add(produce(g, difficulty, seed).meta.kind);
    }
    assert.deepEqual(Array.from(seen).sort(), ['powerSet', 'product', 'symmetricDifference', 'union', 'union3']);
    const power = getById('discrete.sets.powerSet');
    for (let seed = 0; seed < 30; seed++) {
      const p = produce(power, 'medium', seed);
      assert.equal(p.answerDisplay.split('{').length - 1, 8, 'one outer brace plus seven non-empty subsets (∅ has no braces)');
    }
  });

  QUnit.test('a harder cardinality problem keeps every set at least as big as its overlaps', (assert) => {
    const g = getById('discrete.sets.cardinality');
    for (let seed = 0; seed < 200; seed++) {
      const { kind, values: v } = produce(g, 'hard', seed).meta;
      if (kind !== 'union3') continue;
      assert.ok(v[0] >= v[3] && v[0] >= v[4] && v[1] >= v[3] && v[1] >= v[5] && v[2] >= v[4] && v[2] >= v[5], `seed ${seed}: ${v.join(',')}`);
      assert.ok(v[3] >= v[6] && v[4] >= v[6] && v[5] >= v[6]);
    }
  });

  QUnit.test('subset questions always put a set on the left, and ∈ and ⊆ can disagree', (assert) => {
    const g = getById('discrete.sets.subsetRelations');
    const disagree = new Set();
    for (const difficulty of ['medium', 'hard']) {
      for (let seed = 0; seed < 200; seed++) {
        const { meta } = produce(g, difficulty, seed);
        if (meta.kind !== 'element') assert.ok(meta.query.startsWith('{') || meta.query === '∅', `"${meta.query}" is a set`);
        disagree.add(meta.kind);
      }
    }
    assert.deepEqual(Array.from(disagree).sort(), ['element', 'properSubset', 'subset']);
  });

  QUnit.test('functionProperty never asks for an impossible kind', (assert) => {
    const g = getById('discrete.functions.functionProperty');
    for (let seed = 0; seed < 100; seed++) {
      assert.notEqual(produce(g, 'medium', seed).answerDisplay, 'Both');
      assert.notEqual(produce(g, 'medium', seed).answerDisplay, 'One-to-one only');
      assert.notEqual(produce(g, 'hard', seed).answerDisplay, 'Onto only');
    }
  });
});

QUnit.module('core/discreteLessons', () => {
  QUnit.test('the course appears in the lesson list after the grades', (assert) => {
    assert.ok(listGradesWithLessons().includes('discrete'));
    assert.equal(LESSONS.slice(-DISCRETE_LESSONS.length)[0].id, DISCRETE_LESSONS[0].id);
  });

  QUnit.test('every lesson points at a real Discrete Mathematics generator with a difficulty it supports', (assert) => {
    assert.equal(new Set(DISCRETE_LESSONS.map((l) => l.id)).size, DISCRETE_LESSONS.length);
    for (const lesson of DISCRETE_LESSONS) {
      const g = getById(lesson.generatorId);
      assert.ok(g, `${lesson.id}: ${lesson.generatorId} exists`);
      assert.equal(g.topic, lesson.topic);
      assert.equal(g.grade, lesson.grade);
      for (const block of lesson.blocks.filter((b) => b.type === 'checkpoint')) assert.ok(g.difficulties.includes(block.difficulty));
      assert.ok(lesson.blocks.some((b) => b.type === 'checkpoint'), `${lesson.id} has practice`);
      assert.ok(lesson.blocks.some((b) => b.type === 'example'), `${lesson.id} has a worked example`);
    }
  });

  QUnit.test("the logic lessons' hand-worked truth values are right", (assert) => {
    const value = (text, assignment) => evaluate(parseFormula(text), assignment);
    assert.equal(value('(p | q) & ~q', { p: true, q: false }), true);
    assert.equal(value('p -> (q | ~r)', { p: true, q: false, r: true }), false);
    assert.equal(value('~p | q', { p: true, q: false }), false);
  });

  QUnit.test("the quantifier lessons' hand-worked claims are right", (assert) => {
    const domain = [1, 2, 3, 4];
    assert.ok(domain.every((x) => x > 0) && domain.some((x) => x * x === 9));
    assert.ok(domain.every((x) => domain.some((y) => x + y === 5)));
    assert.notOk(domain.some((y) => domain.every((x) => x + y === 5)));
  });

  QUnit.test("the set lessons' hand-worked answers are right", (assert) => {
    const A = [1, 2, 3, 4];
    const B = [3, 4, 5];
    const U = [1, 2, 3, 4, 5, 6];
    assert.deepEqual([...new Set([...A, ...B])], [1, 2, 3, 4, 5]);
    assert.deepEqual(A.filter((x) => B.includes(x)), [3, 4]);
    assert.deepEqual(A.filter((x) => !B.includes(x)), [1, 2]);
    assert.deepEqual([...A.filter((x) => !B.includes(x)), ...B.filter((x) => !A.includes(x))].sort(), [1, 2, 5]);
    assert.deepEqual(U.filter((x) => !A.includes(x)), [5, 6]);
    assert.equal(10 + 8 - 3, 15);
  });
});

QUnit.module('generators/discrete (number theory and induction)', () => {
  const nt = getById('discrete.numberTheory.modArithmetic');

  QUnit.test('modular helpers agree with brute force', (assert) => {
    for (let a = -40; a <= 40; a++) for (let m = 2; m <= 13; m++) assert.equal(mod(a, m), ((a % m) + m) % m);
    for (let m = 2; m <= 30; m++) {
      for (let a = 1; a < m; a++) {
        const inv = modInverse(a, m);
        if (gcd(a, m) === 1) assert.equal((a * inv) % m, 1, `${a}⁻¹ mod ${m}`);
        else assert.strictEqual(inv, null);
      }
    }
    for (let a = 2; a < 12; a++) for (let e = 0; e < 20; e++) for (const m of [7, 13, 30]) assert.equal(modPow(a, e, m), Number(BigInt(a) ** BigInt(e) % BigInt(m)));
    assert.deepEqual(factorize(360), [[2, 3], [3, 2], [5, 1]]);
    assert.deepEqual(factorize(97), [[97, 1]]);
  });

  QUnit.test('modArithmetic never gives a negative remainder', (assert) => {
    for (let seed = 0; seed < 100; seed++) assert.ok(Number(produce(nt, 'medium', seed).answerDisplay) >= 0);
  });

  QUnit.test('congruenceCheck gives both Yes and No answers at every difficulty', (assert) => {
    const g = getById('discrete.numberTheory.congruenceCheck');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      const answers = new Set(Array.from({ length: 60 }, (_, seed) => produce(g, difficulty, seed).answerDisplay));
      assert.deepEqual([...answers].sort(), ['No', 'Yes'], difficulty);
    }
  });

  QUnit.test('base conversion accepts spaces, prefixes, case and leading zeros', (assert) => {
    const g = getById('discrete.numberTheory.baseConversion');
    let sawBinary = false;
    let sawHex = false;
    for (let seed = 0; seed < 200 && !(sawBinary && sawHex); seed++) {
      const p = produce(g, 'medium', seed);
      if (/^[01]+$/.test(p.answerDisplay) && p.promptText.startsWith('Write')) {
        sawBinary = true;
        assert.ok(p.checkAnswer(`0b${p.answerDisplay}`));
        assert.ok(p.checkAnswer(`00${p.answerDisplay}`));
        assert.ok(p.checkAnswer(p.answerDisplay.replace(/(.)(?=.)/g, '$1 ')));
      } else if (p.promptText.includes('hexadecimal (base 16)') && /[A-F0-9]+/.test(p.answerDisplay)) {
        sawHex = true;
        assert.ok(p.checkAnswer(p.answerDisplay.toLowerCase()));
        assert.ok(p.checkAnswer(`0x${p.answerDisplay}`));
        assert.notOk(p.checkAnswer(`${p.answerDisplay}0`));
      }
    }
    assert.ok(sawBinary && sawHex);
  });

  QUnit.test('RSA problems use keys where decryption inverts encryption', (assert) => {
    const g = getById('discrete.numberTheory.rsa');
    for (let seed = 0; seed < 100; seed++) {
      const { meta } = produce(g, 'hard', seed);
      const n = meta.p * meta.q;
      const phi = (meta.p - 1) * (meta.q - 1);
      const d = modInverse(meta.e, phi);
      assert.equal(modPow(modPow(meta.message, meta.e, n), d, n), meta.message, `${meta.p},${meta.q},e=${meta.e},M=${meta.message}`);
    }
  });

  QUnit.test("the number theory lessons' hand-worked answers are right", (assert) => {
    assert.equal(mod(100, 7), 2);
    assert.equal(mod(-17, 5), 3);
    assert.equal(mod(47 * 58, 6), 2);
    assert.equal(modPow(3, 13, 7), 3);
    assert.equal(gcd(84, 60), 12);
    assert.equal((12 * 18) / gcd(12, 18), 36);
    assert.equal(modInverse(3, 7), 5);
    assert.equal(mod(modInverse(4, 7) * 3, 7), 6);
    assert.equal(modInverse(7, 40), 23);
    const [p, e] = [[2, 3], [3, 2], [5, 1]].reduce(([prod, divisors], [pr, ex]) => [prod * pr ** ex, divisors * (ex + 1)], [1, 1]);
    assert.equal(p, 360);
    assert.equal(e, 24);
    assert.equal(4 * 6 * 4, 96);
    assert.equal((45).toString(2), '101101');
    assert.equal(parseInt('10110111', 2).toString(16), 'b7');
    assert.equal(parseInt('1F4', 16), 500);
    assert.equal(modPow(3, 7, 55), 42);
    assert.equal(mod(7 * 23, 40), 1);
    assert.equal(mod(52 - 19, 8) === 0, false);
    assert.equal(mod(17 - -3, 5), 0);
    assert.equal(mod(7 * 7 - 4, 9), 0);
  });

  QUnit.test('summation closed forms match direct addition', (assert) => {
    for (const family of _induction.SUM_FAMILIES) {
      for (let n = family.first === 0 ? 0 : 1; n <= 20; n++) {
        let total = 0;
        for (let i = family.first; i <= n; i++) total += family.term(i);
        assert.equal(family.closed(n), total, `${family.name} n=${n}`);
      }
    }
  });

  QUnit.test('inequality starting points are right and sticky', (assert) => {
    assert.equal(_induction.inequalityStart({ holds: (n) => 2n ** n > n * n }, 1), 5);
    assert.equal(_induction.inequalityStart(_induction.INEQUALITIES[0], 5), 5);
    assert.equal(_induction.inequalityStart(_induction.INEQUALITIES[2], 2), 4);
    for (const [index, kind] of _induction.INEQUALITIES.entries()) {
      for (let k = kind.params[0]; k <= kind.params[1]; k++) {
        const n0 = _induction.inequalityStart(kind, k);
        assert.notOk(kind.holds(BigInt(n0 - 1), BigInt(k)), `kind ${index} k=${k} fails just before n₀`);
        for (let n = n0; n <= n0 + 30; n++) assert.ok(kind.holds(BigInt(n), BigInt(k)), `kind ${index} k=${k} n=${n}`);
      }
    }
  });

  QUnit.test('recurrences and the lessons’ hand-worked terms', (assert) => {
    assert.deepEqual(_induction.recurrenceTerms({ kind: 'affine', s0: 2, s1: 0, x: 3, y: -1, k: 3 }), [2, 5, 14, 41]);
    assert.equal(_induction.recurrenceTerms({ kind: 'fibonacci', s0: 1, s1: 3, x: 0, y: 0, k: 5 })[5], 18);
    assert.deepEqual(_induction.recurrenceTerms({ kind: 'factorialPlus', s0: 1, s1: 0, x: 0, y: 0, k: 3 }), [1, 2, 5, 16]);
  });

  QUnit.test('the postage formula ab − a − b matches brute force, and the lesson claims hold', (assert) => {
    for (const pairs of [[2, 3], [3, 5], [4, 7], [5, 8], [7, 10], [8, 11], [6, 11], [7, 9]]) {
      const [a, b] = pairs;
      const can = _induction.reachable([a, b], 200);
      const largest = can.map((ok, n) => (ok ? -1 : n)).reduce((x, y) => Math.max(x, y));
      assert.equal(largest, a * b - a - b, `${a},${b}`);
    }
    const can = _induction.reachable([4, 7], 30);
    assert.deepEqual([1, 2, 3, 5, 6, 9, 10, 13, 17].every((n) => !can[n]), true);
    assert.deepEqual([4, 7, 8, 11, 12, 14, 15, 16, 18, 19, 20, 21].every((n) => can[n]), true);
    const s = _induction.reachable([3, 5], 30);
    assert.deepEqual([3, 5, 6, 8, 9, 10, 11, 12, 13].every((n) => s[n]) && !s[7] && !s[4], true);
  });
});
