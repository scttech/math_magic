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
import { mod, modPow, modInverse, gcd, gcd as gcdOf, factorize } from '../../../js/generators/discrete/numberTheory.ts';
import { _internal as _counting, combinations, permutations, factorial } from '../../../js/generators/discrete/counting.ts';
import { _internal as _probability, add, sub, mul, showFrac } from '../../../js/generators/discrete/probability.ts';
import { rationalCheckAnswer } from '../../../js/core/answerCheckers.ts';
import { _internal as _recurrences } from '../../../js/generators/discrete/recurrences.ts';
import { _internal as _relations, holds as holdsProperty, compose, relationCount, bell, maximalElements, minimalElements, coverCount, longestChainLength, largestAntichainSize } from '../../../js/generators/discrete/relations.ts';
import { _internal as _induction } from '../../../js/generators/discrete/induction.ts';

const generators = getByGrade('discrete');
const SEEDS = 120;

const produce = (generatorModule, difficulty, seed) => generatorModule.generate({ difficulty, rng: createRng(seed * 7919 + difficulty.length) });

QUnit.module('generators/discrete (every generator)', () => {
  QUnit.test('the course is registered with the topics from chapters 1, 2, 4, 5, 6, 7, 8 and 9', (assert) => {
    assert.ok(listGrades().includes('discrete'));
    assert.deepEqual(listTopics('discrete'), ['propositionalLogic', 'quantifiers', 'inference', 'sets', 'functions', 'numberTheory', 'induction', 'counting', 'probability', 'recurrences', 'relations']);
    assert.equal(gradeLabel('discrete'), 'Discrete Mathematics');
    assert.equal(gradeLabel('6'), 'Grade 6');
    for (const topic of listTopics('discrete')) assert.notEqual(topicLabel(topic), topic, `${topic} has a display label`);
  });

  QUnit.test('generator ids are unique, namespaced and well formed', (assert) => {
    assert.ok(generators.length >= 53, `found ${generators.length}`);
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

QUnit.module('generators/discrete (counting)', () => {
  QUnit.test('counting helpers agree with brute force', (assert) => {
    for (let n = 0; n <= 14; n++) {
      assert.equal(combinations(n, 0), 1);
      for (let r = 1; r < n; r++) assert.equal(combinations(n, r), combinations(n - 1, r - 1) + combinations(n - 1, r), `C(${n},${r})`);
      assert.equal(permutations(n, n), factorial(n));
    }
    assert.equal(combinations(52, 5), 2598960);
    assert.equal(permutations(8, 3), 336);
  });

  QUnit.test('divisible-by counts match brute force, including inclusion–exclusion with overlapping divisors', (assert) => {
    const g = getById('discrete.counting.inclusionExclusion');
    for (const difficulty of ['medium', 'hard']) {
      for (let seed = 0; seed < 150; seed++) {
        const p = produce(g, difficulty, seed);
        const { kind, total, a, b, c } = p.meta;
        const divisors = kind === 'divisible2' ? [a, b] : [a, b, c];
        const union = _counting.divisibleCount(total, divisors);
        assert.equal(Number(p.answerDisplay), kind === 'neither3' ? total - union : union, p.promptText);
      }
    }
  });

  QUnit.test('word arrangements match brute-force counting of distinct permutations', (assert) => {
    const distinct = (word) => {
      const seen = new Set();
      const go = (rest, prefix) => {
        if (!rest) return seen.add(prefix);
        for (let i = 0; i < rest.length; i++) if (i === rest.indexOf(rest[i])) go(rest.slice(0, i) + rest.slice(i + 1), prefix + rest[i]);
      };
      go(word, '');
      return seen.size;
    };
    const g = getById('discrete.counting.permutations');
    for (const word of ['BANANA', 'LETTER', 'PEPPER', 'ALABAMA', 'BALLOON']) {
      const counts = _counting.letterCounts(word);
      assert.equal(counts.reduce((v, c) => v / factorial(c), factorial(word.length)), distinct(word), word);
    }
    for (let seed = 0; seed < 60; seed++) assert.ok(Number(produce(g, 'hard', seed).answerDisplay) > 0);
  });

  QUnit.test('stars and bars, bit strings and PIN counts match brute force', (assert) => {
    const solutions = (n, k, mins) => {
      let count = 0;
      const go = (i, left) => {
        if (i === k - 1) {
          if (left >= mins[i]) count++;
          return;
        }
        for (let x = mins[i]; x <= left; x++) go(i + 1, left - x);
      };
      go(0, n);
      return count;
    };
    assert.equal(solutions(7, 3, [0, 0, 0]), combinations(9, 2));
    assert.equal(solutions(10, 4, [1, 1, 1, 1]), combinations(9, 3));
    assert.equal(solutions(12, 3, [2, 3, 0]), combinations(9, 2));
    const g = getById('discrete.counting.starsAndBars');
    for (let seed = 0; seed < 40; seed++) {
      const { meta, answerDisplay } = produce(g, 'hard', seed);
      assert.equal(solutions(meta.n, meta.k, meta.mins), Number(answerDisplay));
    }
    for (const n of [6, 7, 8]) {
      let count = 0;
      for (let v = 0; v < 2 ** n; v++) {
        const s = v.toString(2).padStart(n, '0');
        if (s[0] === '1' || s.endsWith('00')) count++;
      }
      assert.equal(count, 2 ** (n - 1) + 2 ** (n - 2) - 2 ** (n - 3));
    }
    let pins = 0;
    for (let v = 0; v < 10 ** 4; v++) {
      const s = String(v).padStart(4, '0');
      if (![...s].some((d, i) => i > 0 && d === s[i - 1])) pins++;
    }
    assert.equal(pins, 10 * 9 ** 3);
  });

  QUnit.test('pigeonhole answers hold up by exhaustive search on small cases', (assert) => {
    // The fewest numbers from 1..2n that force a pair summing to 2n+1 (or a divisor pair) is n + 1.
    for (const n of [3, 4, 5, 6]) {
      const numbers = Array.from({ length: 2 * n }, (_, i) => i + 1);
      const fewestForced = (pred) => {
        let largestSafe = 0;
        for (let mask = 0; mask < 1 << (2 * n); mask++) {
          const chosen = numbers.filter((x) => mask & (1 << (x - 1)));
          if (chosen.every((x) => chosen.every((y) => x === y || !pred(x, y)))) largestSafe = Math.max(largestSafe, chosen.length);
        }
        return largestSafe + 1;
      };
      assert.equal(fewestForced((x, y) => x + y === 2 * n + 1), n + 1, `sum pair, n=${n}`);
      assert.equal(fewestForced((x, y) => x % y === 0), n + 1, `divisor pair, n=${n}`);
    }
  });

  QUnit.test('the counting lessons have hand-worked answers that are right', (assert) => {
    assert.equal(5 + 7, 12);
    assert.equal(26 ** 2 * 10 ** 3, 676000);
    assert.equal(permutations(8, 3), 336);
    assert.equal(2 * factorial(5), 240);
    assert.equal(factorial(6) - 240, 480);
    assert.equal(factorial(6) / (factorial(3) * factorial(2)), 60);
    assert.equal(combinations(10, 3), 120);
    assert.equal(combinations(5, 2) * combinations(4, 2), 60);
    assert.equal(combinations(10, 3) - combinations(6, 3), 100);
    assert.equal(Math.ceil(30 / 12), 3);
    assert.equal(3 * 3 + 1, 10);
    assert.equal(combinations(7, 3), 35);
    assert.equal(combinations(8, 3) + combinations(8, 4), combinations(9, 4));
    assert.equal(combinations(5, 2) * 2 ** 2, 40);
    assert.equal(combinations(9, 2), 36);
    assert.equal(combinations(9, 3), 84);
    assert.equal(_counting.divisibleCount(100, [2, 3]), 67);
    assert.equal(20 + 15 - 6, 29);
  });
});

QUnit.module('generators/discrete (probability)', () => {
  const asNumber = (display) => {
    const [n, d] = display.split('/').map(Number);
    return d ? n / d : n;
  };

  QUnit.test('rationalCheckAnswer accepts equivalent forms and rejects near misses', (assert) => {
    const check = rationalCheckAnswer(3, 8, { percent: true });
    for (const good of ['3/8', '6/16', ' 3 / 8 ', '0.375', '.375', '0.3752', '37.5%', '37.5 %']) assert.ok(check(good), good);
    for (const bad of ['', '0', '1/0', '3/9', '0.4', '0.3', '0.38', '38%', '3/8x', 'three eighths', '-3/8']) assert.notOk(check(bad), bad);
    assert.notOk(rationalCheckAnswer(3, 8)('37.5%'), 'percent only when allowed');
    assert.ok(rationalCheckAnswer(-1, 2)('-1/2'));
    assert.ok(rationalCheckAnswer(-1, 2)('-0.5'));
    assert.notOk(rationalCheckAnswer(-1, 2)('1/2'));
    assert.ok(rationalCheckAnswer(7, 1)('7'));
    assert.ok(rationalCheckAnswer(7, 1)('14/2'));
    assert.ok(rationalCheckAnswer(0, 1)('0'));
  });

  QUnit.test('fraction helpers stay in lowest terms', (assert) => {
    assert.equal(showFrac([6, 16]), '3/8');
    assert.equal(showFrac([10, 5]), '2');
    assert.equal(showFrac(sub([1, 3], [1, 2])), '-1/6');
    assert.equal(showFrac(add([1, 6], [1, 3])), '1/2');
    assert.equal(showFrac(mul([2, 3], [3, 4])), '1/2');
  });

  QUnit.test('every probability answer is between 0 and 1', (assert) => {
    for (const id of ['basicProbability', 'conditionalProbability', 'independentEvents', 'binomialProbability']) {
      const g = getById(`discrete.probability.${id}`);
      for (const difficulty of ['easy', 'medium', 'hard']) {
        for (let seed = 0; seed < 80; seed++) {
          const value = asNumber(produce(g, difficulty, seed).answerDisplay);
          assert.ok(value > 0 && value <= 1, `${id} ${difficulty} #${seed}: ${value}`);
        }
      }
    }
  });

  QUnit.test('dice sums, urn draws and card hands match brute-force enumeration', (assert) => {
    const g = getById('discrete.probability.basicProbability');
    for (let seed = 0; seed < 200; seed++) {
      const p = produce(g, 'easy', seed);
      if (p.meta.kind === 'diceSum') {
        let count = 0;
        for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (x + y === p.meta.a) count++;
        assert.ok(p.checkAnswer(`${count}/36`), p.promptText);
      }
    }
    for (let seed = 0; seed < 200; seed++) {
      const p = produce(g, 'medium', seed);
      const balls = [...Array(p.meta.a).fill('r'), ...Array(p.meta.b).fill('b')];
      let all = 0;
      let good = 0;
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          all++;
          const pair = balls[i] + balls[j];
          if (p.meta.kind === 'bothRed' ? pair === 'rr' : p.meta.kind === 'oneEach' ? pair !== 'rr' && pair !== 'bb' : pair !== 'bb') good++;
        }
      }
      assert.ok(p.checkAnswer(`${good}/${all}`), `${p.meta.kind} ${p.meta.a},${p.meta.b}`);
    }
    let handTotal = 0;
    for (let k = 0; k <= 4; k++) handTotal += combinations(4, k) * combinations(48, 5 - k);
    assert.equal(handTotal, combinations(52, 5), 'ace counts partition all hands');
  });

  QUnit.test('binomial probabilities match summing over every outcome sequence', (assert) => {
    for (const [a, b] of [[1, 2], [1, 3], [1, 6], [2, 3], [3, 4]]) {
      for (let n = 1; n <= 6; n++) {
        const byCount = new Array(n + 1).fill(0);
        for (let mask = 0; mask < 2 ** n; mask++) {
          let ones = 0;
          let weight = 1;
          for (let i = 0; i < n; i++) {
            if (mask & (1 << i)) {
              ones++;
              weight *= a / b;
            } else weight *= (b - a) / b;
          }
          byCount[ones] += weight;
        }
        for (let k = 0; k <= n; k++) assert.ok(Math.abs(asNumber(showFrac(_probability.binomialFrac(n, k, a, b))) - byCount[k]) < 1e-12, `n=${n} k=${k} p=${a}/${b}`);
      }
    }
  });

  QUnit.test('expected values and variances match brute force', (assert) => {
    for (const s of [2, 4, 6, 8, 12]) {
      let max = 0;
      for (let x = 1; x <= s; x++) for (let y = 1; y <= s; y++) max += Math.max(x, y);
      assert.ok(Math.abs(asNumber(showFrac(_probability.expectedOfMax(s))) - max / (s * s)) < 1e-12, `max of two ${s}-sided dice`);
      let sum = 0;
      let squares = 0;
      for (let x = 1; x <= s; x++) {
        sum += x;
        squares += x * x;
      }
      assert.ok(Math.abs((squares / s - (sum / s) ** 2) - (s * s - 1) / 12) < 1e-12, `variance of a ${s}-sided die`);
    }
    for (const n of [2, 3]) {
      let total = 0;
      let totalSquares = 0;
      const rolls = 6 ** n;
      for (let r = 0; r < rolls; r++) {
        let sum = 0;
        for (let i = 0, rest = r; i < n; i++, rest = Math.floor(rest / 6)) sum += (rest % 6) + 1;
        total += sum;
        totalSquares += sum * sum;
      }
      assert.ok(Math.abs(totalSquares / rolls - (total / rolls) ** 2 - (35 * n) / 12) < 1e-9, `variance of ${n} dice`);
    }
    for (const p of [1 / 2, 1 / 3, 2 / 3, 1 / 5]) {
      let mean = 0;
      for (let k = 1; k < 5000; k++) mean += k * p * (1 - p) ** (k - 1);
      assert.ok(Math.abs(mean - 1 / p) < 1e-9, `waiting time for p=${p}`);
    }
    const g = getById('discrete.probability.variance');
    for (let seed = 0; seed < 60; seed++) {
      const p = produce(g, 'easy', seed);
      const { values, counts } = p.meta;
      const total = counts.reduce((x, y) => x + y, 0);
      const mean = values.reduce((x, v, i) => x + (v * counts[i]) / total, 0);
      const second = values.reduce((x, v, i) => x + (v * v * counts[i]) / total, 0);
      assert.ok(Math.abs(asNumber(p.answerDisplay) - (second - mean * mean)) < 1e-12);
    }
  });

  QUnit.test('independenceCheck is balanced and its counts are internally consistent', (assert) => {
    const g = getById('discrete.probability.independenceCheck');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      const answers = new Set();
      for (let seed = 0; seed < 80; seed++) {
        const p = produce(g, difficulty, seed);
        const { n, a, b, c } = p.meta;
        answers.add(p.answerDisplay);
        assert.ok(c >= Math.max(0, a + b - n) && c <= Math.min(a, b), `possible counts ${JSON.stringify(p.meta)}`);
        assert.equal(p.answerDisplay === 'Yes', c * n === a * b);
      }
      assert.deepEqual([...answers].sort(), ['No', 'Yes'], difficulty);
    }
  });

  QUnit.test('the probability lessons have hand-worked answers that are right', (assert) => {
    const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-12, `${x} vs ${y}`);
    near(6 / 36, 1 / 6);
    near(combinations(5, 2) / combinations(8, 2), 5 / 14);
    near(1 - 125 / 216, 91 / 216);
    near(12 / 30, 2 / 5);
    near(18 / (18 + 49), 18 / 67);
    near(980 * 0.05, 49);
    near((60 * 2) / (60 * 2 + 40 * 5), 3 / 8);
    near(1 / 3 + 1 / 4 - 1 / 12, 1 / 2);
    near(21 / 6, 7 / 2);
    near(7 / 2 - 4, -1 / 2);
    assert.equal(1 + 6 + 15 + 28 + 45 + 66, 161);
    near(91 / 6 - 49 / 4, 35 / 12);
    near(10 * (1 / 4) * (3 / 4), 15 / 8);
    assert.equal(combinations(5, 3) / 32, 5 / 16);
    near((6 * 25) / 1296, 25 / 216);
  });
});

QUnit.module('generators/discrete (recurrences)', () => {
  const countStrings = (alphabet, length, forbidden) => {
    let count = 0;
    for (let v = 0; v < alphabet ** length; v++) {
      const digits = v.toString(alphabet).padStart(length, '0');
      if (!digits.includes(forbidden)) count++;
    }
    return count;
  };

  QUnit.test('recurrence models match brute-force counts', (assert) => {
    const models = _recurrences.MODELS;
    const byPrompt = (text) => models.find((m) => m.prompt(6).includes(text));
    const stairs = (n, steps) => (n === 0 ? 1 : steps.reduce((total, s) => total + (n >= s ? stairs(n - s, steps) : 0), 0));
    for (let n = 1; n <= 12; n++) {
      assert.equal(_recurrences.modelTerms(byPrompt('1 or 2 steps'), n).at(-1), stairs(n, [1, 2]), `stairs 1,2 n=${n}`);
      assert.equal(_recurrences.modelTerms(byPrompt('1, 2 or 3 steps'), n).at(-1), stairs(n, [1, 2, 3]), `stairs 1,2,3 n=${n}`);
      assert.equal(_recurrences.modelTerms(byPrompt('dominoes'), n).at(-1), stairs(n, [1, 2]), `dominoes n=${n} (columns of 1 or 2)`);
      assert.equal(_recurrences.modelTerms(byPrompt('no two consecutive 0s?'), n).at(-1), countStrings(2, n, '00'), `bit strings n=${n}`);
      assert.equal(_recurrences.modelTerms(byPrompt('no three consecutive 0s'), n).at(-1), countStrings(2, n, '000'), `no 000 n=${n}`);
      assert.equal(_recurrences.modelTerms(byPrompt('ternary'), n).at(-1), countStrings(3, n, '00'), `ternary n=${n}`);
      assert.equal(_recurrences.modelTerms(byPrompt('Tower of Hanoi'), n).at(-1), 2 ** n - 1, `hanoi n=${n}`);
    }
    for (let n = 0; n <= 15; n++) assert.equal(_recurrences.modelTerms(byPrompt('lines divide'), n).at(-1), (n * (n + 1)) / 2 + 1, `regions n=${n}`);
  });

  QUnit.test('the first-order closed form agrees with iterating the recurrence', (assert) => {
    const g = getById('discrete.recurrences.solveFirstOrder');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      for (let seed = 0; seed < 80; seed++) {
        const { meta, answerDisplay } = produce(g, difficulty, seed);
        const value = meta.r === 1 ? meta.a0 + meta.c * meta.k : meta.r ** meta.k * (meta.a0 + meta.shift) - meta.shift;
        assert.equal(Number(answerDisplay), value, JSON.stringify(meta));
        assert.notEqual(meta.a0 + meta.shift, 0, 'the sequence is not constant');
      }
    }
  });

  QUnit.test('linear recurrence answers satisfy the recurrence they describe', (assert) => {
    const g = getById('discrete.recurrences.linearRecurrence');
    for (let seed = 0; seed < 150; seed++) {
      for (const difficulty of ['easy', 'medium', 'hard']) {
        const { meta, answerDisplay } = produce(g, difficulty, seed);
        const { kind, r1, r2, alpha, beta } = meta;
        if (kind === 'rootLarger') {
          assert.equal(Number(answerDisplay), Math.max(r1, r2));
        } else if (kind === 'coefficient') {
          const a = (n) => alpha * r1 ** n + beta * r2 ** n;
          for (let n = 2; n <= 8; n++) assert.equal(a(n), (r1 + r2) * a(n - 1) - r1 * r2 * a(n - 2), `n=${n}`);
          assert.equal(Number(answerDisplay), alpha);
        } else if (kind === 'repeated') {
          const a = (n) => (alpha + beta * n) * r1 ** n;
          for (let n = 2; n <= 8; n++) assert.equal(a(n), 2 * r1 * a(n - 1) - r1 * r1 * a(n - 2), `n=${n}`);
          assert.equal(Number(answerDisplay), beta);
        } else {
          const c = alpha * (1 - r1);
          assert.equal(alpha, r1 * alpha + c);
          assert.equal(Number(answerDisplay), alpha);
        }
      }
    }
  });

  QUnit.test('divide-and-conquer growth rates follow the master theorem', (assert) => {
    const g = getById('discrete.recurrences.divideAndConquer');
    let checked = 0;
    for (let seed = 0; seed < 200; seed++) {
      const { meta, answerDisplay } = produce(g, 'hard', seed);
      const { kind, a, b, c, d } = meta;
      const f = [1];
      for (let k = 1; k <= 40; k++) f.push(a * f[k - 1] + c * (b ** k) ** d);
      const ratio = f[40] / f[39];
      const limit = Math.max(a, b ** d);
      assert.ok(Math.abs(ratio - limit) / limit < 0.1, `ratio ${ratio} vs ${limit} for ${a},${b},${d}`);
      if (kind === 'masterCase') {
        assert.equal(Number(answerDisplay), a < b ** d ? 1 : a === b ** d ? 2 : 3);
        checked++;
      } else {
        assert.equal(b ** Number(answerDisplay), a);
        assert.ok(a > b ** d);
      }
    }
    assert.ok(checked > 40, 'both kinds were generated');
    const values = _recurrences.divideValues({ a: 2, b: 2, c: 1, d: 1, s: 0, k: 3 });
    assert.deepEqual(values, [0, 2, 8, 24]);
  });

  QUnit.test('polynomial products match brute-force counting of tuples', (assert) => {
    for (const [low, high] of [[0, 2], [0, 3], [1, 6]]) {
      for (let power = 1; power <= 4; power++) {
        const series = _recurrences.powerSeries(low, high, power, low * power + (high - low) * power);
        const counts = new Map();
        const walk = (left, total) => {
          if (left === 0) return counts.set(total, (counts.get(total) ?? 0) + 1);
          for (let e = low; e <= high; e++) walk(left - 1, total + e);
        };
        walk(power, 0);
        for (const [total, count] of counts) assert.equal(series[total], count, `(${low}..${high})^${power} x^${total}`);
      }
    }
    assert.deepEqual(_recurrences.powerSeries(0, 2, 2, 4), [1, 2, 3, 2, 1]);
    assert.equal(combinations(6, 2), _recurrences.powerSeries(0, 4, 3, 4)[4] > 0 ? 15 : 0);
  });

  QUnit.test('derangements and onto functions match enumeration', (assert) => {
    const permute = (items) => (items.length <= 1 ? [items] : items.flatMap((x, i) => permute([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])));
    for (let n = 1; n <= 7; n++) assert.equal(_recurrences.derangements(n), permute([...Array(n).keys()]).filter((p) => p.every((x, i) => x !== i)).length, `D${n}`);
    for (const [m, n] of [[3, 2], [4, 2], [4, 3], [5, 3], [5, 4], [6, 3], [7, 4]]) {
      let onto = 0;
      for (let v = 0; v < n ** m; v++) {
        const used = new Set();
        for (let i = 0, rest = v; i < m; i++, rest = Math.floor(rest / n)) used.add(rest % n);
        if (used.size === n) onto++;
      }
      assert.equal(_recurrences.ontoFunctions(m, n), onto, `${m} onto ${n}`);
    }
  });

  QUnit.test('a typed minus sign counts as a minus in integer answers', (assert) => {
    const g = getById('discrete.recurrences.solveFirstOrder');
    let sawNegative = false;
    for (let seed = 0; seed < 100 && !sawNegative; seed++) {
      const p = produce(g, 'hard', seed);
      if (p.answerDisplay.startsWith('-')) {
        sawNegative = true;
        assert.ok(p.checkAnswer(p.answerDisplay));
        assert.ok(p.checkAnswer(p.answerDisplay.replace('-', '−')));
      }
    }
    assert.ok(sawNegative);
  });

  QUnit.test('the recurrence lessons have hand-worked answers that are right', (assert) => {
    const stairs = _recurrences.modelTerms(_recurrences.MODELS[0], 5);
    assert.deepEqual(stairs, [1, 2, 3, 5, 8]);
    assert.equal(_recurrences.modelTerms(_recurrences.MODELS.find((m) => m.prompt(1).includes('Tower')), 4).at(-1), 15);
    assert.equal(_recurrences.modelTerms(_recurrences.MODELS.find((m) => m.prompt(1).includes('ternary')), 3).at(-1), 22);
    assert.equal(countStrings(3, 3, '00'), 22);
    assert.equal(countStrings(3, 2, '00'), 8);
    assert.equal(_recurrences.firstOrderValue({ r: 3, c: 4, a0: 2, k: 3 }), 106);
    assert.equal(4 * 27 - 2, 106);
    const a = (n) => 3 * 2 ** n - 2 * 3 ** n;
    assert.deepEqual([a(0), a(1), a(2)], [1, 0, 5 * a(1) - 6 * a(0)]);
    const b = (n) => (1 + 2 * n) * 3 ** n;
    assert.deepEqual([b(0), b(1), b(2)], [1, 9, 6 * b(1) - 9 * b(0)]);
    assert.deepEqual(_recurrences.divideValues({ a: 2, b: 2, c: 1, d: 1, s: 0, k: 3 }), [0, 2, 8, 24]);
    assert.equal(_recurrences.derangements(3), 2);
    assert.equal(_recurrences.derangements(4), 9);
    assert.equal(24 - 24 + 12 - 4 + 1, 9);
    assert.equal(_recurrences.ontoFunctions(4, 3), 36);
    assert.deepEqual(_recurrences.powerSeries(0, 2, 2, 4), [1, 2, 3, 2, 1]);
    assert.equal(combinations(6, 2), 15);
    assert.equal(_recurrences.powerSeries(1, 6, 2, 7)[7], 6);
  });
});

QUnit.module('generators/discrete (relations)', () => {
  const allPairs = (n) => Array.from({ length: n * n }, (_, i) => [Math.floor(i / n) + 1, (i % n) + 1]);
  const relationFromMask = (n, mask) => allPairs(n).filter((_, i) => mask & (1 << i));
  const direct = {
    reflexive: (n, r) => Array.from({ length: n }, (_, i) => i + 1).every((x) => r.some(([a, b]) => a === x && b === x)),
    irreflexive: (n, r) => r.every(([a, b]) => a !== b),
    symmetric: (n, r) => r.every(([a, b]) => r.some(([c, d]) => c === b && d === a)),
    antisymmetric: (n, r) => r.every(([a, b]) => a === b || !r.some(([c, d]) => c === b && d === a)),
    transitive: (n, r) => r.every(([a, b]) => r.every(([c, d]) => b !== c || r.some(([e, f]) => e === a && f === d))),
  };
  const properties = Object.keys(direct);

  QUnit.test('property tests agree with the textbook definitions on every relation over 3 elements', (assert) => {
    let mismatches = 0;
    for (let mask = 0; mask < 512; mask++) {
      const r = relationFromMask(3, mask);
      for (const property of properties) if (holdsProperty(property, 3, r) !== direct[property](3, r)) mismatches++;
    }
    assert.equal(mismatches, 0);
  });

  QUnit.test('generated yes/no answers match the definitions, and both answers occur', (assert) => {
    const g = getById('discrete.relations.relationProperties');
    for (const difficulty of ['easy', 'medium']) {
      const answers = new Set();
      for (let seed = 0; seed < 150; seed++) {
        const p = produce(g, difficulty, seed);
        const { kind, n, pairs, rule, property } = p.meta;
        if (kind === 'count') continue;
        const r = kind === 'listed' ? pairs : _relations.ruleRelation(rule);
        answers.add(p.answerDisplay);
        assert.equal(p.answerDisplay === 'Yes', direct[property](n, r), p.promptText);
      }
      assert.deepEqual([...answers].sort(), ['No', 'Yes'], difficulty);
    }
    for (let seed = 0; seed < 100; seed++) {
      const { meta, answerDisplay } = produce(g, 'hard', seed);
      const r = _relations.ruleRelation(meta.rule);
      assert.equal(Number(answerDisplay), properties.filter((property) => direct[property](6, r)).length);
    }
  });

  QUnit.test('transitive closure matches reachability, and closures are minimal', (assert) => {
    for (let mask = 0; mask < 512; mask++) {
      const r = relationFromMask(3, mask);
      const { closure } = _relations.transitiveClosureRounds(3, r);
      const reach = new Set(r.map(([a, b]) => `${a},${b}`));
      for (let k = 0; k < 3; k++) for (const a of [1, 2, 3]) for (const b of [1, 2, 3]) for (const c of [1, 2, 3]) if (reach.has(`${a},${b}`) && reach.has(`${b},${c}`)) reach.add(`${a},${c}`);
      assert.deepEqual(closure.map(([a, b]) => `${a},${b}`).sort(), [...reach].sort());
      assert.ok(holdsProperty('transitive', 3, closure));
    }
    for (let mask = 0; mask < 512; mask += 7) {
      const r = relationFromMask(3, mask);
      assert.ok(holdsProperty('reflexive', 3, _relations.reflexiveClosure(3, r)));
      assert.ok(holdsProperty('symmetric', 3, _relations.symmetricClosure(r)));
    }
    const g = getById('discrete.relations.closures');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      for (let seed = 0; seed < 60; seed++) {
        const { meta, answerDisplay, checkAnswer } = produce(g, difficulty, seed);
        assert.ok(checkAnswer(answerDisplay));
        if (meta.kind === 'transitiveCount') assert.equal(Number(answerDisplay), _relations.transitiveClosureRounds(meta.n, meta.pairs).closure.length);
      }
    }
  });

  QUnit.test('composition matches a direct search', (assert) => {
    for (let seed = 0; seed < 100; seed++) {
      const p = produce(getById('discrete.relations.composition'), 'easy', seed);
      const { r, s } = p.meta;
      const expected = new Set();
      for (const [a, b] of r) for (const [c, d] of s) if (b === c) expected.add(`${a},${d}`);
      assert.ok(p.checkAnswer(`{${[...expected].map((x) => `(${x})`).join(', ')}}`), p.promptText);
    }
    assert.deepEqual(compose([[1, 2], [2, 3]], [[2, 4], [3, 1]]), [[1, 4], [2, 1]]);
  });

  QUnit.test('counting formulas match enumeration of every relation on up to 4 elements', (assert) => {
    const tests = {
      total: () => true,
      reflexive: (n, r) => direct.reflexive(n, r),
      symmetric: (n, r) => direct.symmetric(n, r),
      antisymmetric: (n, r) => direct.antisymmetric(n, r),
      reflexiveSymmetric: (n, r) => direct.reflexive(n, r) && direct.symmetric(n, r),
      asymmetric: (n, r) => r.every(([a, b]) => !r.some(([c, d]) => c === b && d === a)),
    };
    for (const n of [1, 2, 3, 4]) {
      const counts = Object.fromEntries(Object.keys(tests).map((kind) => [kind, 0]));
      for (let mask = 0; mask < 2 ** (n * n); mask++) {
        const r = relationFromMask(n, mask);
        for (const [kind, test] of Object.entries(tests)) if (test(n, r)) counts[kind]++;
      }
      for (const kind of Object.keys(tests)) assert.equal(relationCount(kind, n), counts[kind], `${kind} n=${n}`);
    }
  });

  QUnit.test('Bell and Stirling numbers match counting partitions and equivalence relations', (assert) => {
    const countPartitions = (n) => {
      let count = 0;
      const grow = (i, maxLabel) => {
        if (i === n) return count++;
        for (let label = 0; label <= maxLabel + 1; label++) grow(i + 1, Math.max(maxLabel, label));
      };
      grow(0, -1);
      return count;
    };
    for (let n = 1; n <= 7; n++) assert.equal(bell(n), countPartitions(n), `B${n}`);
    for (const n of [1, 2, 3, 4]) {
      let count = 0;
      for (let mask = 0; mask < 2 ** (n * n); mask++) {
        const r = relationFromMask(n, mask);
        if (direct.reflexive(n, r) && direct.symmetric(n, r) && direct.transitive(n, r)) count++;
      }
      assert.equal(bell(n), count, `equivalence relations on ${n} elements`);
    }
    assert.deepEqual([1, 2, 3, 4, 5].map(bell), [1, 2, 5, 15, 52]);
    const g = getById('discrete.relations.equivalenceRelations');
    for (let seed = 0; seed < 80; seed++) {
      const { meta, answerDisplay } = produce(g, 'medium', seed);
      if (meta.kind === 'classSize') {
        let count = 0;
        for (let x = 1; x <= meta.size; x++) if (x % meta.m === meta.a % meta.m) count++;
        assert.equal(Number(answerDisplay), count);
      }
    }
  });

  QUnit.test('poset answers match independent searches', (assert) => {
    const divisors = (n) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
    for (const n of [12, 18, 24, 30, 36, 48, 60, 72, 84, 90]) {
      const ds = divisors(n);
      // Longest chain by depth-first search.
      const longest = (from) => 1 + Math.max(0, ...ds.filter((d) => d !== from && d % from === 0).map(longest));
      assert.equal(longestChainLength(n), longest(1), `chain in divisors of ${n}`);
      // Width by Dilworth-free brute force over antichain bitmasks, written differently from the generator.
      let width = 0;
      for (let mask = 1; mask < 2 ** ds.length; mask++) {
        const members = ds.filter((_, i) => (mask >> i) & 1);
        const ok = members.every((x, i) => members.slice(i + 1).every((y) => x % y !== 0 && y % x !== 0));
        if (ok) width = Math.max(width, members.length);
      }
      assert.equal(largestAntichainSize(n), width, `antichain in divisors of ${n}`);
      for (const a of ds) {
        const above = ds.filter((d) => d > a && d % a === 0);
        const covers = above.filter((d) => !above.some((e) => e !== d && d % e === 0));
        assert.equal(coverCount(n, a).length, covers.length, `covers of ${a} in ${n}`);
      }
      for (const a of ds) {
        for (const b of ds) {
          const upper = ds.filter((d) => d % a === 0 && d % b === 0);
          const lub = upper.find((u) => upper.every((v) => v % u === 0));
          assert.ok(lub !== undefined);
          const lower = ds.filter((d) => a % d === 0 && b % d === 0);
          const glb = lower.find((u) => lower.every((v) => u % v === 0));
          const g = getById('discrete.relations.partialOrders');
          assert.ok(lub === (a * b) / gcdOf(a, b) && glb === gcdOf(a, b), `bounds of ${a},${b} in ${n}`);
          void g;
        }
      }
    }
    assert.deepEqual(maximalElements([2, 3, 4, 6]), [4, 6]);
    assert.deepEqual(minimalElements([2, 3, 4, 6]), [2, 3]);
    const g = getById('discrete.relations.partialOrders');
    for (let seed = 0; seed < 100; seed++) {
      const { meta, answerDisplay } = produce(g, 'easy', seed);
      const { elements, mode } = meta;
      const expected = elements.filter((x) => elements.every((y) => y === x || (mode === 'maximal' ? y % x !== 0 : x % y !== 0))).length;
      assert.equal(Number(answerDisplay), expected);
    }
  });

  QUnit.test('the relation lessons have hand-worked answers that are right', (assert) => {
    assert.equal(holdsProperty('reflexive', 3, [[1, 1], [2, 2], [1, 2]]), false);
    assert.equal(holdsProperty('transitive', 3, [[1, 2], [2, 3]]), false);
    assert.equal(holdsProperty('transitive', 3, [[1, 2], [2, 3], [1, 3]]), true);
    const divisibility = _relations.ruleRelation(0);
    assert.deepEqual(properties.filter((p) => direct[p](6, divisibility)), ['reflexive', 'antisymmetric', 'transitive']);
    assert.equal(holdsProperty('symmetric', 3, [[1, 2], [2, 1], [2, 3]]), false);
    assert.equal(holdsProperty('antisymmetric', 3, [[1, 2], [2, 1], [2, 3]]), false);
    assert.deepEqual(_relations.reflexiveClosure(3, [[1, 2], [2, 3]]).length, 5);
    assert.deepEqual(_relations.symmetricClosure([[1, 2], [2, 3]]), [[1, 2], [2, 1], [2, 3], [3, 2]]);
    assert.equal(_relations.transitiveClosureRounds(3, [[1, 2], [2, 3]]).closure.length, 3);
    assert.equal(_relations.transitiveClosureRounds(4, [[1, 2], [2, 3], [3, 4]]).closure.length, 6);
    assert.equal(relationCount('symmetric', 3), 64);
    assert.equal(relationCount('antisymmetric', 3), 216);
    assert.equal(bell(3), 5);
    assert.equal(9 + 4 + 1, 14);
    assert.deepEqual(maximalElements([2, 3, 4, 6]), [4, 6]);
    assert.equal(longestChainLength(12), 4);
    assert.equal(largestAntichainSize(12), 2);
    assert.equal((4 * 6) / gcdOf(4, 6), 12);
    assert.equal(gcdOf(4, 6), 2);
  });
});
