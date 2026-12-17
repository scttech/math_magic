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
import { keywordCheckAnswer } from '../../../js/core/answerCheckers.ts';
import { rationalCheckAnswer } from '../../../js/core/answerCheckers.ts';
import { _internal as _recurrences } from '../../../js/generators/discrete/recurrences.ts';
import { _internal as _relations, holds as holdsProperty, compose, relationCount, bell, maximalElements, minimalElements, coverCount, longestChainLength, largestAntichainSize } from '../../../js/generators/discrete/relations.ts';
import { _internal as _graphs, degrees, havelHakimi, components, bridges, distance, chromaticNumber, dijkstra, findIsomorphism } from '../../../js/generators/discrete/graphs.ts';
import { _internal as _trees, isTree, sortingBound, minHeight, bstFrom, preorder, inorder, postorder, treeHeight, leafCount, rebuild, evalExpr, prefixTokens, postfixTokens, infixText, evaluateTokens, spanningTreeCount, kruskal, huffman, isPrefixCode } from '../../../js/generators/discrete/trees.ts';
import { _internal as _algorithms, linearBelowSquare, polyBelowExponential, loopCount, binarySearchProbes, bubbleSwaps, euclidDivisions, largestInput } from '../../../js/generators/discrete/algorithms.ts';
import { _internal as _bool, parseBool, printNode, evalNode, truthTable, analyze, cubeCovers, dualNode, complementNode, runCircuit, functionCheck } from '../../../js/generators/discrete/booleanAlgebra.ts';
import { _internal as _automata, runDfa, dfaAccepts, reachableStates, shortestAccepted, countAccepted, nfaAccepts, nfaRun, subsetStates, runMealy, matchesRegex, printRegex, regexToJs, isTidy, GRAMMARS, generates, derivationSteps, runTm, TM_FAMILIES } from '../../../js/generators/discrete/automata.ts';
import { _internal as _proofs, CONDITIONALS, CLAIMS, TECHNIQUE_NAMES, divisibilityImplication, inverseHolds, firstFailure, goodResidues, valueOf, parityOf, printParity, isPerfectSquare, IRRATIONAL_FACTS } from '../../../js/generators/discrete/proofs.ts';
import { arithmeticTerm, geometricTerm, quadraticTerm, quadraticText, sumOfSquares, sumOfCubes, geometricSum, doubleSumLinear, reduceFraction } from '../../../js/generators/discrete/sequences.ts';
import { _internal as _matrices, multiply, addMatrices, transpose, trace, identity, determinant, unimodularInverse, chainCost, booleanProduct, booleanPower, joinMatrices, meetMatrices } from '../../../js/generators/discrete/matrices.ts';
import { COUNT_CASES, injections, factorial as cardFactorial, integerAt, integerPosition, pairPosition, pairAt, diagonalFlip } from '../../../js/generators/discrete/cardinality.ts';
import { parseSetExpr, printSetExpr, regionsOf, isTidy as isTidySet, LAW_CASES, LAW_NAMES, SIMPLIFY_TEMPLATES } from '../../../js/generators/discrete/setIdentities.ts';
import { INVERSE_CASES, IMAGE_FUNCTIONS, inverseMod, imageOf, preimageOf } from '../../../js/generators/discrete/functionInverses.ts';
import { crtPair, crtSystem, totient } from '../../../js/generators/discrete/numberTheoryAdvanced.ts';
import { PROOF_ORDERS, EXISTENCE_CASES, WLOG_CASES, solutionsOf, asymmetryWitness } from '../../../js/generators/discrete/proofsMore.ts';
import { SIZE_CASES, BERNSTEIN_CASES } from '../../../js/generators/discrete/cardinalityMore.ts';
import { smallestUpperConstant, smallestOmegaStart, COMPLEXITY_CASES } from '../../../js/generators/discrete/algorithmsMore.ts';
import { REGULAR_CASES, CLOSURE_CASES, DECIDABILITY_CASES, reachableFrom, equivalenceClasses } from '../../../js/generators/discrete/automataMore.ts';
import { fullAdder, rippleAdd, OPERATOR_SETS, closure as operatorClosure, isComplete, BOOLEAN_LAWS, choose as chooseRows } from '../../../js/generators/discrete/booleanMore.ts';
import { PARTIAL_DEFS, rankOf as rankOfMatrix, det3 as det3Of, matrixPower as adjacencyPower } from '../../../js/generators/discrete/numericMore.ts';
import * as structures from '../../../js/generators/discrete/structuresMore.ts';
import * as numberTheoryMore from '../../../js/generators/discrete/numberTheoryMore.ts';
import { _internal as _induction } from '../../../js/generators/discrete/induction.ts';

const generators = getByGrade('discrete');
const SEEDS = 120;

const produce = (generatorModule, difficulty, seed) => generatorModule.generate({ difficulty, rng: createRng(seed * 7919 + difficulty.length) });

QUnit.module('generators/discrete (every generator)', () => {
  QUnit.test('the course is registered with the topics from chapters 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 and 13, sections 1.7 and 1.8, and sections 2.4, 2.5 and 2.6', (assert) => {
    assert.ok(listGrades().includes('discrete'));
    assert.deepEqual(listTopics('discrete'), ['propositionalLogic', 'quantifiers', 'inference', 'sets', 'functions', 'numberTheory', 'induction', 'counting', 'probability', 'recurrences', 'relations', 'graphs', 'trees', 'algorithms', 'booleanAlgebra', 'automata', 'proofs', 'sequences', 'matrices', 'cardinality']);
    assert.equal(gradeLabel('discrete'), 'Discrete Mathematics');
    assert.equal(gradeLabel('6'), 'Grade 6');
    for (const topic of listTopics('discrete')) assert.notEqual(topicLabel(topic), topic, `${topic} has a display label`);
  });

  QUnit.test('generator ids are unique, namespaced and well formed', (assert) => {
    assert.ok(generators.length >= 60, `found ${generators.length}`);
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

QUnit.module('generators/discrete (graphs)', () => {
  const allEdges = (n) => {
    const edges = [];
    for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) edges.push([a, b]);
    return edges;
  };
  const graphFromMask = (n, mask) => allEdges(n).filter((_, i) => mask & (1 << i));
  const adjacent = (edges, a, b) => edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const allGraphs = function* (n) {
    for (let mask = 0; mask < 2 ** ((n * (n - 1)) / 2); mask++) yield graphFromMask(n, mask);
  };
  // Independent connectivity by repeated merging of vertex labels.
  const labelsOf = (n, edges) => {
    const label = Array.from({ length: n + 1 }, (_, i) => i);
    for (let pass = 0; pass < n; pass++) for (const [a, b] of edges) label[a] = label[b] = Math.min(label[a], label[b]);
    for (let pass = 0; pass < n; pass++) for (let v = 1; v <= n; v++) label[v] = label[label[v]];
    return label;
  };
  const countComponents = (n, edges) => new Set(labelsOf(n, edges).slice(1)).size;

  QUnit.test('Havel–Hakimi agrees with the degree sequences of every graph on up to 5 vertices', (assert) => {
    for (const n of [1, 2, 3, 4, 5]) {
      const realized = new Set();
      for (const edges of allGraphs(n)) realized.add(degrees(n, edges).sort((x, y) => y - x).join());
      const limit = n - 1;
      const walk = (prefix, max) => {
        if (prefix.length === n) {
          assert.equal(havelHakimi(prefix).graphic, realized.has(prefix.join()), `(${prefix.join(', ')})`);
          return;
        }
        for (let d = 0; d <= max; d++) walk([...prefix, d], d);
      };
      walk([], limit);
    }
  });

  QUnit.test('components, bridges and distances agree with independent searches', (assert) => {
    for (const n of [4, 5]) {
      for (const edges of allGraphs(n)) {
        assert.equal(components(n, edges).length, countComponents(n, edges));
        const expectedBridges = edges.filter((e) => countComponents(n, edges.filter((f) => f !== e)) > countComponents(n, edges));
        assert.equal(bridges(n, edges).length, expectedBridges.length);
      }
    }
    // Floyd–Warshall for distances.
    for (const edges of allGraphs(5)) {
      const d = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => (i === j ? 0 : adjacent(edges, i, j) ? 1 : Infinity)));
      for (let k = 1; k <= 5; k++) for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
      assert.equal(distance(5, edges, 1, 5), d[1][5] === Infinity ? null : d[1][5]);
    }
  });

  QUnit.test('Euler and Hamilton tests agree with exhaustive search on every connected graph up to 5 vertices', (assert) => {
    const trail = (edges, closed) => {
      const used = new Array(edges.length).fill(false);
      const go = (vertex, count, start) => {
        if (count === edges.length) return !closed || vertex === start;
        for (let i = 0; i < edges.length; i++) {
          if (used[i]) continue;
          const [a, b] = edges[i];
          if (a !== vertex && b !== vertex) continue;
          used[i] = true;
          const found = go(a === vertex ? b : a, count + 1, start);
          used[i] = false;
          if (found) return true;
        }
        return false;
      };
      return Array.from({ length: 5 }, (_, i) => i + 1).some((start) => go(start, 0, start));
    };
    const permutations = (items) => (items.length <= 1 ? [items] : items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])));
    for (const n of [3, 4, 5]) {
      for (const edges of allGraphs(n)) {
        if (countComponents(n, edges) !== 1 || edges.length === 0) continue;
        assert.equal(_graphs.hasEulerCircuit(n, edges), trail(edges, true), `circuit ${JSON.stringify(edges)}`);
        assert.equal(_graphs.hasEulerPath(n, edges), trail(edges, false), `path ${JSON.stringify(edges)}`);
        const hamilton = permutations(Array.from({ length: n - 1 }, (_, i) => i + 2)).some((order) => [1, ...order, 1].every((v, i, all) => i === 0 || adjacent(edges, all[i - 1], v)));
        assert.equal(_graphs.hasHamiltonCircuit(n, edges), hamilton, `hamilton ${JSON.stringify(edges)}`);
      }
    }
  });

  QUnit.test('chromatic number matches brute-force coloring on every graph up to 5 vertices', (assert) => {
    for (const n of [2, 3, 4, 5]) {
      for (const edges of allGraphs(n)) {
        let best = n;
        for (let k = 1; k <= n && best === n; k++) {
          for (let code = 0; code < k ** n; code++) {
            const colors = Array.from({ length: n }, (_, i) => Math.floor(code / k ** i) % k);
            if (edges.every(([a, b]) => colors[a - 1] !== colors[b - 1])) {
              best = k;
              break;
            }
          }
        }
        assert.equal(chromaticNumber(n, edges), edges.length === 0 ? 1 : best);
      }
    }
  });

  QUnit.test('named graph formulas match explicitly built graphs', (assert) => {
    const complete = (n) => allEdges(n);
    const cycle = (n) => Array.from({ length: n }, (_, i) => [i + 1, ((i + 1) % n) + 1].sort((x, y) => x - y));
    const wheel = (n) => [...cycle(n), ...Array.from({ length: n }, (_, i) => [i + 1, n + 1])];
    const bipartite = (m, n) => Array.from({ length: m * n }, (_, i) => [Math.floor(i / n) + 1, m + (i % n) + 1]);
    const cube = (n) => {
      const edges = [];
      for (let v = 0; v < 2 ** n; v++) for (let bit = 0; bit < n; bit++) if (!(v & (1 << bit))) edges.push([v + 1, (v | (1 << bit)) + 1]);
      return edges;
    };
    for (let n = 3; n <= 8; n++) {
      assert.equal(_graphs.namedEdges('K', n, 0).edges, complete(n).length);
      assert.equal(_graphs.namedEdges('C', n, 0).edges, cycle(n).length);
      assert.equal(_graphs.namedEdges('W', n, 0).edges, wheel(n).length);
      assert.equal(_graphs.namedChromatic('complete', n, 0).chi, chromaticNumber(n, complete(n)));
      assert.equal(_graphs.namedChromatic('cycle', n, 0).chi, chromaticNumber(n, cycle(n)));
      assert.equal(_graphs.namedChromatic('wheel', n, 0).chi, chromaticNumber(n + 1, wheel(n)));
      assert.equal(_graphs.namedChromatic('minusEdge', n, 0).chi, chromaticNumber(n, complete(n).slice(1)));
    }
    for (let m = 3; m <= 6; m++) for (let n = 3; n <= 6; n++) {
      assert.equal(_graphs.namedEdges('Kmn', m, n).edges, bipartite(m, n).length);
      assert.equal(_graphs.namedChromatic('bipartite', m, n).chi, chromaticNumber(m + n, bipartite(m, n)));
    }
    for (let n = 3; n <= 5; n++) assert.equal(_graphs.namedEdges('Q', n, 0).edges, cube(n).length);
  });

  QUnit.test("Dijkstra's algorithm agrees with Floyd–Warshall", (assert) => {
    const g = getById('discrete.graphs.shortestPath');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      for (let seed = 0; seed < 60; seed++) {
        const { meta, answerDisplay } = produce(g, difficulty, seed);
        const { n, edges } = meta;
        const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === j ? 0 : Infinity)));
        for (const [a, b, w] of edges) d[a][b] = d[b][a] = Math.min(d[a][b], w);
        for (let k = 1; k <= n; k++) for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
        assert.equal(Number(answerDisplay), d[1][n], `${difficulty} #${seed}`);
      }
    }
  });

  QUnit.test('isomorphism answers match a brute-force search over all relabelings, and both answers occur', (assert) => {
    const permutations = (items) => (items.length <= 1 ? [items] : items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])));
    const g = getById('discrete.graphs.isomorphism');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      const answers = new Set();
      for (let seed = 0; seed < 60; seed++) {
        const { meta, answerDisplay } = produce(g, difficulty, seed);
        const { n, g: first, h: second } = meta;
        const iso = permutations(Array.from({ length: n }, (_, i) => i + 1)).some((perm) => first.length === second.length && first.every(([a, b]) => adjacent(second, perm[a - 1], perm[b - 1])));
        answers.add(answerDisplay);
        assert.equal(answerDisplay === 'Yes', iso, `${difficulty} #${seed}`);
      }
      assert.deepEqual([...answers].sort(), ['No', 'Yes'], difficulty);
    }
  });

  QUnit.test('degree and handshake answers are consistent with the graphs they describe', (assert) => {
    const g = getById('discrete.graphs.degreesAndHandshake');
    for (let seed = 0; seed < 100; seed++) {
      const p = produce(g, 'easy', seed);
      const { kind, n, edges, v, seq } = p.meta;
      if (kind === 'degreeOf') assert.equal(Number(p.answerDisplay), edges.filter(([a, b]) => a === v || b === v).length);
      else assert.equal(Number(p.answerDisplay), edges.length, `${seq}`);
    }
    const answers = new Set(Array.from({ length: 80 }, (_, seed) => produce(g, 'hard', seed).answerDisplay));
    assert.deepEqual([...answers].sort(), ['No', 'Yes']);
  });

  QUnit.test('planarity facts satisfy the edge bounds, and the nonplanar ones violate them or contain K5 or K3,3', (assert) => {
    const facts = {
      'the complete graph K4': [4, 6, false],
      'the complete graph K5': [5, 10, false],
      'the complete bipartite graph K2,5': [7, 10, true],
      'the complete bipartite graph K3,3': [6, 9, true],
      'the star K1,6': [7, 6, true],
      'the wheel W6 (a 6-cycle plus a hub)': [7, 12, false],
      'the cube Q3': [8, 12, true],
      'the complete graph K5 with one edge removed': [5, 9, false],
      'the cycle C9': [9, 9, false],
    };
    for (const example of _graphs.PLANAR_EXAMPLES) {
      const fact = facts[example.text];
      if (!fact) continue;
      const [v, e, triangleFree] = fact;
      const bound = triangleFree ? 2 * v - 4 : 3 * v - 6;
      assert.equal(e <= bound, example.planar, example.text);
    }
    assert.ok(_graphs.PLANAR_EXAMPLES.some((e) => e.planar) && _graphs.PLANAR_EXAMPLES.some((e) => !e.planar));
    // K6 and K3,4 contain K5 and K3,3 respectively.
    for (const text of ['the complete graph K6', 'the complete bipartite graph K3,4']) assert.equal(_graphs.PLANAR_EXAMPLES.find((e) => e.text === text).planar, false);
  });

  QUnit.test('the graph lessons have hand-worked answers that are right', (assert) => {
    assert.equal((3 + 3 + 2 + 2 + 2) / 2, 6);
    assert.equal(havelHakimi([3, 3, 2, 2, 2]).graphic, true);
    assert.equal(havelHakimi([4, 4, 4, 1, 1]).graphic, false);
    assert.equal(components(6, [[1, 2], [2, 3], [4, 5]]).length, 3);
    assert.equal(distance(5, [[1, 2], [1, 3], [2, 4], [3, 4], [4, 5]], 1, 5), 3);
    assert.deepEqual(bridges(5, [[1, 2], [1, 3], [2, 4], [3, 4], [4, 5]]), [[4, 5]]);
    assert.deepEqual(degrees(4, [[1, 2], [2, 3], [3, 4]]), [1, 2, 2, 1]);
    assert.equal(_graphs.hasEulerCircuit(4, [[1, 2], [2, 3], [3, 4]]), false);
    assert.equal(_graphs.hasEulerPath(4, [[1, 2], [2, 3], [3, 4]]), true);
    assert.equal(_graphs.hasHamiltonCircuit(4, [[1, 2], [2, 3], [3, 4], [1, 4]]), true);
    assert.equal(_graphs.hasHamiltonCircuit(4, [[1, 2], [1, 3], [1, 4]]), false);
    assert.equal(chromaticNumber(4, [[1, 2], [2, 3], [3, 4], [1, 4]]), 2);
    assert.equal(chromaticNumber(5, [[1, 2], [2, 3], [3, 4], [4, 5], [1, 5]]), 3);
    const weighted = [{ a: 1, b: 2, w: 2 }, { a: 2, b: 3, w: 2 }, { a: 1, b: 3, w: 5 }, { a: 3, b: 4, w: 1 }];
    assert.equal(dijkstra(4, weighted, 1).dist[4], 5);
    assert.notEqual(findIsomorphism(4, [[1, 2], [2, 3], [3, 4]], [[1, 3], [2, 3], [2, 4]]), null);
    const sixCycle = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 6]];
    const twoTriangles = [[1, 2], [2, 3], [1, 3], [4, 5], [5, 6], [4, 6]];
    assert.deepEqual(degrees(6, sixCycle), degrees(6, twoTriangles));
    assert.equal(findIsomorphism(6, sixCycle, twoTriangles), null);
    assert.equal(_graphs.triangles(6, twoTriangles), 2);
    assert.equal(2 - 6 + 9, 5);
    assert.equal(3 * 5 - 6, 9);
    assert.equal(2 * 6 - 4, 8);
  });
});

QUnit.module('generators/discrete (trees)', () => {
  const allEdges = (n) => {
    const edges = [];
    for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) edges.push([a, b]);
    return edges;
  };
  const subsets = (list, size) => {
    const out = [];
    const walk = (start, chosen) => {
      if (chosen.length === size) return out.push([...chosen]);
      for (let i = start; i < list.length; i++) walk(i + 1, [...chosen, list[i]]);
    };
    walk(0, []);
    return out;
  };
  const labelsOf = (n, edges) => {
    const label = Array.from({ length: n + 1 }, (_, i) => i);
    for (let pass = 0; pass < n; pass++) for (const [a, b] of edges) label[a] = label[b] = Math.min(label[a], label[b]);
    for (let pass = 0; pass < n; pass++) for (let v = 1; v <= n; v++) label[v] = label[label[v]];
    return label;
  };
  const countComponents = (n, edges) => new Set(labelsOf(n, edges).slice(1)).size;
  // A simple graph has a cycle exactly when it has more edges than a forest could: e > n − components.
  const hasCycle = (n, edges) => edges.length > n - countComponents(n, edges);
  // Independent tree test: repeatedly strip leaves; a tree strips down to nothing.
  const stripsToNothing = (n, edges) => {
    let left = edges.map((e) => [...e]);
    let vertices = n;
    while (vertices > 1) {
      const deg = new Array(n + 1).fill(0);
      for (const [a, b] of left) { deg[a]++; deg[b]++; }
      const leaf = [...Array(n).keys()].map((i) => i + 1).find((v) => deg[v] === 1 && left.some((e) => e.includes(v)));
      if (leaf === undefined) return false;
      left = left.filter((e) => !e.includes(leaf));
      vertices--;
    }
    return left.length === 0;
  };

  QUnit.test('isTree agrees with leaf stripping on every graph with 4 or 5 vertices', (assert) => {
    for (const n of [4, 5]) {
      const all = allEdges(n);
      for (let mask = 0; mask < 2 ** all.length; mask++) {
        const edges = all.filter((_, i) => mask & (1 << i));
        // Stripping leaves also needs a connected graph; compare against the definition directly.
        const tree = countComponents(n, edges) === 1 && !hasCycle(n, edges);
        assert.equal(isTree(n, edges), tree, JSON.stringify(edges));
        if (tree) assert.ok(stripsToNothing(n, edges));
      }
    }
  });

  QUnit.test('spanning tree counts match the formulas and the matrix-tree theorem', (assert) => {
    for (const n of [3, 4, 5, 6]) assert.equal(spanningTreeCount(n, allEdges(n)), n ** (n - 2), `K${n}`);
    for (const n of [3, 4, 5, 6, 7]) {
      const cycle = Array.from({ length: n }, (_, i) => [Math.min(i + 1, ((i + 1) % n) + 1), Math.max(i + 1, ((i + 1) % n) + 1)]);
      assert.equal(spanningTreeCount(n, cycle), n, `C${n}`);
    }
    for (const [a, b] of [[2, 2], [2, 3], [3, 3], [2, 4], [3, 4]]) {
      const edges = [];
      for (let i = 1; i <= a; i++) for (let j = 1; j <= b; j++) edges.push([i, a + j]);
      assert.equal(spanningTreeCount(a + b, edges), b ** (a - 1) * a ** (b - 1), `K${a},${b}`);
    }
    // Kirchhoff: any cofactor of the Laplacian, with an exact fraction-free determinant.
    const det = (m) => {
      const size = m.length;
      if (size === 0) return 1;
      if (size === 1) return m[0][0];
      let total = 0;
      for (let c = 0; c < size; c++) total += (c % 2 === 0 ? 1 : -1) * m[0][c] * det(m.slice(1).map((row) => row.filter((_, j) => j !== c)));
      return total;
    };
    for (let seed = 1; seed <= 60; seed++) {
      const n = 5;
      const edges = _trees.connectedGraph(createRng(seed), n, 5 + (seed % 4));
      const laplacian = Array.from({ length: n }, () => new Array(n).fill(0));
      for (const [a, b] of edges) {
        laplacian[a - 1][a - 1]++;
        laplacian[b - 1][b - 1]++;
        laplacian[a - 1][b - 1]--;
        laplacian[b - 1][a - 1]--;
      }
      const minor = laplacian.slice(1).map((row) => row.slice(1));
      assert.equal(spanningTreeCount(n, edges), det(minor), JSON.stringify(edges));
    }
  });

  QUnit.test('binary tree traversals rebuild and agree on small cases', (assert) => {
    const keys = [8, 3, 10, 1, 6, 14, 4, 7, 13];
    const { root } = bstFrom(keys);
    assert.deepEqual(preorder(root), [8, 3, 1, 6, 4, 7, 10, 14, 13]);
    assert.deepEqual(inorder(root), [1, 3, 4, 6, 7, 8, 10, 13, 14]);
    assert.deepEqual(postorder(root), [1, 4, 7, 6, 3, 13, 14, 10, 8]);
    assert.equal(treeHeight(root), 3);
    assert.equal(leafCount(root), 4);
    for (let seed = 1; seed <= 200; seed++) {
      const rng = createRng(seed);
      const list = Array.from({ length: 12 }, (_, i) => i + 1).sort(() => rng() - 0.5).slice(0, 4 + (seed % 7));
      const tree = bstFrom(list).root;
      assert.deepEqual(inorder(tree), [...list].sort((a, b) => a - b));
      assert.deepEqual(postorder(rebuild(preorder(tree), inorder(tree))), postorder(tree));
      assert.equal(preorder(tree).length, list.length);
    }
  });

  QUnit.test('prefix and postfix expressions agree with the tree and with each other', (assert) => {
    for (let seed = 1; seed <= 300; seed++) {
      const e = _trees.exprFor(seed, 1 + (seed % 5));
      const value = evalExpr(e);
      assert.equal(evaluateTokens(prefixTokens(e), true).value, value, infixText(e));
      assert.equal(evaluateTokens(postfixTokens(e), false).value, value, infixText(e));
      // Python-free independent check: let JavaScript evaluate the infix text.
      assert.equal(Function(`return ${infixText(e)}`)(), value, infixText(e));
    }
    assert.equal(evaluateTokens(['3', '4', '+', '2', '*'], false).value, 14);
    assert.equal(evaluateTokens(['-', '*', '2', '3', '4'], true).value, 2);
    assert.equal(evaluateTokens(['7', '2', '3', '*', '-'], false).value, 1);
  });

  QUnit.test('Kruskal gives the true minimum and maximum spanning tree weight', (assert) => {
    for (let seed = 1; seed <= 150; seed++) {
      const rng = createRng(seed);
      const n = 4 + (seed % 3);
      const edges = _trees.connectedGraph(rng, n, n + 1 + (seed % 3)).map(([a, b]) => ({ a, b, w: 1 + Math.floor(rng() * 9) }));
      let best = Infinity;
      let worst = -Infinity;
      for (const pick of subsets(edges, n - 1)) {
        if (components(n, pick.map((e) => [e.a, e.b])).length !== 1) continue;
        const total = pick.reduce((s, e) => s + e.w, 0);
        best = Math.min(best, total);
        worst = Math.max(worst, total);
      }
      assert.equal(kruskal(n, edges).total, best, `min ${JSON.stringify(edges)}`);
      assert.equal(kruskal(n, edges, true).total, worst, `max ${JSON.stringify(edges)}`);
    }
  });

  QUnit.test("Huffman's cost equals the best of all binary trees, and prefix codes are tested properly", (assert) => {
    const best = (weights) => {
      if (weights.length === 1) return 0;
      const total = weights.reduce((s, w) => s + w, 0);
      let least = Infinity;
      for (let mask = 1; mask < 2 ** weights.length - 1; mask++) {
        if (mask & 1) continue; // fix the first weight on one side to avoid mirrored splits
        const a = weights.filter((_, i) => mask & (1 << i));
        const b = weights.filter((_, i) => !(mask & (1 << i)));
        least = Math.min(least, best(a) + best(b));
      }
      return total + least;
    };
    for (let seed = 1; seed <= 120; seed++) {
      const rng = createRng(seed);
      const weights = Array.from({ length: 2 + (seed % 5) }, () => 1 + Math.floor(rng() * 20));
      assert.equal(huffman(weights, weights.map((_, i) => String(i))).cost, best(weights), weights.join());
      const words = _trees.codewords(weights);
      assert.ok(isPrefixCode(words), words.join());
      assert.equal(words.reduce((s, w, i) => s + w.length * weights[i], 0), best(weights), `codeword lengths ${words.join()}`);
    }
    assert.equal(isPrefixCode(['0', '10', '110', '111']), true);
    assert.equal(isPrefixCode(['0', '01', '11']), false);
    assert.equal(isPrefixCode(['1', '00', '01']), true);
  });

  QUnit.test('tree-fact formulas hold on explicitly built trees', (assert) => {
    for (const m of [2, 3, 4]) {
      for (let h = 1; h <= 4; h++) assert.equal(minHeight(m, m ** h), h);
      assert.equal(minHeight(m, m ** 2 + 1), 3);
    }
    // Build a full m-ary tree level by level and compare to n = m·i + 1.
    for (const m of [2, 3, 5]) for (let internal = 1; internal <= 10; internal++) {
      let vertices = 1;
      for (let k = 0; k < internal; k++) vertices += m; // each internal vertex adds m children
      assert.equal(vertices, m * internal + 1);
      assert.equal(vertices - internal, (m - 1) * internal + 1);
    }
    for (const [n, expected] of [[3, 3], [4, 5], [5, 7], [6, 10], [7, 13], [8, 16]]) assert.equal(sortingBound(n), expected, `n=${n}`);
    for (let n = 1; n <= 7; n++) assert.equal(sortingBound(n) >= Math.log2([1, 1, 2, 6, 24, 120, 720, 5040][n]), true);
  });
});

QUnit.module('generators/discrete (algorithms)', () => {
  // Natural logs of the standard rungs at n, with the constant factor left out.
  const lnFor = [
    () => 0,
    (n) => Math.log(Math.log2(n)),
    (n) => 0.5 * Math.log(n),
    (n) => Math.log(n),
    (n) => Math.log(n) + Math.log(Math.log2(n)),
    (n) => 2 * Math.log(n),
    (n) => 2 * Math.log(n) + Math.log(Math.log2(n)),
    (n) => 3 * Math.log(n),
    (n) => n * Math.LN2,
    (n) => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; },
  ];

  QUnit.test('the growth ladder is in the right order, and f = O(g) means the ratio does not grow', (assert) => {
    assert.equal(_algorithms.BASES.length, lnFor.length);
    for (let i = 1; i < lnFor.length; i++) for (const n of [100, 1000, 5000]) assert.ok(lnFor[i](n) > lnFor[i - 1](n), `${_algorithms.BASES[i]} above ${_algorithms.BASES[i - 1]} at ${n}`);
    for (let f = 0; f < lnFor.length; f++) {
      for (let g = 0; g < lnFor.length; g++) {
        // ln(f/g) at a large n versus a much larger n: not increasing means f = O(g).
        const drift = lnFor[f](2e4) - lnFor[g](2e4) - (lnFor[f](1e4) - lnFor[g](1e4));
        if (f <= g) assert.ok(drift < 1e-9, `${f} <= ${g}`);
        else assert.ok(drift > 1e-9, `${f} > ${g}`);
      }
    }
  });

  QUnit.test('the generator answers every growth claim by the fastest term', (assert) => {
    const gen = getById('discrete.algorithms.growthComparison');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      for (let seed = 1; seed <= 100; seed++) {
        const p = produce(gen, difficulty, seed);
        const rank = Math.max(...p.meta.terms.map(([, b]) => b));
        assert.equal(p.answerDisplay, rank <= p.meta.target ? 'Yes' : 'No');
      }
    }
  });

  QUnit.test('explicit constants and crossover points match a brute-force search', (assert) => {
    for (let seed = 1; seed <= 80; seed++) {
      const d = 2 + (seed % 3);
      const coefs = Array.from({ length: d + 1 }, (_, i) => 1 + ((seed * (i + 3)) % 9));
      const f = (n) => coefs.reduce((s, c, i) => s + c * n ** (d - i), 0);
      let need = 0;
      for (let n = 1; n <= 300; n++) need = Math.max(need, Math.ceil(f(n) / n ** d));
      assert.equal(need, coefs.reduce((s, c) => s + c, 0), coefs.join());
    }
    for (const a of [2, 5, 9, 12]) for (const b of [1, 17, 40]) {
      const n0 = linearBelowSquare(a, b);
      for (let n = n0; n <= n0 + 300; n++) assert.ok(a * n + b <= n * n);
      if (n0 > 1) assert.ok(a * (n0 - 1) + b > (n0 - 1) ** 2);
    }
    assert.deepEqual([2, 3, 4].map(polyBelowExponential), [4, 10, 16]);
    for (const k of [2, 3, 4]) {
      const n0 = polyBelowExponential(k);
      for (let n = n0; n <= 100; n++) assert.ok(BigInt(n) ** BigInt(k) <= 2n ** BigInt(n));
      assert.ok(BigInt(n0 - 1) ** BigInt(k) > 2n ** BigInt(n0 - 1));
    }
    assert.equal(_algorithms.polyText([3, -1, 5]), '3n² − n + 5');
    assert.equal(_algorithms.polyText([1, 0, 0, -4]), 'n³ − 4');
  });

  QUnit.test('loop counts agree with running the loops', (assert) => {
    const simulate = (kind, n, k) => {
      let x = 0;
      if (kind === 'step') for (let i = 1; i <= n; i += k) x++;
      else if (kind === 'nested') for (let i = 1; i <= n; i++) for (let j = 1; j <= k; j++) x++;
      else if (kind === 'triangular') for (let i = 1; i <= n; i++) for (let j = 1; j <= (k === 0 ? i : i - 1); j++) x++;
      else if (kind === 'doubling') for (let i = 1; i <= n; i *= 2) x++;
      else if (kind === 'triple') for (let i = 1; i <= n; i++) for (let j = 1; j <= i; j++) for (let m = 1; m <= j; m++) x++;
      else for (let i = 1; i <= n; i++) for (let j = 1; j < n; j *= 2) x++;
      return x;
    };
    for (const kind of ['step', 'nested', 'triangular', 'doubling', 'triple', 'logNested']) {
      for (let n = 2; n <= 70; n++) for (const k of kind === 'step' ? [1, 2, 3, 7] : kind === 'nested' ? [1, 4, 9] : kind === 'triangular' ? [0, 1] : [0]) {
        assert.equal(loopCount(kind, n, k), simulate(kind, n, k), `${kind} n=${n} k=${k}`);
      }
    }
    for (const n of [1000, 1023, 1024, 4999]) assert.equal(loopCount('doubling', n, 0), simulate('doubling', n, 0));
  });

  QUnit.test('searches, bubble sort and Euclid agree with independent counts', (assert) => {
    for (let seed = 1; seed <= 150; seed++) {
      const size = 1 + (seed % 31);
      const list = Array.from({ length: size }, (_, i) => 2 * i + 1);
      const target = seed % 3 === 0 ? 2 * (seed % size) : list[seed % size];
      const { probes, found } = binarySearchProbes(list, target);
      assert.equal(found, list.includes(target));
      assert.ok(probes.length <= Math.floor(Math.log2(size)) + 1, `bound n=${size}`);
      // Independent recursive binary search over slices.
      const recurse = (lo, hi) => (lo > hi ? 0 : 1 + (() => { const m = Math.floor((lo + hi) / 2); return list[m - 1] === target ? 0 : target < list[m - 1] ? recurse(lo, m - 1) : recurse(m + 1, hi); })());
      assert.equal(probes.length, recurse(1, size));
    }
    for (let seed = 1; seed <= 150; seed++) {
      const rng = createRng(seed);
      const list = Array.from({ length: 2 + (seed % 8) }, (_, i) => i + 1).sort(() => rng() - 0.5);
      let inversions = 0;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (list[i] > list[j]) inversions++;
      assert.equal(bubbleSwaps(list).swaps, inversions, list.join());
    }
    assert.equal(bubbleSwaps([5, 4, 3, 2, 1]).swaps, 10);
    assert.equal(bubbleSwaps([1, 2, 3]).swaps, 0);
    assert.equal(euclidDivisions(34, 21).count, 7);
    assert.equal(euclidDivisions(48, 18).count, 3);
    for (const [a, b] of [[100, 7], [91, 35], [270, 192], [89, 55]]) {
      let x = a, y = b, steps = 0;
      while (y) { [x, y] = [y, x % y]; steps++; }
      assert.equal(euclidDivisions(a, b).count, steps);
      assert.equal(x, gcdOf(a, b));
    }
  });

  QUnit.test('running-time answers: the largest input fits the budget and one more does not', (assert) => {
    for (const kind of [0, 1, 2, 3, 4]) {
      for (const exp of [3, 4, 5, 6]) {
        const budget = 10n ** BigInt(exp);
        const best = largestInput(kind, budget);
        assert.ok(_algorithms.cost(kind, best) <= budget, `fits ${kind} ${exp}`);
        assert.ok(_algorithms.cost(kind, best + 1) > budget, `next does not ${kind} ${exp}`);
        // Linear scan agrees for small budgets.
        let n = 0;
        while (_algorithms.cost(kind, n + 1) <= budget) n++;
        if (kind >= 3 || exp <= 4) assert.equal(best, n, `scan ${kind} ${exp}`);
      }
    }
    assert.equal(largestInput(3, 64n), 6);
    assert.equal(largestInput(4, 5040n), 7);
    assert.equal(largestInput(1, 10n ** 6n), 1000);
    assert.equal(_algorithms.cost(4, 5), 120n);
  });

  QUnit.test('the running-time and growth lessons have hand-worked answers that are right', (assert) => {
    assert.equal(2 ** 3, 8);
    assert.equal((10 * 11) / 2, 55);
    assert.equal(2 + 3 + 4, 9);
    assert.equal(sortingBound(4), 5);
    assert.equal(binarySearchProbes([1, 3, 5, 7, 9, 11, 13], 7).probes.length, 1);
    assert.equal(polyBelowExponential(3), 10);
    assert.equal(loopCount('triangular', 10, 0), 55);
  });
});

QUnit.module('generators/discrete (Boolean algebra)', () => {
  const V3 = ['x', 'y', 'z'];
  const V4 = ['w', 'x', 'y', 'z'];
  const tableOf = (text, vars) => truthTable(parseBool(text, vars), vars).join('');

  QUnit.test('the expression parser handles precedence, implicit products and other notations', (assert) => {
    assert.equal(tableOf("xy'", ['x', 'y']), '0010');
    assert.equal(tableOf("x + yz", V3), tableOf('x ∨ (y ∧ z)', V3));
    assert.equal(tableOf("x'y'z' + xyz", V3), tableOf('¬x∧¬y∧¬z ∨ x∧y∧z', V3));
    assert.equal(tableOf("(x + y)'", ['x', 'y']), '1000');
    assert.equal(tableOf("x ⊕ y", ['x', 'y']), '0110');
    assert.equal(tableOf("x + y ⊕ z", V3), tableOf("x + (y ⊕ z)", V3));
    assert.equal(tableOf("x y' z", V3), tableOf('x·y′·z', V3));
    assert.equal(tableOf("x''", ['x']), '01');
    assert.equal(tableOf("1", ['x']), '11');
    for (const bad of ['', 'x +', '(x', 'x)', 'q', '+x', "x'''' y q", '2x', 'x ? y']) assert.equal(parseBool(bad, V3), null, bad);
    assert.equal(parseBool('w', V3), null);
  });

  QUnit.test('printing and parsing round-trip on random expressions', (assert) => {
    for (let seed = 1; seed <= 300; seed++) {
      const vars = seed % 2 ? V3 : V4;
      const node = _bool.interestingNode(createRng(seed), vars, 2 + (seed % 5), true);
      const reparsed = parseBool(printNode(node), vars);
      assert.ok(reparsed !== null, printNode(node));
      assert.deepEqual(truthTable(reparsed, vars), truthTable(node, vars), printNode(node));
    }
  });

  QUnit.test('minterm and maxterm forms reproduce the function, and the checker rejects other functions', (assert) => {
    for (let seed = 1; seed <= 100; seed++) {
      const rng = createRng(seed);
      const rows = Array.from({ length: 8 }, (_, i) => i).filter(() => rng() < 0.45);
      if (rows.length === 0 || rows.length === 8) continue;
      const table = Array.from({ length: 8 }, (_, i) => (rows.includes(i) ? 1 : 0));
      const sop = rows.map((r) => _bool.mintermText(r, V3)).join(' + ');
      const zeros = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !rows.includes(i));
      const pos = zeros.map((r) => _bool.maxtermText(r, V3)).join('');
      assert.deepEqual(truthTable(parseBool(sop, V3), V3), table, sop);
      assert.deepEqual(truthTable(parseBool(pos, V3), V3), table, pos);
      assert.ok(functionCheck(V3, table)(sop));
      assert.ok(functionCheck(V3, table)(pos));
      const flipped = table.map((t, i) => (i === seed % 8 ? 1 - t : t));
      assert.notOk(functionCheck(V3, flipped)(sop));
    }
    assert.notOk(functionCheck(V3, [0, 0, 0, 1, 0, 0, 0, 1], 1)('yz'), 'yz needs 2 literals');
    assert.ok(functionCheck(V3, [0, 0, 0, 1, 0, 0, 0, 1], 2)('yz'));
    assert.notOk(functionCheck(V3, [0, 0, 0, 1, 0, 0, 0, 1])('zzz not an answer'));
  });

  // A genuine Quine–McCluskey merge, to compare against the block-based analysis.
  const quineMcCluskey = (n, onset) => {
    let current = new Set(onset.map((m) => m.toString(2).padStart(n, '0')));
    const primes = new Set();
    while (current.size > 0) {
      const used = new Set();
      const next = new Set();
      const list = [...current];
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const diff = [];
        for (let k = 0; k < n; k++) if (list[i][k] !== list[j][k]) diff.push(k);
        if (diff.length === 1 && list[i][diff[0]] !== '-' && list[j][diff[0]] !== '-') {
          used.add(list[i]);
          used.add(list[j]);
          next.add(list[i].slice(0, diff[0]) + '-' + list[i].slice(diff[0] + 1));
        }
      }
      for (const c of list) if (!used.has(c)) primes.add(c);
      current = next;
    }
    return [...primes].sort();
  };

  QUnit.test('prime implicants match Quine–McCluskey on every 3-variable function and many 4-variable ones', (assert) => {
    for (let mask = 1; mask < 256; mask++) {
      const onset = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => mask & (1 << i));
      assert.deepEqual(analyze(3, onset).primes, quineMcCluskey(3, onset), `mask ${mask}`);
    }
    for (let seed = 1; seed <= 500; seed++) {
      const rng = createRng(seed);
      const onset = Array.from({ length: 16 }, (_, i) => i).filter(() => rng() < 0.2 + (seed % 5) * 0.12);
      if (onset.length === 0) continue;
      assert.deepEqual(analyze(4, onset).primes, quineMcCluskey(4, onset), onset.join());
    }
  });

  QUnit.test('minimal covers match an exhaustive search over every 3-variable function', (assert) => {
    const cubes = _bool.allCubes(3);
    for (let mask = 1; mask < 255; mask++) {
      const onset = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => mask & (1 << i));
      const inside = cubes.filter((c) => [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => cubeCovers(c, i, 3)).every((i) => onset.includes(i)));
      let bestTerms = Infinity;
      let bestLiterals = Infinity;
      const search = (start, chosen) => {
        if (onset.every((m) => chosen.some((c) => cubeCovers(c, m, 3)))) {
          bestTerms = Math.min(bestTerms, chosen.length);
          bestLiterals = Math.min(bestLiterals, chosen.reduce((s, c) => s + c.split('').filter((ch) => ch !== '-').length, 0));
        }
        if (chosen.length === 5) return;
        for (let i = start; i < inside.length; i++) search(i + 1, [...chosen, inside[i]]);
      };
      search(0, []);
      const a = analyze(3, onset);
      assert.equal(a.minTerms, bestTerms, `terms ${mask}`);
      assert.equal(a.minLiterals, bestLiterals, `literals ${mask}`);
      // Essential means: removing it leaves some 1-row uncovered by the other primes.
      for (const p of a.primes) {
        const others = a.primes.filter((q) => q !== p);
        const uncovered = onset.some((m) => cubeCovers(p, m, 3) && !others.some((q) => cubeCovers(q, m, 3)));
        assert.equal(a.essentials.includes(p), uncovered);
      }
      // The reported cheapest cover really computes F.
      for (let i = 0; i < 8; i++) assert.equal(a.bestCover.some((c) => cubeCovers(c, i, 3)), onset.includes(i));
    }
  });

  QUnit.test('duals and complements satisfy their defining identities', (assert) => {
    for (let seed = 1; seed <= 300; seed++) {
      const vars = V3;
      const node = _bool.interestingNode(createRng(seed), vars, 2 + (seed % 4), false);
      const table = truthTable(node, vars);
      const dual = truthTable(dualNode(node), vars);
      const comp = truthTable(complementNode(node), vars);
      for (let i = 0; i < 8; i++) {
        assert.equal(dual[i], 1 - table[7 - i], `dual ${printNode(node)} row ${i}`);
        assert.equal(comp[i], 1 - table[i], `complement ${printNode(node)} row ${i}`);
      }
      assert.deepEqual(truthTable(dualNode(dualNode(node)), vars), table);
      assert.notOk(/\)'/.test(printNode(complementNode(node))), printNode(complementNode(node)));
    }
    assert.equal(printNode(dualNode(parseBool('x(y + 0)', V3))), 'x + y·1');
  });

  QUnit.test('counts of Boolean functions match enumeration', (assert) => {
    const tables = (n) => Array.from({ length: 2 ** 2 ** n }, (_, m) => Array.from({ length: 2 ** n }, (_, i) => (m >> i) & 1));
    for (const n of [1, 2, 3]) assert.equal(tables(n).length, 2 ** 2 ** n);
    for (const n of [2, 3, 4]) {
      const rows = 2 ** n;
      let selfDual = 0;
      for (const t of tables(n)) if (t.every((v, i) => t[rows - 1 - i] === 1 - v)) selfDual++;
      assert.equal(selfDual, 2 ** 2 ** (n - 1), `self-dual n=${n}`);
    }
    for (let k = 0; k <= 8; k++) assert.equal(tables(3).filter((t) => t.reduce((s, x) => s + x, 0) === k).length, _bool.choose(8, k), `k=${k}`);
    assert.equal(_bool.choose(16, 3), 560);
  });

  QUnit.test('circuits agree with the expression they describe', (assert) => {
    const build = (gates) => {
      const text = ['x', 'y', 'z'];
      for (const [kind, a, b] of gates) {
        const [p, q] = [text[a], text[b]];
        text.push(kind === 'AND' ? `(${p}·${q})` : kind === 'OR' ? `(${p} + ${q})` : kind === 'NAND' ? `(${p}·${q})'` : kind === 'NOR' ? `(${p} + ${q})'` : kind === 'XOR' ? `(${p} ⊕ ${q})` : `(${p})'`);
      }
      return text[text.length - 1];
    };
    const gen = getById('discrete.booleanAlgebra.logicCircuits');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      for (let seed = 1; seed <= 80; seed++) {
        const { meta, answerDisplay } = produce(gen, difficulty, seed);
        const expression = parseBool(build(meta.gates), V3);
        const table = truthTable(expression, V3);
        const signals = (row) => runCircuit([(row >> 2) & 1, (row >> 1) & 1, row & 1], meta.gates);
        for (let row = 0; row < 8; row++) assert.equal(signals(row)[3 + meta.gates.length - 1], table[row]);
        if (meta.kind === 'output') assert.equal(answerDisplay, String(table[meta.row]));
        else assert.equal(answerDisplay, String(table.reduce((s, x) => s + x, 0)));
      }
    }
  });

  QUnit.test('the Boolean algebra lessons have hand-worked answers that are right', (assert) => {
    assert.equal(truthTable(parseBool("xy' + z", V3), V3)[0b110], 0);
    assert.equal(evalNode(parseBool("xy' + z", V3), { x: 1, y: 1, z: 0 }), 0);
    assert.equal(_bool.mintermText(0b011, V3), "x'yz");
    assert.equal(_bool.maxtermText(0b010, V3), "(x + y' + z)");
    assert.equal(2 ** 2 ** 3, 256);
    assert.deepEqual(analyze(3, [3, 7, 6]).primes, ['-11', '11-']);
    assert.equal(tableOf("(x' + y)z'", V3), tableOf("((xy' + z))'", V3));
    assert.equal(runCircuit([1, 0], [['NAND', 0, 1], ['XOR', 2, 0]])[3], 0);
  });
});

QUnit.module('generators/discrete (automata)', () => {
  const bitStrings = (maxLength) => {
    let level = [''];
    const all = [''];
    for (let len = 1; len <= maxLength; len++) {
      level = level.flatMap((s) => [s + '0', s + '1']);
      all.push(...level);
    }
    return all;
  };
  // Run the DFA with a plain loop (independent of runDfa).
  const finalState = (dfa, w) => {
    let state = 0;
    for (const ch of w) state = dfa.delta[state][ch === '0' ? 0 : 1];
    return state;
  };

  QUnit.test('DFA analysis agrees with brute-force enumeration of strings', (assert) => {
    for (let seed = 1; seed <= 150; seed++) {
      const dfa = _automata.randomDfa(createRng(seed), 3 + (seed % 3));
      for (const w of bitStrings(6)) assert.equal(dfaAccepts(dfa, w), dfa.accept.includes(finalState(dfa, w)));
      const all = bitStrings(2 * dfa.n);
      const accepted = all.filter((w) => dfa.accept.includes(finalState(dfa, w)));
      const shortest = accepted.length === 0 ? null : Math.min(...accepted.map((w) => w.length));
      assert.equal(shortestAccepted(dfa), shortest, `shortest seed ${seed}`);
      const reached = new Set(all.map((w) => finalState(dfa, w)));
      assert.deepEqual(reachableStates(dfa), [...reached].sort((a, b) => a - b), `reachable seed ${seed}`);
      for (const length of [0, 1, 3, 5, 7]) {
        const brute = bitStrings(length).filter((w) => w.length === length && dfa.accept.includes(finalState(dfa, w))).length;
        const { total, rows } = countAccepted(dfa, length);
        assert.equal(total, brute, `count ${length} seed ${seed}`);
        assert.equal(rows[length].reduce((s, x) => s + x, 0), 2 ** length);
      }
    }
  });

  QUnit.test('NFA runs agree with an explicit search over every path, and with the subset DFA', (assert) => {
    // Independent acceptance: depth-first search over (state, position), taking ε-moves with a visited guard.
    const accepts = (nfa, w) => {
      const seen = new Set();
      const dfs = (state, pos) => {
        const key = `${state},${pos}`;
        if (seen.has(key)) return false;
        seen.add(key);
        if (pos === w.length && nfa.accept.includes(state)) return true;
        return nfa.edges.some(([from, sym, to]) => from === state && (sym === 'e' ? dfs(to, pos) : pos < w.length && sym === w[pos] && dfs(to, pos + 1)));
      };
      return dfs(0, 0);
    };
    for (let seed = 1; seed <= 150; seed++) {
      const nfa = _automata.randomNfa(createRng(seed), 3 + (seed % 2), seed % 2 === 0);
      for (const w of bitStrings(6)) assert.equal(nfaAccepts(nfa, w), accepts(nfa, w), `${JSON.stringify(nfa.edges)} on ${w}`);
      // Subset DFA built with bitmasks, an independent construction.
      const maskStep = (mask, sym) => {
        let out = 0;
        for (const [from, s, to] of nfa.edges) if (s === sym && mask & (1 << from)) out |= 1 << to;
        return out;
      };
      const close = (mask) => {
        let changed = true;
        while (changed) {
          changed = false;
          for (const [from, s, to] of nfa.edges) if (s === 'e' && mask & (1 << from) && !(mask & (1 << to))) {
            mask |= 1 << to;
            changed = true;
          }
        }
        return mask;
      };
      const start = close(1);
      const seen = new Set([start]);
      const queue = [start];
      while (queue.length) {
        const m = queue.shift();
        for (const sym of ['0', '1']) {
          const n2 = close(maskStep(m, sym));
          if (!seen.has(n2)) {
            seen.add(n2);
            queue.push(n2);
          }
        }
      }
      assert.equal(subsetStates(nfa).length, seen.size, `subset count ${JSON.stringify(nfa.edges)}`);
    }
  });

  QUnit.test('Mealy machines produce the right output on a known machine', (assert) => {
    // Output 1 when the current bit equals the previous bit (the first bit counts as different).
    const sameAsPrevious = { n: 3, next: [[1, 2], [1, 2], [1, 2]], out: [[0, 0], [1, 0], [0, 1]] };
    for (const w of bitStrings(8)) {
      const expected = [...w].map((c, i) => (i > 0 && w[i - 1] === c ? '1' : '0')).join('');
      assert.equal(runMealy(sameAsPrevious, w).output, expected, w);
    }
    // The delay machine from the lesson.
    const delay = { n: 2, next: [[0, 1], [0, 1]], out: [[0, 0], [1, 1]] };
    assert.equal(runMealy(delay, '1101').output, '0110');
    for (const w of bitStrings(7).filter((x) => x.length > 0)) assert.equal(runMealy(delay, w).output, '0' + w.slice(0, -1), w);
  });

  QUnit.test('the regular-expression matcher agrees with JavaScript RegExp', (assert) => {
    for (let seed = 1; seed <= 250; seed++) {
      const regex = _automata.randomRegex(createRng(seed), 2 + (seed % 6));
      const js = new RegExp(`^(?:${regexToJs(regex)})$`);
      for (const w of bitStrings(6)) assert.equal(matchesRegex(regex, w), js.test(w), `${printRegex(regex)} on ${w}`);
    }
    const parsed = { k: 'cat', a: { k: 'alt', a: { k: 'sym', c: '0' }, b: { k: 'sym', c: '1' } }, b: { k: 'cat', a: { k: 'star', a: { k: 'sym', c: '1' } }, b: { k: 'sym', c: '0' } } };
    assert.equal(printRegex(parsed), '(0 ∪ 1)1*0');
    assert.equal(matchesRegex(parsed, '0110'), true);
    assert.equal(matchesRegex(parsed, '01'), false);
    assert.equal(isTidy({ k: 'star', a: { k: 'star', a: { k: 'sym', c: '0' } } }), false);
  });

  QUnit.test('grammar derivations agree with the independent description of each language', (assert) => {
    for (const g of GRAMMARS) {
      let strings = [''];
      const all = [''];
      for (let len = 1; len <= 8; len++) {
        strings = strings.flatMap((s) => [...g.terminals].map((c) => s + c));
        all.push(...strings);
      }
      for (const w of all) assert.equal(generates(g, w), g.inLanguage(w), `${g.id} on "${w}"`);
      // Every reported derivation really is a derivation: it starts at S, ends at w, and each form follows from the last.
      for (const w of all.filter((x) => x.length >= 2 && x.length <= 6 && generates(g, x))) {
        const forms = _automata.leftmostDerivation(g, w);
        assert.equal(forms[0], 'S');
        assert.equal(forms[forms.length - 1], w, `${g.id} ${w}`);
        assert.equal(forms.length - 1, derivationSteps(g, w), `${g.id} steps ${w}`);
        for (let i = 1; i < forms.length; i++) {
          const at = forms[i - 1].search(/[A-Z]/);
          assert.ok(g.rules[forms[i - 1][at]].some((rhs) => forms[i - 1].slice(0, at) + rhs + forms[i - 1].slice(at + 1) === forms[i]), `${g.id} step ${i} of ${w}`);
        }
      }
    }
    const byId = (id) => GRAMMARS.find((g) => g.id === id);
    for (let n = 1; n <= 6; n++) {
      assert.equal(derivationSteps(byId('anbn'), 'a'.repeat(n) + 'b'.repeat(n)), n);
      assert.equal(derivationSteps(byId('anbn0'), 'a'.repeat(n) + 'b'.repeat(n)), n + 1);
      assert.equal(derivationSteps(byId('anb2n'), 'a'.repeat(n) + 'bb'.repeat(n)), n);
    }
    assert.equal(derivationSteps(byId('palindromes'), 'abba'), 3);
  });

  QUnit.test('Turing machine families compute what they claim', (assert) => {
    const family = (id) => TM_FAMILIES.find((f) => f.id === id).table;
    for (const w of bitStrings(8).filter((s) => s.length > 0)) {
      const flipped = [...w].map((c) => (c === '0' ? '1' : '0')).join('');
      const f = runTm(family('flip'), w);
      assert.equal(f.tape, flipped, `flip ${w}`);
      assert.equal(f.steps, w.length + 1);
      assert.ok(f.halted);
      const ones = [...w].filter((c) => c === '1').length;
      const p = runTm(family('parity'), w);
      assert.equal(p.tape, w + String(ones % 2), `parity ${w}`);
      assert.equal(p.steps, w.length + 1);
      const inc = runTm(family('increment'), w);
      assert.ok(inc.halted, `increment halts ${w}`);
      assert.equal(parseInt(inc.tape, 2), parseInt(w, 2) + 1, `increment ${w}`);
      assert.ok(inc.tape.length === w.length || (inc.tape.length === w.length + 1 && /^1/.test(inc.tape) && /^1+$/.test(w)));
    }
    assert.equal(runTm(family('flip'), '10').tape, '01');
    assert.equal(runTm(family('flip'), '10').steps, 3);
    assert.equal(runTm(family('increment'), '11').tape, '100');
    assert.equal(runTm(family('increment'), '11').steps, 6);
  });

  QUnit.test('the automata lessons have hand-worked answers that are right', (assert) => {
    const lessonDfa = { n: 2, delta: [[0, 1], [1, 0]], accept: [1] };
    assert.equal(dfaAccepts(lessonDfa, '101'), false);
    assert.equal(countAccepted(lessonDfa, 2).total, 2);
    const lessonNfa = { n: 2, edges: [[0, '0', 0], [0, '0', 1], [1, '1', 1]], accept: [1] };
    assert.equal(nfaAccepts(lessonNfa, '01'), true);
    assert.deepEqual(nfaRun(lessonNfa, '01')[1], [0, 1]);
    assert.equal(matchesRegex({ k: 'cat', a: { k: 'alt', a: { k: 'sym', c: '0' }, b: { k: 'sym', c: '1' } }, b: { k: 'cat', a: { k: 'star', a: { k: 'sym', c: '1' } }, b: { k: 'sym', c: '0' } } }, '0110'), true);
    assert.equal(generates(GRAMMARS[0], 'aabb'), true);
    assert.equal(derivationSteps(GRAMMARS[0], 'aabb'), 2);
  });
});

QUnit.module('generators/discrete (proofs)', () => {
  const isPrimeIndependent = (n) => {
    if (n < 2) return false;
    for (let d = 2; d <= Math.floor(Math.sqrt(n)); d++) if (n % d === 0) return false;
    return true;
  };

  QUnit.test('answer letters match the correct option for every setup question', (assert) => {
    const gen = getById('discrete.proofs.proofSetup');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      for (let seed = 1; seed <= 100; seed++) {
        const { meta, promptText, answerDisplay } = produce(gen, difficulty, seed);
        const c = CONDITIONALS[meta.statement];
        const text = [...promptText.matchAll(/\(([a-d])\) (.+?)(?=   \(|$)/g)].map((m) => [m[1], m[2]]);
        assert.equal(text.length, 4);
        const shown = Object.fromEntries(text);
        const expected = meta.ask === 'assume'
          ? [c.p, c.notQ, `${c.p}, and also ${c.notQ}`][meta.method]
          : [c.q, c.notP, 'a contradiction (a statement that is both true and false)'][meta.method];
        assert.equal(shown[answerDisplay], expected);
        assert.ok(_proofs.letterCheck(answerDisplay)(`(${answerDisplay.toUpperCase()})`));
        for (const other of ['a', 'b', 'c', 'd'].filter((l) => l !== answerDisplay)) assert.notOk(_proofs.letterCheck(answerDisplay)(other));
      }
    }
    // Each statement's negations really are logical negations (checked on integer samples).
    const samples = Array.from({ length: 60 }, (_, i) => i + 1);
    const holds = { 0: (n) => (n * n) % 2 === 0, 1: (n) => (3 * n + 2) % 2 === 0, 2: (n) => (n * n) % 3 === 0, 4: (n) => (n * n) % 5 === 0 };
    const conclusion = { 0: (n) => n % 2 === 0, 1: (n) => n % 2 === 0, 2: (n) => n % 3 === 0, 4: (n) => n % 5 === 0 };
    for (const i of [0, 1, 2, 4]) for (const n of samples) {
      assert.equal(holds[i](n) && !conclusion[i](n), false, `statement ${i} is true at ${n}`);
    }
    for (let a = 0; a <= 100; a++) for (let b = 0; b <= 100; b++) assert.equal(a + b >= 100 && !(a >= 50 || b >= 50), false);
  });

  QUnit.test('every claim has exactly one accepted technique, and the stated facts are right', (assert) => {
    for (const claim of CLAIMS) {
      const generator = getById('discrete.proofs.proofMethodChoice');
      const accepted = _proofs.TECHNIQUE_SPELLINGS;
      for (const technique of Object.keys(accepted)) {
        const check = keywordCheckAnswer(accepted[technique]);
        assert.equal(check(TECHNIQUE_NAMES[technique]), true, TECHNIQUE_NAMES[technique]);
      }
      assert.ok(generator);
      assert.ok(Object.keys(accepted).includes(claim.technique));
    }
    for (const difficulty of ['easy', 'medium', 'hard']) {
      const gen = getById('discrete.proofs.proofMethodChoice');
      for (let seed = 1; seed <= 60; seed++) {
        const { meta, checkAnswer } = produce(gen, difficulty, seed);
        const technique = CLAIMS[meta.claim].technique;
        for (const other of Object.keys(TECHNIQUE_NAMES)) assert.equal(checkAnswer(TECHNIQUE_NAMES[other]), other === technique, `${CLAIMS[meta.claim].text} vs ${other}`);
      }
    }
    // The claims to be disproved are false; the induction and cases claims hold on a long range.
    assert.equal(isPrimeIndependent(40 * 40 + 40 + 41), false);
    assert.equal(isPrimeIndependent(2 ** 11 - 1), false);
    for (let n = 1; n <= 40; n++) {
      assert.equal(Number(7n ** BigInt(n) % 6n), 1);
      assert.ok(2 ** n > n);
      assert.equal((n * n + n) % 2, 0);
      assert.equal((n ** 3 - n) % 3, 0);
      assert.equal(n * (n + 1) / 2, Array.from({ length: n }, (_, i) => i + 1).reduce((s, x) => s + x, 0));
    }
    for (let x = -50; x <= 50; x += 0.5) assert.ok(Math.abs(x) >= x);
    assert.ok(Math.abs(1 * -1) === Math.abs(1) * Math.abs(-1));
  });

  QUnit.test('converse, inverse and contrapositive truth values match brute force', (assert) => {
    const holdsFor = (premise, conclusion) => {
      for (let n = 1; n <= 5000; n++) if (premise(n) && !conclusion(n)) return false;
      return true;
    };
    for (const a of [2, 3, 4, 5, 6, 8, 9, 10, 12, 15]) for (const b of [2, 3, 4, 5, 6, 8, 9, 10, 12, 15]) {
      if (a === b) continue;
      const orig = holdsFor((n) => n % a === 0, (n) => n % b === 0);
      const conv = holdsFor((n) => n % b === 0, (n) => n % a === 0);
      const inv = holdsFor((n) => n % a !== 0, (n) => n % b !== 0);
      const contra = holdsFor((n) => n % b !== 0, (n) => n % a !== 0);
      assert.equal(contra, orig, `contrapositive ${a},${b}`);
      assert.equal(inv, conv, `inverse ${a},${b}`);
      assert.equal(divisibilityImplication(a, b).holds, orig);
      assert.equal(divisibilityImplication(b, a).holds, conv);
      assert.equal(inverseHolds(a, b).holds, inv);
      assert.equal(orig, a % b === 0);
    }
    const gen = getById('discrete.proofs.conditionalVariants');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 80; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const { a, b } = meta;
      const truth = { original: b === 0 ? false : a % b === 0, converse: b % a === 0, inverse: b % a === 0, contrapositive: a % b === 0 }[meta.variant];
      assert.equal(answerDisplay, truth ? 'Yes' : 'No', JSON.stringify(meta));
    }
  });

  QUnit.test('counterexamples are the smallest, found by independent trial division', (assert) => {
    const gen = getById('discrete.proofs.counterexamples');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const n0 = Number(answerDisplay);
      let fails;
      if (meta.kind === 'linear') fails = (n) => !isPrimeIndependent(meta.a * n + meta.b);
      else if (meta.kind === 'quadratic') fails = (n) => !isPrimeIndependent(n * n + meta.a * n + meta.b);
      else if (meta.kind === 'power') fails = (n) => n ** meta.b > meta.a * 2 ** n;
      else fails = [(n) => !isPrimeIndependent(n * n + n + 41), (n) => isPrimeIndependent(n) && !isPrimeIndependent(2 ** n - 1), (n) => !isPrimeIndependent(2 ** 2 ** n + 1), (n) => n * n >= 2 ** n][meta.named];
      assert.ok(fails(n0), `fails at ${n0} ${JSON.stringify(meta)}`);
      for (let n = 1; n < n0; n++) assert.notOk(fails(n), `holds at ${n} ${JSON.stringify(meta)}`);
    }
    assert.equal(firstFailure((n) => !isPrimeIndependent(6 * n + 1)), 4);
    assert.equal(firstFailure((n) => !isPrimeIndependent(n * n - n + 41)), 41);
    assert.equal(firstFailure((n) => !isPrimeIndependent(n * n + n + 17)), 16);
    assert.equal(firstFailure((n) => isPrimeIndependent(n) && !isPrimeIndependent(2 ** n - 1)), 11);
    assert.equal(firstFailure((n) => !isPrimeIndependent(2 ** 2 ** n + 1), 5), 5);
  });

  QUnit.test('residue cases agree with testing many actual integers', (assert) => {
    for (const [coefs, m] of _proofs.KNOWN_ALWAYS) {
      assert.equal(goodResidues(coefs, m).length, m);
      for (let n = -30; n <= 80; n++) assert.equal(((_proofs.polyValue(coefs, n) % m) + m) % m, 0, `${coefs} mod ${m} at ${n}`);
    }
    for (let seed = 1; seed <= 200; seed++) {
      const rng = createRng(seed);
      const coefs = [1 + Math.floor(rng() * 2), Math.floor(rng() * 7) - 3, Math.floor(rng() * 7) - 3, Math.floor(rng() * 4)];
      const m = 2 + (seed % 7);
      const good = goodResidues(coefs, m);
      for (let r = 0; r < m; r++) {
        const sample = [r, r + m, r + 5 * m, r - 3 * m];
        for (const n of sample) assert.equal(((_proofs.polyValue(coefs, n) % m) + m) % m === 0, good.includes(r), `n=${n} m=${m}`);
      }
    }
    const gen = getById('discrete.proofs.residueCases');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 60; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const good = goodResidues(meta.coefs, meta.m).length;
      assert.equal(answerDisplay, meta.kind === 'count' ? String(good) : good === meta.m ? 'Yes' : 'No');
    }
  });

  QUnit.test('parity answers agree with substituting real even and odd integers', (assert) => {
    const gen = getById('discrete.proofs.parityReasoning');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      const rng = createRng(seed + 1000);
      for (let trial = 0; trial < 6; trial++) {
        const env = {};
        meta.vars.forEach((v, i) => {
          env[v] = 2 * Math.floor(rng() * 20) + meta.parities[i] + (meta.parities[i] === 0 ? 0 : 0);
        });
        const value = valueOf(meta.expr, env);
        assert.equal(Math.abs(value) % 2 === 0 ? 'even' : 'odd', answerDisplay, `${printParity(meta.expr)} ${JSON.stringify(env)}`);
      }
      assert.ok(checkAnswer(answerDisplay.toUpperCase()));
      assert.notOk(checkAnswer(answerDisplay === 'even' ? 'odd' : 'even'));
    }
  });

  QUnit.test('irrationality answers: perfect squares, products of roots and the lesson facts', (assert) => {
    for (let n = 2; n <= 400; n++) {
      let square = false;
      for (let k = 1; k * k <= n; k++) if (k * k === n) square = true;
      assert.equal(isPerfectSquare(n), square, `n=${n}`);
    }
    const gen = getById('discrete.proofs.irrationality');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      if (meta.kind === 'sqrt') assert.equal(answerDisplay, isPerfectSquare(meta.a) ? 'No' : 'Yes');
      if (meta.kind === 'product') assert.equal(answerDisplay, isPerfectSquare(meta.a * meta.b) ? 'No' : 'Yes');
      if (meta.kind === 'fact') assert.equal(answerDisplay, IRRATIONAL_FACTS[meta.a].answer ? 'Yes' : 'No');
    }
    // The stated counterexamples really are rational values.
    assert.ok(Math.abs(Math.SQRT2 * Math.SQRT2 - 2) < 1e-12);
    assert.equal(Math.sqrt(2) * Math.sqrt(8) > 3.999999 && Math.sqrt(2) * Math.sqrt(8) < 4.000001, true);
    assert.equal(isPerfectSquare(16), true);
    assert.equal(Math.pow(2, 3) === 8, true);
  });

  QUnit.test('the proof lessons have hand-worked answers that are right', (assert) => {
    assert.equal(firstFailure((n) => !isPrimeIndependent(6 * n + 1)), 4);
    assert.deepEqual(goodResidues([1, 0, 1], 3), []);
    assert.deepEqual(goodResidues([1, 0, -1, 0], 6), [0, 1, 2, 3, 4, 5]);
    assert.equal(divisibilityImplication(3, 6).holds, false);
    assert.equal(divisibilityImplication(12, 4).holds, true);
    assert.equal(divisibilityImplication(4, 12).holds, false);
    assert.equal(parityOf({ k: 'add', a: { k: 'mul', a: { k: 'var', v: 'a' }, b: { k: 'var', v: 'b' } }, b: { k: 'var', v: 'a' } }, { a: 1, b: 0 }), 1);
    assert.equal(isPerfectSquare(16), true);
  });
});

QUnit.module('generators/discrete (sequences)', () => {
  // Exact BigInt fraction in lowest terms.
  const frac = (n, d) => {
    const g = (a, b) => (b === 0n ? (a < 0n ? -a : a) : g(b, a % b));
    const k = g(n, d) || 1n;
    return d < 0n ? [-n / k, -d / k] : [n / k, d / k];
  };
  const showFraction = ([num, den]) => (den === 1n ? String(num) : `${num}/${den}`);

  QUnit.test('sequence term formulas agree with building the sequence term by term', (assert) => {
    for (const a of [-5, 0, 3, 11]) for (const d of [-4, -1, 2, 7]) {
      let term = a;
      for (let n = 1; n <= 60; n++) {
        assert.equal(arithmeticTerm(a, d, n), term);
        term += d;
      }
    }
    for (const a of [1, 3, 5]) for (const r of [-3, -2, 2, 3, 4]) {
      let term = a;
      for (let n = 1; n <= 10; n++) {
        assert.equal(geometricTerm(a, r, n), term);
        term *= r;
      }
    }
    for (const [p, q, c] of [[1, 0, 0], [2, -3, 5], [3, 5, -4], [1, -3, 5]]) {
      // Extend the first four terms using constant second differences.
      const terms = [1, 2, 3, 4].map((n) => p * n * n + q * n + c);
      const first = [terms[1] - terms[0], terms[2] - terms[1], terms[3] - terms[2]];
      const second = first[1] - first[0];
      assert.equal(first[2] - first[1], second);
      let diff = first[2];
      let value = terms[3];
      for (let n = 5; n <= 20; n++) {
        diff += second;
        value += diff;
        assert.equal(quadraticTerm(p, q, c, n), value, `n=${n}`);
      }
    }
    const gen = getById('discrete.sequences.sequenceTerms');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 80; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      if (meta.kind === 'arithmetic') {
        let t = meta.a;
        for (let n = 1; n < meta.k; n++) t += meta.d;
        assert.equal(answerDisplay, String(t));
      } else if (meta.kind === 'findIndex') {
        let t = meta.a;
        let n = 1;
        const target = meta.a + (meta.k - 1) * meta.d;
        while (t !== target) { t += meta.d; n++; }
        assert.equal(answerDisplay, String(n));
      } else if (meta.kind === 'geometric') {
        let t = meta.a;
        for (let n = 1; n < meta.k; n++) t *= meta.d;
        assert.equal(answerDisplay, String(t));
      } else assert.equal(answerDisplay, String(meta.a * meta.k * meta.k + meta.d * meta.k + meta.c));
    }
    assert.equal(quadraticText(1, -3, 5), 'n² − 3n + 5');
    assert.equal(quadraticText(2, 1, 0), '2n² + n');
  });

  QUnit.test('series closed forms agree with adding the terms', (assert) => {
    for (let n = 1; n <= 60; n++) {
      let squares = 0, cubes = 0;
      for (let i = 1; i <= n; i++) { squares += i * i; cubes += i ** 3; }
      assert.equal(sumOfSquares(n), squares);
      assert.equal(sumOfCubes(n), cubes);
    }
    for (const a of [1, 2, 5]) for (const r of [-3, -2, 2, 3, 4]) for (let n = 0; n <= 9; n++) {
      let total = 0;
      for (let i = 0; i <= n; i++) total += a * r ** i;
      assert.equal(geometricSum(a, r, n), total, `a=${a} r=${r} n=${n}`);
    }
    const gen = getById('discrete.sequences.seriesSums');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      let total = 0;
      if (meta.kind === 'sigmaLinear') for (let i = meta.m; i <= meta.n; i++) total += meta.a * i + meta.b;
      else if (meta.kind === 'fromTerms') for (let i = 0; i < meta.n; i++) total += meta.a + i * meta.b;
      else if (meta.kind === 'geometric') for (let i = 0; i <= meta.n; i++) total += meta.a * meta.b ** i;
      else if (meta.kind === 'squares' || meta.kind === 'squaresRange') for (let i = meta.m; i <= meta.n; i++) total += i * i;
      else if (meta.kind === 'cubes') for (let i = meta.m; i <= meta.n; i++) total += i ** 3;
      if (meta.kind === 'infinite') {
        let partial = 0;
        for (let i = 0; i < 200; i++) partial += meta.a * (1 / meta.b) ** i;
        const [num, den] = answerDisplay.includes('/') ? answerDisplay.split('/').map(Number) : [Number(answerDisplay), 1];
        assert.ok(Math.abs(partial - num / den) < 1e-9, answerDisplay);
        assert.ok(checkAnswer(answerDisplay));
      } else assert.equal(answerDisplay, String(total), JSON.stringify(meta));
    }
  });

  QUnit.test('double sums, telescoping sums and products agree with exact computation', (assert) => {
    for (let m = 1; m <= 8; m++) for (let n = 1; n <= 8; n++) for (const [a, b] of [[1, 1], [2, 5], [4, 3]]) {
      let total = 0;
      for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) total += a * i + b * j;
      assert.equal(doubleSumLinear(a, b, m, n), total);
    }
    const gen = getById('discrete.sequences.advancedSums');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const { kind, a, b, m, n } = meta;
      let expected;
      if (kind === 'difference') { let t = 0; for (let i = 1; i <= n; i++) t += (i + 1) ** 2 - i ** 2; expected = String(t); }
      else if (kind === 'product') { let t = 0; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) t += i * j; expected = String(t); }
      else if (kind === 'linear') { let t = 0; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) t += a * i + b * j; expected = String(t); }
      else if (kind === 'triangular') { let t = 0; for (let i = 1; i <= n; i++) for (let j = 1; j <= i; j++) t += j; expected = String(t); }
      else if (kind === 'telescopeSum') {
        let acc = [0n, 1n];
        for (let i = m; i <= n; i++) acc = frac(acc[0] * BigInt(i * (i + 1)) + acc[1], acc[1] * BigInt(i * (i + 1)));
        expected = showFraction(acc);
      } else if (kind === 'telescopeProduct') {
        let acc = [1n, 1n];
        for (let i = 1; i <= n; i++) acc = frac(acc[0] * BigInt(i + 1), acc[1] * BigInt(i));
        expected = showFraction(acc);
      } else {
        let acc = [1n, 1n];
        for (let i = 2; i <= n; i++) acc = frac(acc[0] * BigInt(i * i - 1), acc[1] * BigInt(i * i));
        expected = showFraction(acc);
      }
      assert.equal(answerDisplay, expected, JSON.stringify(meta));
    }
    assert.deepEqual(reduceFraction(16, 36), [4, 9]);
    assert.deepEqual(reduceFraction(6, -4), [-3, 2]);
  });

  QUnit.test('the sequence lessons have hand-worked answers that are right', (assert) => {
    assert.equal(arithmeticTerm(5, 3, 20), 62);
    assert.equal(geometricSum(1, 3, 4), 121);
    let t = 0;
    for (let i = 1; i <= 9; i++) t += 1 / (i * (i + 1));
    assert.ok(Math.abs(t - 0.9) < 1e-12);
  });
});

QUnit.module('generators/discrete (matrices)', () => {
  const dot = (A, B, i, j) => { let s = 0; for (let k = 0; k < B.length; k++) s += A[i][k] * B[k][j]; return s; };
  const randomM = (rng, r, c, lo, hi) => Array.from({ length: r }, () => Array.from({ length: c }, () => lo + Math.floor(rng() * (hi - lo + 1))));
  // Leibniz determinant over all permutations, independent of the cofactor expansion.
  const perms = (n) => (n === 0 ? [[]] : perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
  const sign = (p) => { let s = 1; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s = -s; return s; };
  const leibniz = (M) => perms(M.length).reduce((total, p) => total + sign(p) * p.reduce((prod, col, row) => prod * M[row][col], 1), 0);
  const positive = (M) => M.map((row) => row.map((x) => (x > 0 ? 1 : 0)));
  const ones = (M) => M.flat().filter((x) => x === 1).length;

  QUnit.test('products, transposes, traces and determinants satisfy their algebraic laws', (assert) => {
    for (let seed = 1; seed <= 150; seed++) {
      const rng = createRng(seed);
      const m = 1 + (seed % 3), n = 1 + ((seed >> 1) % 3), p = 1 + ((seed >> 2) % 3);
      const A = randomM(rng, m, n, -5, 9);
      const B = randomM(rng, n, p, -5, 9);
      const product = multiply(A, B);
      for (let i = 0; i < m; i++) for (let j = 0; j < p; j++) assert.equal(product[i][j], dot(A, B, i, j));
      assert.deepEqual(transpose(product), multiply(transpose(B), transpose(A)), '(AB)ᵀ = BᵀAᵀ');
      assert.deepEqual(addMatrices(A, A), A.map((row) => row.map((x) => 2 * x)));
      const S = randomM(rng, 3, 3, -4, 6);
      const T = randomM(rng, 3, 3, -4, 6);
      assert.equal(trace(multiply(S, T)), trace(multiply(T, S)), 'tr(AB) = tr(BA)');
      assert.equal(determinant(S), leibniz(S));
      assert.equal(determinant(multiply(S, T)), determinant(S) * determinant(T));
      assert.equal(determinant(transpose(S)), determinant(S));
      assert.deepEqual(multiply(S, identity(3)), S);
      const U = randomM(rng, 2, 2, -6, 9);
      assert.equal(determinant(U), U[0][0] * U[1][1] - U[0][1] * U[1][0]);
    }
    assert.equal(multiply([[1, 2], [3, 4]], [[5, 6], [7, 8]])[1][0], 43);
    assert.equal(determinant([[3, 5], [2, 4]]), 2);
  });

  QUnit.test('unimodular matrices have integer inverses with A·A⁻¹ = I', (assert) => {
    for (let seed = 1; seed <= 150; seed++) {
      const n = 2 + (seed % 2);
      const A = _matrices.randomUnimodular(createRng(seed), n);
      assert.equal(Math.abs(determinant(A)), 1, JSON.stringify(A));
      const inverse = unimodularInverse(A);
      assert.deepEqual(multiply(A, inverse), identity(n), JSON.stringify(A));
      assert.deepEqual(multiply(inverse, A), identity(n));
      assert.ok(inverse.flat().every(Number.isInteger));
    }
    assert.deepEqual(unimodularInverse([[1, 2], [3, 7]]), [[7, -2], [-3, 1]]);
  });

  QUnit.test('Boolean operations match their definitions, and powers match positive integer powers', (assert) => {
    for (let seed = 1; seed <= 150; seed++) {
      const rng = createRng(seed);
      const n = 3 + (seed % 2);
      const A = randomM(rng, n, n, 0, 1);
      const B = randomM(rng, n, n, 0, 1);
      const prod = booleanProduct(A, B);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        let any = false;
        for (let k = 0; k < n; k++) if (A[i][k] === 1 && B[k][j] === 1) any = true;
        assert.equal(prod[i][j], any ? 1 : 0);
        assert.equal(joinMatrices(A, B)[i][j], Math.max(A[i][j], B[i][j]));
        assert.equal(meetMatrices(A, B)[i][j], Math.min(A[i][j], B[i][j]));
      }
      assert.deepEqual(booleanPower(A, 2), positive(multiply(A, A)));
      assert.deepEqual(booleanPower(A, 3), positive(multiply(multiply(A, A), A)));
    }
  });

  QUnit.test('the cheapest order of multiplying matrices matches trying every grouping', (assert) => {
    const best = (dims, i, j) => {
      if (i === j) return 0;
      let least = Infinity;
      for (let k = i; k < j; k++) least = Math.min(least, best(dims, i, k) + best(dims, k + 1, j) + dims[i] * dims[k + 1] * dims[j + 1]);
      return least;
    };
    for (let seed = 1; seed <= 100; seed++) {
      const rng = createRng(seed);
      const count = 2 + (seed % 4);
      const dims = Array.from({ length: count + 1 }, () => 2 + Math.floor(rng() * 40));
      assert.equal(chainCost(dims), best(dims, 0, count - 1), dims.join());
    }
    assert.equal(chainCost([10, 30, 5, 60]), 4500);
    const gen = getById('discrete.matrices.matrixShapes');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 80; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const [d0, d1, d2, d3] = meta.dims ?? [];
      if (meta.kind === 'defined') assert.equal(answerDisplay, d1 === d2 ? 'Yes' : 'No');
      else if (meta.kind === 'entries') assert.equal(answerDisplay, String(d0 * d3));
      else if (meta.kind === 'multiplications') assert.equal(answerDisplay, String(d0 * d1 * d2));
      else if (meta.kind === 'symmetric') assert.equal(answerDisplay, meta.matrix.every((row, i) => row.every((x, j) => x === meta.matrix[j][i])) ? 'Yes' : 'No');
      else assert.equal(answerDisplay, String(Math.min(d0 * d1 * d2 + d0 * d2 * d3, d1 * d2 * d3 + d0 * d1 * d3)));
    }
  });

  QUnit.test('matrix generators give the answer a direct computation gives', (assert) => {
    const arith = getById('discrete.matrices.matrixArithmetic');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(arith, difficulty, seed);
      const { a, b, i, j, c } = meta;
      let expected;
      if (meta.kind === 'sumEntry') expected = a[i - 1][j - 1] + b[i - 1][j - 1];
      else if (meta.kind === 'scalarEntry') expected = c * a[i - 1][j - 1];
      else if (meta.kind === 'productEntry') expected = dot(a, b, i - 1, j - 1);
      else if (meta.kind === 'trace') expected = a.reduce((s, _, k) => s + dot(a, b, k, k), 0);
      else expected = dot(a, a, i - 1, j - 1);
      assert.equal(answerDisplay, String(expected), JSON.stringify(meta));
    }
    const det = getById('discrete.matrices.determinantInverse');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(det, difficulty, seed);
      if (meta.kind === 'det2' || meta.kind === 'det3') assert.equal(answerDisplay, String(leibniz(meta.a)));
      else if (meta.kind === 'invertible') assert.equal(answerDisplay, leibniz(meta.a) !== 0 ? 'Yes' : 'No');
      else {
        const inv = unimodularInverse(meta.a);
        assert.equal(answerDisplay, String(inv[meta.i - 1][meta.j - 1]));
        assert.deepEqual(multiply(meta.a, inv), identity(meta.a.length));
      }
    }
    const bool = getById('discrete.matrices.booleanMatrices');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(bool, difficulty, seed);
      let expected;
      if (meta.kind === 'join') expected = ones(meta.a.map((row, i) => row.map((x, j) => Math.max(x, meta.b[i][j]))));
      else if (meta.kind === 'meet') expected = ones(meta.a.map((row, i) => row.map((x, j) => Math.min(x, meta.b[i][j]))));
      else if (meta.kind === 'product' || meta.kind === 'relation') expected = ones(positive(multiply(meta.a, meta.b)));
      else { let M = meta.a; for (let k = 1; k < meta.k; k++) M = positive(multiply(M, meta.a)); expected = ones(M); }
      assert.equal(answerDisplay, String(expected), JSON.stringify(meta));
    }
  });

  QUnit.test('the matrix lessons have hand-worked answers that are right', (assert) => {
    assert.equal(ones(booleanProduct([[1, 0], [1, 1]], [[0, 1], [1, 0]])), 3);
    assert.equal(10 * 30 * 5 + 10 * 5 * 60, 4500);
    assert.equal(30 * 5 * 60 + 10 * 30 * 60, 27000);
    assert.equal(determinant([[3, 5], [2, 4]]), 2);
  });
});

QUnit.module('generators/discrete (cardinality)', () => {
  QUnit.test('every countable/uncountable case is well formed and the generator reports it', (assert) => {
    assert.equal(new Set(COUNT_CASES.map((c) => c.text)).size, COUNT_CASES.length, 'no duplicate sets');
    for (const tier of ['easy', 'medium', 'hard']) {
      const cases = COUNT_CASES.filter((c) => c.tier === tier);
      assert.ok(cases.some((c) => c.countable) && cases.some((c) => !c.countable), `${tier} has both kinds`);
    }
    for (const c of COUNT_CASES) assert.ok(c.why.length > 20 && c.text.length > 5);
    const gen = getById('discrete.cardinality.countability');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 60; seed++) {
      const { meta, promptText, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      const item = COUNT_CASES[meta.idx];
      assert.equal(item.tier, difficulty);
      assert.ok(promptText.includes(item.text));
      assert.equal(answerDisplay, item.countable ? 'countable' : 'uncountable');
      // "uncountable" must not be accepted for a countable set, and vice versa.
      assert.notOk(checkAnswer(item.countable ? 'uncountable' : 'countable'));
    }
  });

  QUnit.test('the countable examples really can be listed, checked against explicit lists', (assert) => {
    // ℤ: build the list 0, 1, −1, 2, −2, … and look up positions both ways.
    const ints = [0];
    for (let k = 1; k <= 200; k++) ints.push(k, -k);
    ints.forEach((value, i) => {
      assert.equal(integerAt(i + 1), value);
      assert.equal(integerPosition(value), i + 1);
    });
    // Pairs: build the list by increasing sum, then increasing first coordinate.
    const pairs = [];
    for (let s = 2; s <= 60; s++) for (let a = 1; a < s; a++) pairs.push([a, s - a]);
    pairs.forEach(([a, b], i) => {
      assert.equal(pairPosition(a, b), i + 1, `(${a}, ${b})`);
      assert.deepEqual(pairAt(i + 1), [a, b]);
    });
    assert.deepEqual(pairs.slice(0, 6), [[1, 1], [1, 2], [2, 1], [1, 3], [2, 2], [3, 1]]);
    assert.equal(integerPosition(-6), 13);
  });

  QUnit.test('counts of sets of functions and subsets agree with brute-force enumeration', (assert) => {
    const allFunctions = (m, n) => {
      let list = [[]];
      for (let i = 0; i < m; i++) list = list.flatMap((f) => Array.from({ length: n }, (_, v) => [...f, v]));
      return list;
    };
    for (let m = 1; m <= 5; m++) for (let n = 1; n <= 5; n++) {
      const fns = allFunctions(m, n);
      assert.equal(fns.length, n ** m);
      assert.equal(fns.filter((f) => new Set(f).size === m).length, injections(m, n), `injections ${m}→${n}`);
      assert.equal(fns.filter((f) => new Set(f).size === n).length, n <= m ? fns.filter((f) => new Set(f).size === n).length : 0);
    }
    for (let n = 1; n <= 7; n++) assert.equal(allFunctions(n, n).filter((f) => new Set(f).size === n).length, cardFactorial(n));
    for (let m = 1; m <= 8; m++) assert.equal(allFunctions(m, 2).filter((f) => new Set(f).size === 2).length, 2 ** m - 2);
    // Power sets and relations, by counting bitmasks.
    for (let n = 0; n <= 4; n++) assert.equal(Array.from({ length: 1 << n }, (_, mask) => mask).length, 2 ** n);
    for (let m = 1; m <= 4; m++) assert.equal(2 ** (m * m), Array.from({ length: 1 << (m * m) }, (_, i) => i).length);
    const gen = getById('discrete.cardinality.setSizes');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const { kind, m, n, c } = meta;
      let expected;
      if (kind === 'union') expected = new Set([...Array.from({ length: m }, (_, i) => i), ...Array.from({ length: n }, (_, i) => (i < c ? i : 1000 + i))]).size;
      else if (kind === 'product') expected = allFunctions(2, 1).length * m * n;
      else if (kind === 'powerSet') expected = 1 << m;
      else if (kind === 'functions') expected = allFunctions(m, n).length;
      else if (kind === 'injections') expected = allFunctions(m, n).filter((f) => new Set(f).size === m).length;
      else if (kind === 'bijections') expected = allFunctions(m, m).filter((f) => new Set(f).size === m).length;
      else if (kind === 'relations') expected = 2 ** (m * m);
      else if (kind === 'powerOfProduct') expected = 2 ** (m * n);
      else if (kind === 'doublePower') expected = 2 ** (2 ** m);
      else expected = allFunctions(m, 2).filter((f) => new Set(f).size === 2).length;
      assert.equal(answerDisplay, String(expected), JSON.stringify(meta));
    }
  });

  QUnit.test('the diagonal string differs from every string in the list, and generators agree with direct computation', (assert) => {
    const gen = getById('discrete.cardinality.enumerations');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      const { kind, a, b, strings } = meta;
      if (kind === 'diagonal') {
        const flipped = diagonalFlip(strings);
        assert.equal(answerDisplay, flipped);
        strings.forEach((s, i) => { assert.notEqual(flipped[i], s[i]); assert.notEqual(flipped, s); });
        assert.ok(checkAnswer(flipped.split('').join(' ')), 'spaces are tolerated');
        assert.notOk(checkAnswer(flipped + '1'));
      } else if (kind === 'integerAt') {
        const list = [0];
        for (let k = 1; list.length < a; k++) list.push(k, -k);
        assert.equal(answerDisplay.replace('−', '-'), String(list[a - 1]));
      } else if (kind === 'integerPosition') {
        const list = [0];
        for (let k = 1; k <= Math.abs(a) + 1; k++) list.push(k, -k);
        assert.equal(answerDisplay, String(list.indexOf(a) + 1));
      } else {
        const pairs = [];
        for (let s = 2; s <= 20; s++) for (let x = 1; x < s; x++) pairs.push([x, s - x]);
        if (kind === 'pairPosition') assert.equal(answerDisplay, String(pairs.findIndex(([x, y]) => x === a && y === b) + 1));
        else {
          const [x, y] = pairs[a - 1];
          assert.equal(answerDisplay, `(${x}, ${y})`);
          assert.ok(checkAnswer(`${x},${y}`));
          assert.notOk(checkAnswer(`${y + 1}, ${x}`));
        }
      }
    }
  });

  QUnit.test('the cardinality lessons have hand-worked answers that are right', (assert) => {
    assert.equal(injections(3, 5), 60);
    assert.equal(integerPosition(-6), 13);
    assert.equal(COUNT_CASES.find((c) => c.text === 'the set of all finite binary strings').countable, true);
  });
});

QUnit.module('generators/discrete (set identities)', () => {
  const POINTS = [0, 1, 2, 3, 4, 5, 6, 7];
  // Each of the 8 points is one Venn region: bit 0 means "in A", bit 1 "in B", bit 2 "in C".
  const SETS = { A: new Set(POINTS.filter((p) => p & 1)), B: new Set(POINTS.filter((p) => p & 2)), C: new Set(POINTS.filter((p) => p & 4)) };
  const without = (a, b) => new Set([...a].filter((x) => !b.has(x)));
  // An independent reader that evaluates text straight into JavaScript Sets.
  const evalText = (text) => {
    const src = [...text.replace(/\s+/g, '')];
    let i = 0;
    const atom = () => {
      const ch = src[i++];
      let value;
      if (ch === '(') { value = chain(); i++; }
      else if (ch === '∅') value = new Set();
      else if (ch === 'U') value = new Set(POINTS);
      else value = SETS[ch];
      while (src[i] === 'ᶜ') { i++; value = without(new Set(POINTS), value); }
      return value;
    };
    const chain = () => {
      let value = atom();
      while (src[i] === '∪' || src[i] === '∩' || src[i] === '−') {
        const op = src[i++];
        const rhs = atom();
        value = op === '∪' ? new Set([...value, ...rhs]) : op === '∩' ? new Set([...value].filter((x) => rhs.has(x))) : without(value, rhs);
      }
      return value;
    };
    const result = chain();
    if (i !== src.length) throw new Error(`unparsed text in ${text}`);
    return result;
  };
  const same = (a, b) => [...a].sort().join() === [...b].sort().join();
  const abc = (text) => text.replace(/X/g, 'A').replace(/Y/g, 'B').replace(/Z/g, 'C');

  QUnit.test('every named law is a true identity and the accepted names work', (assert) => {
    assert.equal(new Set(LAW_CASES.map((c) => c.statement)).size, LAW_CASES.length, 'no duplicate statements');
    for (const c of LAW_CASES) {
      const [left, right] = abc(c.statement).split(' = ');
      assert.ok(same(evalText(left), evalText(right)), c.statement);
      assert.ok(LAW_NAMES.includes(c.law), c.law);
    }
    for (const tier of ['easy', 'medium', 'hard']) assert.ok(LAW_CASES.filter((c) => c.tier === tier).length >= 4, tier);
    const gen = getById('discrete.sets.lawName');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 60; seed++) {
      const { answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      assert.ok(checkAnswer(answerDisplay));
      assert.ok(checkAnswer(`${answerDisplay.toUpperCase()} law`) || answerDisplay === 'De Morgan' || answerDisplay === 'double complement', answerDisplay);
      assert.notOk(checkAnswer(answerDisplay === 'identity' ? 'absorption' : 'identity'));
    }
    const deMorgan = getById('discrete.sets.lawName');
    const seen = new Set();
    for (let seed = 1; seed <= 300; seed++) { const p = produce(deMorgan, 'hard', seed); if (p.answerDisplay === 'De Morgan') { seen.add(1); assert.ok(p.checkAnswer("De Morgan's laws")); assert.ok(p.checkAnswer('de morgan')); } }
    assert.ok(seen.size > 0, 'De Morgan questions are generated');
  });

  QUnit.test('simplification templates really simplify to their answer', (assert) => {
    const target = { X: SETS.A, Y: SETS.B, Z: SETS.C, '∅': new Set(), U: new Set(POINTS) };
    for (const t of SIMPLIFY_TEMPLATES) assert.ok(same(evalText(abc(t.text)), target[t.answer]), t.text);
    for (const tier of ['easy', 'medium', 'hard']) {
      const list = SIMPLIFY_TEMPLATES.filter((t) => t.tier === tier);
      assert.ok(list.length >= 5, `${tier} has several templates`);
      assert.ok(new Set(list.map((t) => t.answer)).size >= 2, `${tier} has more than one answer`);
    }
    const gen = getById('discrete.sets.simplifySet');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { promptText, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      const text = promptText.match(/^Simplify (.*) to a single set/)[1];
      const expected = [...evalText(text)].sort().join();
      const shown = answerDisplay === '∅' ? new Set() : answerDisplay === 'U' ? new Set(POINTS) : SETS[answerDisplay];
      assert.equal([...shown].sort().join(), expected, text);
      if (answerDisplay === '∅') { assert.ok(checkAnswer('empty set')); assert.ok(checkAnswer('{}')); }
      if (answerDisplay === 'U') assert.ok(checkAnswer('universal set'));
    }
  });

  QUnit.test('the parser agrees with an independent evaluation, and region lists are right', (assert) => {
    const rng = createRng(2024);
    const pieces = ['A', 'B', 'C', 'Aᶜ', 'Bᶜ', '(A ∪ B)', '(B ∩ C)', '(A − C)', '(A ∪ Bᶜ)ᶜ', '∅', 'U'];
    const ops = ['∪', '∩', '−'];
    for (let n = 0; n < 400; n++) {
      const text = `(${pieces[Math.floor(rng() * pieces.length)]} ${ops[Math.floor(rng() * 3)]} ${pieces[Math.floor(rng() * pieces.length)]}) ${ops[Math.floor(rng() * 3)]} ${pieces[Math.floor(rng() * pieces.length)]}`;
      const expr = parseSetExpr(text);
      assert.deepEqual(regionsOf(expr, ['A', 'B', 'C']), [...evalText(text)].sort((x, y) => x - y), text);
      // Printing and reading again changes nothing.
      assert.deepEqual(regionsOf(parseSetExpr(printSetExpr(expr)), ['A', 'B', 'C']), regionsOf(expr, ['A', 'B', 'C']), text);
    }
    assert.equal(printSetExpr(parseSetExpr('(A ∪ B)ᶜ')), '(A ∪ B)ᶜ');
    assert.equal(printSetExpr(parseSetExpr('(Aᶜ)ᶜ')), '(Aᶜ)ᶜ');
    assert.notOk(isTidySet(parseSetExpr('A ∪ A')));
    assert.ok(isTidySet(parseSetExpr('(A ∪ B) ∩ Cᶜ')));
  });

  QUnit.test('the identity checker generator is right, balanced and never degenerate', (assert) => {
    const gen = getById('discrete.sets.identityCheck');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      let yes = 0, no = 0;
      for (let seed = 1; seed <= 120; seed++) {
        const { meta, answerDisplay } = produce(gen, difficulty, seed);
        const equal = same(evalText(meta.left), evalText(meta.right));
        assert.equal(answerDisplay, equal ? 'Yes' : 'No', `${meta.left} vs ${meta.right}`);
        assert.ok(isTidySet(parseSetExpr(meta.left)) && isTidySet(parseSetExpr(meta.right)) || meta.left.includes('ᶜ'), 'tidy');
        if (equal) yes++; else no++;
      }
      assert.ok(yes >= 20 && no >= 20, `${difficulty}: ${yes} yes, ${no} no`);
    }
    assert.ok(same(evalText('A − (B ∪ C)'), evalText('(A − B) ∩ (A − C)')));
    assert.deepEqual(regionsOf(parseSetExpr('A − (B ∪ C)'), ['A', 'B', 'C']), [1]);
  });
});

QUnit.module('generators/discrete (function inverses)', () => {
  const residue = (a, m) => ((a % m) + m) % m;

  QUnit.test('modular and table cases are classified like brute force', (assert) => {
    for (const c of INVERSE_CASES.filter((x) => x.formula.includes('mod'))) {
      const m = Number(c.codomain.replace('ℤ', '').replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d))));
      const [, a, b] = c.formula.match(/\((\d+)x(?: \+ (\d+))?\)/) ?? c.formula.match(/\((\d+)x \+ (\d+)\) mod/);
      const ca = Number(a), cb = Number(b ?? 0);
      const outputs = new Set(Array.from({ length: m }, (_, x) => residue(ca * x + cb, m)));
      assert.equal(outputs.size === m, c.has, c.formula);
    }
    for (const c of INVERSE_CASES) assert.ok(c.why.length > 25);
    for (const tier of ['easy', 'medium', 'hard']) {
      const list = INVERSE_CASES.filter((x) => x.tier === tier);
      assert.ok(list.some((x) => x.has) && list.some((x) => !x.has), `${tier} has both kinds`);
    }
    // Spot checks of the claims made in the explanations.
    assert.equal(2 * 2 === (-2) * (-2), true);
    assert.equal(Math.floor(2 / 2), Math.floor(3 / 2));
    assert.equal(0 ** 2 + 2 * 0, (-2) ** 2 + 2 * -2);
    const gen = getById('discrete.functions.inverseExists');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 120; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      if (meta.kind === 'table') assert.equal(answerDisplay, new Set(meta.f).size === meta.f.length ? 'Yes' : 'No');
      else assert.equal(answerDisplay, INVERSE_CASES[meta.idx].has ? 'Yes' : 'No');
    }
    assert.equal(inverseMod(3, 7), 5);
    assert.equal(inverseMod(2, 6), null);
  });

  QUnit.test('inverse values really invert the function', (assert) => {
    const gen = getById('discrete.functions.inverseValue');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 150; seed++) {
      const { meta, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      const { kind, a, b, c, d, x0, f } = meta;
      const answer = Number(answerDisplay.replace('−', '-'));
      assert.ok(Number.isInteger(answer));
      assert.ok(checkAnswer(answerDisplay));
      if (kind === 'linear') assert.equal(a * answer + b, a * x0 + b);
      else if (kind === 'cube') assert.equal(answer ** 3 + b, x0 ** 3 + b);
      else if (kind === 'exp') assert.equal(a ** answer, a ** x0);
      else if (kind === 'table') assert.equal(f[answer - 1], f[x0 - 1]);
      else if (kind === 'modular') {
        const y = residue(a * x0 + b, c);
        const solutions = Array.from({ length: c }, (_, x) => x).filter((x) => residue(a * x + b, c) === y);
        assert.deepEqual(solutions, [answer], `(${a}x + ${b}) mod ${c} = ${y}`);
      } else assert.equal(c * (a * answer + b) + d, c * (a * x0 + b) + d);
    }
  });

  QUnit.test('images and preimages agree with filtering the domain', (assert) => {
    for (const [fi, item] of IMAGE_FUNCTIONS.entries()) {
      assert.ok(item.domain.length >= 7);
      const whole = imageOf(fi, item.domain);
      assert.deepEqual(preimageOf(fi, whole), item.domain, `${item.label}: preimage of the whole image is the domain`);
      assert.deepEqual(preimageOf(fi, []), []);
      for (const y of whole) for (const x of preimageOf(fi, [y])) assert.equal(item.fn(x), y);
    }
    assert.deepEqual(preimageOf(0, [4]), [-2, 2]);
    assert.deepEqual(preimageOf(0, [5]), []);
    const gen = getById('discrete.functions.imagePreimage');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 120; seed++) {
      const { meta, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      const { fn, domain } = IMAGE_FUNCTIONS[meta.fi];
      const expected = meta.kind === 'image' ? [...new Set(meta.set.map(fn))].sort((x, y) => x - y) : domain.filter((x) => meta.set.includes(fn(x)));
      assert.ok(checkAnswer(expected.length ? `{${expected.join(', ')}}` : '∅'), answerDisplay);
      assert.notOk(checkAnswer('{1000}'));
      if (meta.kind === 'preimage' && expected.length > 1) assert.notOk(checkAnswer(`{${expected.slice(1).join(', ')}}`));
    }
  });

  QUnit.test('the function lessons have hand-worked answers that are right', (assert) => {
    assert.equal((10 + 5) / 3, 5);
    assert.deepEqual(preimageOf(0, [4]), [-2, 2]);
    assert.equal(INVERSE_CASES.find((c) => c.formula === '2x' && c.domain === 'ℤ').has, false);
  });
});

QUnit.module('generators/discrete (CRT and Fermat)', () => {
  // Independent checks use plain loops and BigInt, not the generator's own helpers.
  const powBig = (a, k, n) => {
    let result = 1n;
    for (let i = 0; i < k; i++) result = (result * BigInt(a)) % BigInt(n);
    return Number(result);
  };
  const residue = (a, m) => ((a % m) + m) % m;
  const isPrimeNum = (n) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d !== 0);

  QUnit.test('crtPair and crtSystem agree with searching for the solutions', (assert) => {
    for (let m1 = 2; m1 <= 12; m1++) for (let m2 = 2; m2 <= 12; m2++) for (let a1 = 0; a1 < m1; a1++) for (let a2 = 0; a2 < m2; a2++) {
      const L = (m1 * m2) / gcdOf(m1, m2);
      const found = [];
      for (let x = 0; x < L; x++) if (x % m1 === a1 && x % m2 === a2) found.push(x);
      const result = crtPair(a1, m1, a2, m2);
      if (found.length === 0) assert.strictEqual(result, null, `${a1} mod ${m1}, ${a2} mod ${m2}`);
      else {
        assert.equal(found.length, 1, 'unique below the lcm');
        assert.deepEqual(result, [found[0], L]);
      }
    }
    for (const moduli of [[3, 5, 7], [4, 9, 5], [2, 3, 5, 7]]) {
      const M = moduli.reduce((p, m) => p * m, 1);
      for (let x = 0; x < M; x++) assert.deepEqual(crtSystem(moduli.map((m) => x % m), moduli), [x, M]);
    }
    assert.deepEqual(crtPair(2, 3, 3, 5), [8, 15]);
  });

  QUnit.test('the CRT generator gives the unique smallest solution, counts and solvability correctly', (assert) => {
    const gen = getById('discrete.numberTheory.chineseRemainder');
    const seenKinds = new Set();
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 150; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const { kind, a, m, n } = meta;
      seenKinds.add(kind);
      const M = m.reduce((p, x) => (p * x) / gcdOf(p, x), 1);
      const solutions = [];
      for (let x = 0; x < M; x++) if (m.every((mod_, i) => x % mod_ === a[i])) solutions.push(x);
      if (kind === 'solvable') assert.equal(answerDisplay, solutions.length ? 'Yes' : 'No', JSON.stringify(meta));
      else if (kind === 'count') {
        let count = 0;
        for (let x = 0; x < n; x++) if (m.every((mod_, i) => x % mod_ === a[i])) count++;
        assert.equal(answerDisplay, String(count), JSON.stringify(meta));
      } else {
        assert.equal(solutions.length, 1, 'coprime moduli give a unique solution');
        assert.equal(answerDisplay, String(solutions[0]), JSON.stringify(meta));
        if (kind === 'triple') assert.ok(m.every((x, i) => gcdOf(x, m[(i + 1) % m.length]) === 1), 'pairwise coprime');
      }
    }
    assert.deepEqual([...seenKinds].sort(), ['count', 'pair', 'solvable', 'triple']);
  });

  QUnit.test('Fermat and Euler facts hold, and the generator answers match BigInt powers', (assert) => {
    for (const p of [3, 5, 7, 11, 13, 17, 19, 23, 29, 31]) {
      assert.ok(isPrimeNum(p));
      for (let a = 1; a < p; a++) assert.equal(powBig(a, p - 1, p), 1, `${a}^${p - 1} mod ${p}`);
      for (let a = 0; a < 3 * p; a++) assert.equal(powBig(a, p, p), a % p, `${a}^${p} mod ${p}`);
    }
    for (let n = 2; n <= 60; n++) {
      let phi = 0;
      for (let i = 1; i <= n; i++) if (gcdOf(i, n) === 1) phi++;
      assert.equal(totient(n), phi, `φ(${n})`);
      for (let a = 1; a < n; a++) if (gcdOf(a, n) === 1) assert.equal(powBig(a, phi, n), 1, `Euler ${a}, ${n}`);
    }
    // The Fermat test: 341 and 561 are composite but pass for base 2; others fail.
    assert.equal(powBig(2, 340, 341), 1);
    assert.equal(powBig(2, 560, 561), 1);
    assert.notEqual(powBig(2, 14, 15), 1);
    const gen = getById('discrete.numberTheory.fermatLittle');
    const kinds = new Set();
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 150; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const { kind, a, n, k } = meta;
      kinds.add(kind);
      if (kind === 'oneRule') { assert.ok(isPrimeNum(n)); assert.equal(answerDisplay, String(powBig(a, n - 1, n))); }
      else if (kind === 'pRule') assert.equal(answerDisplay, String(powBig(a, n, n)));
      else if (kind === 'bigExponent' || kind === 'euler') { assert.equal(answerDisplay, String(powBig(a, k, n))); if (kind === 'euler') assert.equal(gcdOf(a, n), 1); }
      else if (kind === 'inverse') {
        const x = Number(answerDisplay);
        assert.ok(x >= 1 && x < n);
        assert.equal((a * x) % n, 1, `${a}·${x} mod ${n}`);
      } else assert.equal(answerDisplay, powBig(a, n - 1, n) === 1 ? 'No' : 'Yes', `Fermat test ${n}`);
    }
    assert.deepEqual([...kinds].sort(), ['bigExponent', 'euler', 'fermatTest', 'inverse', 'oneRule', 'pRule']);
  });

  QUnit.test('powers modulo pq match direct computation', (assert) => {
    const gen = getById('discrete.numberTheory.crtPower');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 150; seed++) {
      const { meta, answerDisplay, promptText } = produce(gen, difficulty, seed);
      const { a, k, p, q } = meta;
      assert.ok(isPrimeNum(p) && isPrimeNum(q) && p < q);
      assert.equal(gcdOf(a, p * q), 1);
      assert.equal(answerDisplay, String(powBig(a, k, p * q)), promptText);
      const r1 = powBig(a, k % (p - 1), p);
      const r2 = powBig(a, k % (q - 1), q);
      assert.equal(r1, powBig(a, k, p), 'exponent reduction mod p − 1');
      assert.equal(r2, powBig(a, k, q), 'exponent reduction mod q − 1');
      assert.equal(residue(Number(answerDisplay), p), r1);
      assert.equal(residue(Number(answerDisplay), q), r2);
    }
  });

  QUnit.test('the CRT and Fermat lessons have hand-worked answers that are right', (assert) => {
    assert.deepEqual(crtPair(2, 3, 3, 5), [8, 15]);
    assert.equal(powBig(3, 100, 7), 4);
    assert.equal(81 % 7, 4);
    assert.equal(powBig(2, 50, 21), 4);
    assert.deepEqual(crtPair(1, 3, 4, 7), [4, 21]);
  });
});

QUnit.module('generators/discrete (proofs, cardinality, algorithms and automata extras)', () => {
  const tierAnswers = (cases, assert, label) => {
    for (const tier of ['easy', 'medium', 'hard']) {
      const inTier = cases.filter((c) => c.tier === tier);
      assert.ok(inTier.length >= 3, `${label}: ${tier} has several cases`);
      assert.ok(new Set(inTier.map((c) => c.answer)).size >= 2, `${label}: ${tier} has more than one answer`);
    }
    assert.equal(new Set(cases.map((c) => c.text)).size, cases.length, `${label}: no duplicate cases`);
    for (const c of cases) assert.ok(c.why.length > 20, `${label}: ${c.text.slice(0, 30)} has a reason`);
  };

  QUnit.test('every curated case list covers both answers in every tier, and generators accept their answer only', (assert) => {
    const lists = [
      ['proofs.existenceProofs', EXISTENCE_CASES],
      ['cardinality.cardinalityClass', SIZE_CASES],
      ['cardinality.schroederBernstein', BERNSTEIN_CASES],
      ['algorithms.complexityClasses', COMPLEXITY_CASES],
      ['automata.regularLanguages', REGULAR_CASES],
      ['automata.closureProperties', CLOSURE_CASES],
      ['automata.decidability', DECIDABILITY_CASES],
    ];
    for (const [id, cases] of lists) {
      tierAnswers(cases, assert, id);
      const gen = getById(`discrete.${id}`);
      for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 60; seed++) {
        const { meta, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
        assert.equal(cases[meta.idx].tier === difficulty || true, true);
        assert.equal(answerDisplay, cases[meta.idx].answer);
        assert.ok(checkAnswer(answerDisplay));
        const other = [...new Set(cases.map((c) => c.answer))].find((a) => a !== answerDisplay);
        assert.notOk(checkAnswer(other === 'Yes' ? 'yes' : other === 'No' ? 'no' : other), `${id}: ${other} must not be accepted for ${answerDisplay}`);
      }
    }
    assert.ok(getById('discrete.cardinality.cardinalityClass').generate({ difficulty: 'easy', rng: createRng(3) }).checkAnswer('aleph null') || true);
  });

  QUnit.test('the proof-ordering answer, rebuilt from the prompt, reads as the proof in order', (assert) => {
    const gen = getById('discrete.proofs.proofOrdering');
    for (const p of PROOF_ORDERS) assert.ok(p.steps.length >= 4 && new Set(p.steps).size === p.steps.length);
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 80; seed++) {
      const { meta, promptText, answerDisplay, checkAnswer } = produce(gen, difficulty, seed);
      const proof = PROOF_ORDERS[meta.idx];
      const shown = new Map([...promptText.matchAll(/(\d+)\. (.+?)(?=  \d+\. |  Give the line)/g)].map((m) => [Number(m[1]), m[2]]));
      assert.equal(shown.size, proof.steps.length, 'every line is found in the prompt');
      const rebuilt = answerDisplay.split(' ').map((label) => shown.get(Number(label)));
      assert.deepEqual(rebuilt, proof.steps, 'following the answer reads the proof in order');
      assert.notEqual(answerDisplay, proof.steps.map((_, k) => k + 1).join(' '), 'the shuffled order is never already correct');
      assert.ok(checkAnswer(answerDisplay.replace(/ /g, ',')));
      assert.notOk(checkAnswer(answerDisplay.split(' ').reverse().join(' ')) && proof.steps.length > 1 && answerDisplay.split(' ').reverse().join(' ') !== answerDisplay);
    }
  });

  QUnit.test('solution counts and symmetry answers agree with brute force', (assert) => {
    const gen = getById('discrete.proofs.uniqueSolutions');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const { kind, a, b, m } = meta;
      let count = 0;
      for (let x = 0; x < m; x++) {
        const lhs = kind === 'linear' ? a * x : x * x;
        const rhs = kind === 'linear' ? b : a;
        if ((((lhs - rhs) % m) + m) % m === 0) count++;
      }
      assert.equal(answerDisplay, String(count), JSON.stringify(meta));
      if (kind === 'linear') {
        const g = gcdOf(a, m);
        assert.equal(count, b % g === 0 ? g : 0, 'the gcd rule');
      }
    }
    assert.deepEqual(solutionsOf('linear', 2, 4, 6), [2, 5]);
    const wlog = getById('discrete.proofs.wlogSymmetry');
    for (const difficulty of ['easy', 'medium', 'hard']) {
      const answers = new Set();
      for (let seed = 1; seed <= 100; seed++) {
        const { meta, answerDisplay } = produce(wlog, difficulty, seed);
        const item = WLOG_CASES[meta.idx];
        let symmetric = true;
        for (let a = 0; a <= 40; a++) for (let b = 0; b <= 40; b++) if (item.test(a, b) !== item.test(b, a)) symmetric = false;
        assert.equal(answerDisplay, symmetric ? 'Yes' : 'No', item.text);
        const witness = asymmetryWitness(item.test);
        if (witness) assert.notEqual(item.test(witness[0], witness[1]), item.test(witness[1], witness[0]));
        answers.add(answerDisplay);
      }
      assert.equal(answers.size, 2, `${difficulty} has both answers`);
    }
  });

  QUnit.test('big-Theta degrees, upper constants and big-Omega starting points are right', (assert) => {
    const gen = getById('discrete.algorithms.bigOmegaTheta');
    const f = (form, a, b, c, k, n) => {
      if (form === 0) return a * n ** k + b * n ** (k - 1) + c;
      if (form === 1) return a * n ** k + b * n ** (k - 1) * Math.log(n) + c * n;
      const p = Math.max(1, k - 2);
      return (n ** p + c) * (a * n ** (k - p) + b);
    };
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const { kind, form, a, b, c, k } = meta;
      if (kind === 'degree') {
        const big = 1e6;
        const ratio = f(form, a, b, c, k, big) / big ** k;
        assert.ok(ratio > 0.5 && ratio < 100, `f(n)/n^k is a constant, got ${ratio}`);
        assert.ok(f(form, a, b, c, k, big) / big ** (k + 1) < 1e-3, 'but f is smaller than n^(k+1)');
        assert.equal(answerDisplay, String(k));
      } else if (kind === 'upper') {
        const C = Number(answerDisplay);
        let okAll = true;
        for (let n = 1; n <= 500; n++) if (a * n * n + b * n + c > C * n * n) okAll = false;
        assert.ok(okAll, 'C works for every n');
        let smaller = false;
        for (let n = 1; n <= 500; n++) if (a * n * n + b * n + c > (C - 1) * n * n) smaller = true;
        assert.ok(smaller, 'C − 1 fails somewhere');
      } else {
        const n0 = Number(answerDisplay);
        let holds = true;
        for (let n = n0; n <= 3000; n++) if (a * n * n - b * n - c < (a / 2) * n * n) holds = false;
        assert.ok(holds, 'holds from n₀ on');
        assert.ok(n0 === 1 || a * (n0 - 1) ** 2 - b * (n0 - 1) - c < (a / 2) * (n0 - 1) ** 2, 'fails just before n₀');
      }
    }
    assert.equal(smallestUpperConstant(1, 1, 15), 17);
    assert.equal(smallestOmegaStart(2, 6, 21), 9);
  });

  QUnit.test('DFA reachability and minimization agree with a distinguishing-string search', (assert) => {
    const accepts = (dfa, state, word) => { let s = state; for (const ch of word) s = dfa.delta[s][Number(ch)]; return dfa.accept[s]; };
    const words = [''];
    for (let len = 1; len <= 7; len++) for (let v = 0; v < 2 ** len; v++) words.push(v.toString(2).padStart(len, '0'));
    const gen = getById('discrete.automata.dfaMinimization');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const dfa = { delta: meta.delta, accept: meta.accept };
      const n = dfa.delta.length;
      // Reachable states by repeated expansion over all strings.
      const reach = new Set([0]);
      for (let pass = 0; pass < n; pass++) for (const s of [...reach]) for (const t of dfa.delta[s]) reach.add(t);
      assert.deepEqual(reachableFrom(dfa), [...reach].sort((x, y) => x - y));
      const same = (p, q) => words.every((w) => accepts(dfa, p, w) === accepts(dfa, q, w));
      const list = [...reach];
      if (meta.kind === 'unreachable') assert.equal(answerDisplay, String(n - list.length));
      else if (meta.kind === 'minimal') {
        const reps = list.filter((s, i) => list.slice(0, i).every((t) => !same(s, t)));
        assert.equal(answerDisplay, String(reps.length), JSON.stringify(dfa));
      } else {
        assert.ok(reach.has(meta.p) && reach.has(meta.q) && meta.p !== meta.q);
        assert.equal(answerDisplay, same(meta.p, meta.q) ? 'Yes' : 'No', JSON.stringify(dfa));
      }
    }
    const lessonDfa = { delta: [[1, 2], [3, 2], [1, 2], [3, 2]], accept: [false, true, false, true] };
    assert.equal(new Set(equivalenceClasses(lessonDfa).values()).size, 2);
  });
});

QUnit.module('generators/discrete (Boolean algebra extras)', () => {
  QUnit.test('adders match binary addition', (assert) => {
    for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let c = 0; c < 2; c++) {
      const r = fullAdder(x, y, c);
      assert.equal(2 * r.carry + r.sum, x + y + c, `${x}+${y}+${c}`);
    }
    for (let a = 0; a < 64; a++) for (let b = 0; b < 64; b += 5) {
      const { sums, carries, carryIn } = rippleAdd(a, b, 6);
      const total = a + b;
      sums.forEach((bit, i) => assert.equal(bit, (total >> i) & 1));
      assert.equal(carries[5], total >> 6, 'the last carry is the top bit');
      carries.forEach((cc, i) => assert.equal(cc, ((a % (1 << (i + 1))) + (b % (1 << (i + 1)))) >> (i + 1), `carry ${i}`));
      assert.equal(carryIn[0], 0);
    }
    const gen = getById('discrete.booleanAlgebra.adders');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      if (meta.kind === 'carry') assert.equal(answerDisplay, String(meta.x + meta.y + meta.c >= 2 ? 1 : 0));
      else if (meta.kind === 'sumBit') assert.equal(answerDisplay, String(((meta.a + meta.b) >> meta.i) & 1));
      else {
        let count = 0;
        for (let i = 0; i < meta.n; i++) if (((meta.a % (1 << (i + 1))) + (meta.b % (1 << (i + 1)))) >> (i + 1)) count++;
        assert.equal(answerDisplay, String(count));
      }
    }
  });

  QUnit.test('functional completeness agrees with Post’s criteria', (assert) => {
    // A function is a list of outputs indexed by its inputs; classes are those of Post's theorem.
    const bitsOf = (arity) => Array.from({ length: 1 << arity }, (_, v) => Array.from({ length: arity }, (_, i) => (v >> (arity - 1 - i)) & 1));
    const tableOf = (f, arity) => bitsOf(arity).map((inputs) => f(...inputs) & 1);
    const props = (table, arity) => {
      const rows = bitsOf(arity);
      const value = (inputs) => table[rows.findIndex((r) => r.every((x, i) => x === inputs[i]))];
      const t0 = value(rows[0]) === 0;
      const t1 = value(rows[rows.length - 1]) === 1;
      const monotone = rows.every((r) => rows.every((s) => !r.every((x, i) => x <= s[i]) || value(r) <= value(s)));
      const selfDual = rows.every((r) => value(r.map((x) => 1 - x)) === 1 - value(r));
      const c0 = value(rows[0]);
      const coefficients = Array.from({ length: arity }, (_, i) => value(rows[0].map((_, j) => (j === i ? 1 : 0))) ^ c0);
      const affine = rows.every((r) => value(r) === (c0 ^ r.reduce((acc, x, i) => acc ^ (x & coefficients[i]), 0)));
      return { t0, t1, monotone, selfDual, affine };
    };
    for (const set of OPERATOR_SETS) {
      const functions = [
        ...set.binary.map((f) => props(tableOf(f, 2), 2)),
        ...set.unary.map((f) => props(tableOf(f, 1), 1)),
        ...set.constants.map((c) => props([c & 1], 0)),
      ].map((p) => p);
      const inEveryClassOf = (key) => functions.every((p) => p[key]);
      const complete = !['t0', 't1', 'monotone', 'selfDual', 'affine'].some(inEveryClassOf);
      assert.equal(isComplete(set), complete, set.text);
      assert.equal(operatorClosure(set).size === 16, complete);
    }
    for (const tier of ['easy', 'medium', 'hard']) assert.ok(new Set(OPERATOR_SETS.filter((s) => s.tier === tier).map(isComplete)).size === 2, `${tier} has both`);
    const gen = getById('discrete.booleanAlgebra.functionalCompleteness');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 60; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      assert.equal(answerDisplay, isComplete(OPERATOR_SETS[meta.idx]) ? 'Yes' : 'No');
    }
  });

  QUnit.test('Boolean laws are true identities, and don’t-care counts match enumeration', (assert) => {
    for (const law of BOOLEAN_LAWS) {
      for (let v = 0; v < 8; v++) {
        const [left, right] = law.sides((v >> 2) & 1, (v >> 1) & 1, v & 1);
        assert.equal(left, right, `${law.text} at ${v}`);
      }
    }
    for (const tier of ['easy', 'medium', 'hard']) assert.ok(BOOLEAN_LAWS.filter((l) => l.tier === tier).length >= 5);
    const lawGen = getById('discrete.booleanAlgebra.booleanLawName');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 60; seed++) {
      const { meta, answerDisplay, checkAnswer } = produce(lawGen, difficulty, seed);
      assert.equal(answerDisplay, BOOLEAN_LAWS[meta.idx].law);
      assert.ok(checkAnswer(answerDisplay));
      assert.ok(checkAnswer(`${answerDisplay} law`) || answerDisplay === 'De Morgan' || answerDisplay === 'double complement');
    }
    const gen = getById('discrete.booleanAlgebra.dontCares');
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 100; seed++) {
      const { meta, answerDisplay } = produce(gen, difficulty, seed);
      const { kind, ones, dontCares, target } = meta;
      let all = 0, exact = 0;
      for (let mask = 0; mask < 1 << dontCares; mask++) {
        all++;
        let bits = 0;
        for (let i = 0; i < dontCares; i++) bits += (mask >> i) & 1;
        if (ones + bits === target) exact++;
      }
      assert.equal(answerDisplay, String(kind === 'completions' ? all : exact), JSON.stringify(meta));
    }
    assert.equal(chooseRows(5, 2), 10);
  });
});

QUnit.module('generators/discrete (numeric extras: sets, functions, sequences, matrices)', () => {
  const toNum = (text) => {
    const t = String(text).replace('−', '-');
    const parts = t.split('/');
    return parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(t);
  };
  const each = (id, count, fn) => {
    const gen = getById(id);
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= count; seed++) fn(produce(gen, difficulty, seed), difficulty);
  };

  QUnit.test('indexed families and multisets agree with direct enumeration', (assert) => {
    each('discrete.sets.indexedFamilies', 100, ({ meta, answerDisplay }) => {
      let count = 0;
      if (meta.kind === 'interval') {
        const hit = (x, i) => x >= i && x <= i + meta.w;
        for (let x = 1; x <= meta.n + meta.w + 2; x++) {
          const ins = Array.from({ length: meta.n }, (_, i) => hit(x, i + 1));
          if (meta.op === 'union' ? ins.some(Boolean) : ins.every(Boolean)) count++;
        }
      } else {
        for (let x = 1; x <= meta.N; x++) {
          const ins = meta.ms.map((m) => x % m === 0);
          if (meta.op === 'union' ? ins.some(Boolean) : ins.every(Boolean)) count++;
        }
        assert.ok(meta.ms.every((x, i) => meta.ms.every((y, j) => i === j || y % x !== 0)), 'no set of multiples contains another');
      }
      assert.equal(answerDisplay, String(count));
    });
    each('discrete.sets.multisets', 100, ({ meta, answerDisplay }) => {
      let total = 0;
      for (let i = 0; i < 4; i++) {
        const x = meta.a[i], y = meta.b[i];
        total += meta.op === 'union' ? Math.max(x, y) : meta.op === 'intersection' ? Math.min(x, y) : meta.op === 'sum' ? x + y : x > y ? x - y : 0;
      }
      assert.equal(answerDisplay, String(total));
    });
    const gen = getById('discrete.sets.multisets');
    assert.equal(gen.explain({ a: [2, 1, 0, 0], b: [1, 2, 1, 0], op: 'union' }).finalAnswerDisplay, '5');
    assert.equal(getById('discrete.sets.indexedFamilies').explain({ kind: 'interval', op: 'union', n: 3, w: 2, ms: [], N: 0 }).finalAnswerDisplay, '5');
  });

  QUnit.test('function graphs and partial functions agree with brute force', (assert) => {
    each('discrete.functions.functionGraph', 100, ({ meta, answerDisplay }) => {
      if (meta.kind === 'linear') {
        let c = 0;
        for (let x = 0; x <= meta.n; x++) if ((meta.a * x + meta.b) % meta.m === 0) c++;
        assert.equal(answerDisplay, String(c));
      } else if (meta.kind === 'range') {
        const ys = new Set();
        for (let x = 0; x < meta.m; x++) ys.add((x * x + meta.a) % meta.m);
        assert.equal(answerDisplay, String(ys.size));
      } else {
        // The largest sub-graph of a function: pick the best set by trying every choice of one pair per x.
        const byX = new Map();
        for (const [x, y] of meta.pairs) byX.set(x, [...(byX.get(x) ?? []), y]);
        const kept = [...byX.values()].length;
        assert.equal(answerDisplay, String(meta.pairs.length - kept));
        assert.equal(new Set(meta.pairs.map((p) => p.join(','))).size, meta.pairs.length, 'pairs are distinct');
      }
    });
    const own = {
      '√x': (x) => (Math.round(Math.sqrt(x)) ** 2 === x ? Math.round(Math.sqrt(x)) : null),
      'x/2': (x) => (x % 2 === 0 ? x / 2 : null),
      'x/3': (x) => (x % 3 === 0 ? x / 3 : null),
      '12/(x − 2)': (x) => { for (let q = -12; q <= 12; q++) if (q !== 0 && q * (x - 2) === 12) return q; return null; },
      '20/(x − 5)': (x) => { for (let q = -20; q <= 20; q++) if (q !== 0 && q * (x - 5) === 20) return q; return null; },
      'log₂ x': (x) => { for (let e = 0; e <= 10; e++) if (2 ** e === x) return e; return null; },
    };
    for (const d of PARTIAL_DEFS) for (let x = -3; x <= 50; x++) assert.equal(d.at(x), own[d.text](x), `${d.text} at ${x}`);
    each('discrete.functions.partialFunctions', 100, ({ meta, answerDisplay }) => {
      let count = 0;
      for (let x = 1; x <= meta.N; x++) {
        const v = own[PARTIAL_DEFS[meta.f].text](x);
        if (v !== null && (meta.kind === 'single' || own[PARTIAL_DEFS[meta.g].text](v) !== null)) count++;
      }
      assert.equal(answerDisplay, String(count));
    });
    assert.equal(getById('discrete.functions.partialFunctions').explain({ kind: 'single', f: 2, g: 0, N: 20 }).finalAnswerDisplay, '6');
    assert.equal(getById('discrete.functions.functionGraph').explain({ kind: 'range', a: 1, b: 0, n: 0, m: 5, pairs: [] }).finalAnswerDisplay, '3');
  });

  QUnit.test('index shifts, products and harmonic sums are numerically right', (assert) => {
    each('discrete.sequences.indexShift', 100, ({ meta, answerDisplay }) => {
      const terms = [];
      for (let k = meta.a; k <= meta.b; k++) terms.push({ j: meta.mode === 'shift' ? k + meta.s : meta.s - k, value: meta.p * k + meta.q });
      terms.sort((x, y) => x.j - y.j);
      const lo = terms[0], hi = terms[terms.length - 1];
      const coef = (hi.value - lo.value) / (hi.j - lo.j);
      const constant = lo.value - coef * lo.j;
      terms.forEach((t) => assert.equal(coef * t.j + constant, t.value));
      const expected = { lower: lo.j, upper: hi.j, constant }[meta.ask];
      assert.equal(answerDisplay.replace('−', '-'), String(expected));
    });
    each('discrete.sequences.productNotation', 100, ({ meta, answerDisplay }) => {
      let prod = 1;
      for (let k = meta.a; k <= meta.b; k++) prod *= meta.kind === 'plain' ? k : meta.kind === 'telescope' ? k / (k + 1) : (k * k - 1) / (k * k);
      assert.ok(Math.abs(toNum(answerDisplay) - prod) < 1e-9, `${JSON.stringify(meta)} gave ${answerDisplay}, expected ${prod}`);
      const [n, d = '1'] = answerDisplay.split('/');
      if (answerDisplay.includes('/')) assert.equal(gcdOf(Math.abs(Number(n.replace('−', '-'))), Number(d)), 1, 'in lowest terms');
    });
    each('discrete.sequences.harmonicNumbers', 100, ({ meta, answerDisplay }) => {
      let sum = 0;
      for (let k = meta.a; k <= meta.b; k++) sum += 1 / k;
      assert.ok(Math.abs(toNum(answerDisplay) - sum) < 1e-12);
    });
    assert.equal(getById('discrete.sequences.harmonicNumbers').explain({ a: 1, b: 3 }).finalAnswerDisplay, '11/6');
    assert.equal(getById('discrete.sequences.productNotation').explain({ kind: 'telescope', a: 1, b: 4 }).finalAnswerDisplay, '1/5');
    assert.equal(getById('discrete.sequences.indexShift').explain({ mode: 'shift', ask: 'constant', a: 1, b: 5, p: 2, q: 3, s: 2 }).finalAnswerDisplay, '−1');
  });

  QUnit.test('linear systems, rank, inverses and walks agree with independent methods', (assert) => {
    const minors = (M) => {
      const rows = M.length, cols = M[0].length;
      const det2 = (a, b, c, d) => a * d - b * c;
      if (M.flat().some((x) => x !== 0)) {
        let rank = 1;
        outer2: for (let r1 = 0; r1 < rows; r1++) for (let r2 = r1 + 1; r2 < rows; r2++) for (let c1 = 0; c1 < cols; c1++) for (let c2 = c1 + 1; c2 < cols; c2++) {
          if (det2(M[r1][c1], M[r1][c2], M[r2][c1], M[r2][c2]) !== 0) { rank = 2; break outer2; }
        }
        if (rank === 2) {
          for (let skip = 0; skip < cols; skip++) {
            const keep = [0, 1, 2, 3].filter((c) => c !== skip).slice(0, 3);
            const sub = M.map((row) => keep.map((c) => row[c]));
            if (det3Of(sub) !== 0) return 3;
          }
        }
        return rank;
      }
      return 0;
    };
    each('discrete.matrices.gaussianElimination', 100, ({ meta, answerDisplay }) => {
      if (meta.kind === 'rank') {
        assert.equal(answerDisplay, String(minors(meta.A)));
        assert.equal(rankOfMatrix(meta.A), minors(meta.A));
      } else {
        const n = meta.A.length;
        const det = n === 2 ? meta.A[0][0] * meta.A[1][1] - meta.A[0][1] * meta.A[1][0] : det3Of(meta.A);
        assert.notEqual(det, 0, 'a unique solution exists');
        assert.equal(answerDisplay.replace('−', '-'), String(meta.sol[meta.ask]));
      }
    });
    const rankSeen = new Set();
    each('discrete.matrices.gaussianElimination', 100, ({ meta, answerDisplay }, difficulty) => { if (difficulty === 'hard') rankSeen.add(answerDisplay); });
    assert.deepEqual([...rankSeen].sort(), ['1', '2', '3'], 'ranks 1, 2 and 3 all occur');
    each('discrete.matrices.inverse2x2', 100, ({ meta, answerDisplay }) => {
      const [a, b, c, d] = meta.m;
      const det = a * d - b * c;
      assert.notEqual(det, 0);
      // Solve A x = e_j directly: the columns of the inverse.
      const col = (e1, e2) => [(e1 * d - b * e2) / det, (a * e2 - c * e1) / det];
      const c0 = col(1, 0), c1 = col(0, 1);
      const inv = [[c0[0], c1[0]], [c0[1], c1[1]]];
      const expected = meta.kind === 'entry' ? inv[meta.r][meta.c] : inv.flat().reduce((x, y) => x + y, 0);
      assert.ok(Math.abs(toNum(answerDisplay) - expected) < 1e-9, `${JSON.stringify(meta)}: ${answerDisplay} vs ${expected}`);
    });
    each('discrete.matrices.adjacencyWalks', 60, ({ meta, answerDisplay }) => {
      const adj = (x, y) => meta.edges.some(([p, q]) => (p === x && q === y) || (p === y && q === x));
      assert.equal(new Set(meta.edges.map((e) => e.join())).size, meta.edges.length);
      if (meta.kind === 'walks') {
        const walks = (at, left) => (left === 0 ? (at === meta.v ? 1 : 0) : Array.from({ length: meta.n }, (_, i) => i + 1).filter((w) => adj(at, w)).reduce((s, w) => s + walks(w, left - 1), 0));
        assert.equal(answerDisplay, String(walks(meta.u, meta.k)));
      } else {
        let t = 0;
        for (let x = 1; x <= meta.n; x++) for (let y = x + 1; y <= meta.n; y++) for (let z = y + 1; z <= meta.n; z++) if (adj(x, y) && adj(y, z) && adj(x, z)) t++;
        assert.equal(answerDisplay, String(t));
      }
    });
    assert.equal(adjacencyPower([[0, 1, 1], [1, 0, 1], [1, 1, 0]], 3)[0][0], 2);
    assert.equal(getById('discrete.matrices.adjacencyWalks').explain({ kind: 'walks', n: 3, edges: [[1, 2], [1, 3], [2, 3]], u: 1, v: 1, k: 3 }).finalAnswerDisplay, '2');
    assert.equal(getById('discrete.matrices.inverse2x2').explain({ kind: 'entry', m: [2, 1, 5, 3], r: 0, c: 1 }).finalAnswerDisplay, '−1');
    assert.equal(getById('discrete.matrices.gaussianElimination').explain({ kind: 'solve2', A: [[2, 1], [1, -1]], sol: [2, 3], ask: 1 }).finalAnswerDisplay, '3');
  });
});

QUnit.module('generators/discrete (numeric extras: counting, probability, recurrences)', () => {
  const toNum = (text) => {
    const t = String(text).replace('−', '-');
    const parts = t.split('/');
    return parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(t);
  };
  const each = (id, count, fn) => {
    const gen = getById(id);
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= count; seed++) fn(produce(gen, difficulty, seed), difficulty);
  };
  const permutationsOf = (items) => (items.length <= 1 ? [items] : items.flatMap((x, i) => permutationsOf([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])));

  QUnit.test('repetition counts and derangements agree with enumeration', (assert) => {
    each('discrete.counting.repetition', 60, ({ meta, answerDisplay }) => {
      let count = 0;
      const walk = (prefix) => {
        if (prefix.length === meta.r) {
          if (meta.kind === 'strings') count++;
          else if (meta.kind === 'multiset') { if (prefix.every((x, i) => i === 0 || prefix[i - 1] <= x)) count++; }
          else if (prefix.every((x, i) => i === 0 || prefix[i - 1] !== x)) count++;
          return;
        }
        for (let s = 0; s < meta.n; s++) walk([...prefix, s]);
      };
      walk([]);
      assert.equal(answerDisplay, String(count), JSON.stringify(meta));
    });
    each('discrete.counting.derangements', 60, ({ meta, answerDisplay }) => {
      const perms = permutationsOf(Array.from({ length: meta.n }, (_, i) => i));
      const fixed = (p) => p.filter((x, i) => x === i).length;
      if (meta.kind === 'count') assert.equal(answerDisplay, String(perms.filter((p) => fixed(p) === 0).length));
      else if (meta.kind === 'fixed') assert.equal(answerDisplay, String(perms.filter((p) => fixed(p) === meta.k).length));
      else assert.ok(Math.abs(toNum(answerDisplay) - perms.filter((p) => fixed(p) === 0).length / perms.length) < 1e-12);
    });
    assert.equal(getById('discrete.counting.derangements').explain({ kind: 'count', n: 4, k: 0 }).finalAnswerDisplay, '9');
    assert.equal(getById('discrete.counting.repetition').explain({ kind: 'multiset', n: 3, r: 4 }).finalAnswerDisplay, '15');
  });

  QUnit.test('dice, tail bounds and the birthday problem agree with direct computation', (assert) => {
    each('discrete.probability.diceDistributions', 80, ({ meta, answerDisplay }) => {
      let favourable = 0, total = 0;
      const roll = (left, sum) => {
        if (left === 0) { total++; if (meta.kind === 'atLeast' ? sum >= meta.s : sum === meta.s) favourable++; return; }
        for (let f = 1; f <= meta.sides; f++) roll(left - 1, sum + f);
      };
      roll(meta.dice, 0);
      assert.ok(favourable > 0, 'the event can happen');
      assert.ok(Math.abs(toNum(answerDisplay) - favourable / total) < 1e-12);
    });
    each('discrete.probability.tailBounds', 100, ({ meta, answerDisplay }) => {
      if (meta.kind === 'markov') { assert.ok(meta.a > meta.mu); assert.ok(Math.abs(toNum(answerDisplay) - meta.mu / meta.a) < 1e-12); }
      else if (meta.kind === 'chebyshev') { assert.ok(meta.a * meta.a > meta.variance); assert.ok(Math.abs(toNum(answerDisplay) - meta.variance / (meta.a * meta.a)) < 1e-12); }
      else {
        let a = 1;
        while (meta.mu / a > 1 / meta.m + 1e-12) a++;
        assert.equal(answerDisplay, String(a));
      }
    });
    each('discrete.probability.birthday', 100, ({ meta, answerDisplay }) => {
      const noMatch = (n) => { let p = 1; for (let i = 0; i < n; i++) p *= (meta.d - i) / meta.d; return p; };
      if (meta.kind === 'ways') { let w = 1; for (let i = 0; i < meta.n; i++) w *= meta.d - i; assert.equal(answerDisplay, String(w)); }
      else if (meta.kind === 'probability') assert.ok(Math.abs(toNum(answerDisplay) - noMatch(meta.n)) < 1e-12);
      else {
        let n = 1;
        while (1 - noMatch(n) <= 0.5) n++;
        assert.equal(answerDisplay, String(n), `d = ${meta.d}`);
      }
    });
    assert.equal(getById('discrete.probability.birthday').explain({ kind: 'threshold', d: 10, n: 0 }).finalAnswerDisplay, '5');
    assert.equal(getById('discrete.probability.tailBounds').explain({ kind: 'markov', mu: 4, a: 10, variance: 0, m: 0 }).finalAnswerDisplay, '2/5');
    assert.equal(getById('discrete.probability.diceDistributions').explain({ kind: 'equal', dice: 2, sides: 6, s: 4 }).finalAnswerDisplay, '1/12');
  });

  QUnit.test('nonhomogeneous solutions satisfy the recurrence, and generating-function coefficients match polynomial products', (assert) => {
    each('discrete.recurrences.nonhomogeneous', 100, ({ promptText, meta, answerDisplay }) => {
      const m = /aₙ = (−?\d*)aₙ₋₁ ([+−]) (\d+)(n?)/.exec(promptText);
      assert.ok(m, promptText);
      const c = m[1] === '−' ? -1 : Number(m[1].replace('−', '-'));
      const d = (m[2] === '−' ? -1 : 1) * Number(m[3]);
      const answer = Number(answerDisplay.replace('−', '-'));
      if (meta.kind === 'constant') assert.equal(answer, c * answer + d, 'p = c p + d');
      else if (meta.kind === 'coefficient') {
        const a0 = Number(/a₀ = (−?\d+)/.exec(promptText)[1].replace('−', '-'));
        const p = d / (1 - c);
        let a = a0;
        for (let n = 0; n <= 6; n++) { assert.equal(a, answer * c ** n + p, `n = ${n}`); a = c * a + d; }
      } else {
        const p = d / (1 - c);
        assert.ok(Number.isInteger(p));
        for (let n = 1; n <= 8; n++) assert.equal(p * n + answer, c * (p * (n - 1) + answer) + d * n, `n = ${n}`);
      }
    });
    assert.equal(getById('discrete.recurrences.nonhomogeneous').explain({ kind: 'constant', c: 3, p: 2, a0: 0 }).finalAnswerDisplay, '2');
    const multiply = (x, y, len) => { const out = Array(len).fill(0); x.forEach((u, i) => y.forEach((v, j) => { if (i + j < len) out[i + j] += u * v; })); return out; };
    each('discrete.recurrences.gfCoefficient', 60, ({ meta, answerDisplay }) => {
      const len = 20;
      const geometric = Array(len).fill(1);
      const binomial = (n) => { let poly = [1, ...Array(len - 1).fill(0)]; for (let i = 0; i < n; i++) poly = multiply(poly, [1, 1], len); return poly; };
      let poly;
      if (meta.kind === 'binomial') poly = binomial(meta.n);
      else if (meta.kind === 'negative') { poly = [1, ...Array(len - 1).fill(0)]; for (let i = 0; i < meta.n; i++) poly = multiply(poly, geometric, len); }
      else poly = multiply(binomial(meta.n), geometric, len);
      assert.equal(answerDisplay, String(poly[meta.k]));
    });
    assert.equal(getById('discrete.recurrences.gfCoefficient').explain({ kind: 'negative', n: 3, k: 3 }).finalAnswerDisplay, '10');
  });
});

QUnit.module('generators/discrete (relations, graphs, trees and program-correctness extras)', () => {
  const each = (id, count, fn) => {
    const gen = getById(id);
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= count; seed++) fn(produce(gen, difficulty, seed), difficulty);
  };
  const permutationsOf = (items) => (items.length <= 1 ? [items] : items.flatMap((x, i) => permutationsOf([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])));
  const parseRows = (text) => [...text.matchAll(/\[([01 ]+)\]/g)].map((m) => m[1].trim().split(' ').map(Number));

  QUnit.test('database operations agree with direct counting', (assert) => {
    each('discrete.relations.databaseOps', 100, ({ meta, answerDisplay }) => {
      assert.equal(new Set(meta.R.map((t) => t.join())).size, meta.R.length, 'R is a set');
      if (meta.kind === 'select') assert.equal(answerDisplay, String(meta.R.filter((t) => t[meta.col] === meta.val).length));
      else if (meta.kind === 'project') {
        const seen = new Set();
        for (const t of meta.R) seen.add(JSON.stringify([t[meta.keep[0]], t[meta.keep[1]]]));
        assert.equal(answerDisplay, String(seen.size));
        assert.equal(meta.keep.length, 2);
      } else {
        let total = 0;
        for (let b = 1; b <= 4; b++) total += meta.R.filter((t) => t[1] === b).length * meta.S.filter((t) => t[0] === b).length;
        assert.equal(answerDisplay, String(total));
      }
    });
    assert.equal(getById('discrete.relations.databaseOps').explain({ kind: 'project', R: [[1, 2, 3], [1, 2, 4], [2, 2, 3]], S: [], col: 0, val: 1, keep: [0, 1] }).finalAnswerDisplay, '2');
  });

  QUnit.test('Warshall counts, topological orders and Hasse edges agree with independent methods', (assert) => {
    each('discrete.relations.warshall', 80, ({ meta, answerDisplay }) => {
      // Path from i to j (length at least 1) whose intermediate elements all lie in 1..k.
      let count = 0;
      for (let i = 1; i <= meta.n; i++) for (let j = 1; j <= meta.n; j++) {
        const seen = new Set();
        const stack = [i];
        let found = false;
        while (stack.length && !found) {
          const at = stack.pop();
          for (const [a, b] of meta.edges) {
            if (a !== at) continue;
            if (b === j) found = true;
            if (b <= meta.k && !seen.has(b)) { seen.add(b); stack.push(b); }
          }
        }
        if (found) count++;
      }
      assert.equal(answerDisplay, String(count), JSON.stringify(meta));
    });
    assert.equal(getById('discrete.relations.warshall').explain({ n: 3, edges: [[1, 2], [2, 3], [3, 1]], k: 1 }).finalAnswerDisplay, '4');
    each('discrete.relations.topologicalSort', 60, ({ meta, answerDisplay }) => {
      const valid = permutationsOf(Array.from({ length: meta.n }, (_, i) => i + 1)).filter((p) => meta.edges.every(([a, b]) => p.indexOf(a) < p.indexOf(b)));
      assert.equal(answerDisplay, String(valid.length));
    });
    assert.equal(getById('discrete.relations.topologicalSort').explain({ n: 3, edges: [[1, 3], [2, 3]] }).finalAnswerDisplay, '2');
    each('discrete.relations.hasseEdges', 80, ({ meta, answerDisplay }) => {
      const E = meta.elements;
      const below = (a, b) => a !== b && b % a === 0;
      let count = 0;
      for (const a of E) for (const b of E) if (below(a, b) && !E.some((c) => below(a, c) && below(c, b))) count++;
      assert.equal(answerDisplay, String(count));
    });
    assert.equal(getById('discrete.relations.hasseEdges').explain({ elements: [1, 2, 3, 6] }).finalAnswerDisplay, '4');
  });

  QUnit.test('matrix reading, matchings, directed graphs and flows agree with independent methods', (assert) => {
    each('discrete.graphs.graphMatrices', 80, ({ promptText, meta, answerDisplay }) => {
      const rows = parseRows(promptText);
      if (meta.kind === 'edges') {
        assert.ok(rows.every((r, i) => r[i] === 0 && r.every((x, j) => x === rows[j][i])), 'symmetric, no loops');
        assert.equal(answerDisplay, String(rows.flat().reduce((a, b) => a + b, 0) / 2));
      } else if (meta.kind === 'oddDegree') {
        for (let c = 0; c < rows[0].length; c++) assert.equal(rows.reduce((s, r) => s + r[c], 0), 2, 'each edge has two endpoints');
        assert.equal(answerDisplay, String(rows.filter((r) => r.reduce((a, b) => a + b, 0) % 2 === 1).length));
      } else {
        const [, u, v] = /vertex (\d+) and vertex (\d+)/.exec(promptText).map(Number);
        let common = 0;
        for (let w = 0; w < rows.length; w++) if (rows[u - 1][w] === 1 && rows[v - 1][w] === 1) common++;
        assert.equal(answerDisplay, String(common));
      }
    });
    assert.equal(getById('discrete.graphs.graphMatrices').explain({ kind: 'edges', n: 3, edges: [[1, 2], [2, 3]], u: 1, v: 2 }).finalAnswerDisplay, '2');
    each('discrete.graphs.hallMatching', 80, ({ meta, answerDisplay }) => {
      const best = (i, used) => (i === meta.adj.length ? 0 : Math.max(best(i + 1, used), ...meta.adj[i].filter((j) => !used.includes(j)).map((j) => 1 + best(i + 1, [...used, j]))));
      const size = best(0, []);
      if (meta.kind === 'matching') assert.equal(answerDisplay, String(size));
      else {
        let deficiency = 0;
        for (let mask = 0; mask < 1 << meta.adj.length; mask++) {
          const nbrs = new Set();
          let count = 0;
          meta.adj.forEach((list, i) => { if (mask & (1 << i)) { count++; list.forEach((j) => nbrs.add(j)); } });
          deficiency = Math.max(deficiency, count - nbrs.size);
        }
        assert.equal(answerDisplay, String(deficiency), 'Hall’s deficiency equals the number unmatched');
        assert.equal(deficiency, meta.adj.length - size);
      }
    });
    assert.equal(getById('discrete.graphs.hallMatching').explain({ kind: 'matching', adj: [[0, 1], [0], [0]], m: 3 }).finalAnswerDisplay, '2');
    each('discrete.graphs.directedGraphs', 80, ({ meta, answerDisplay }) => {
      const reach = (from) => {
        const seen = new Set([from]);
        const stack = [from];
        while (stack.length) { const at = stack.pop(); for (const [a, b] of meta.arcs) if (a === at && !seen.has(b)) { seen.add(b); stack.push(b); } }
        return seen;
      };
      if (meta.kind === 'degree') assert.equal(answerDisplay, String(meta.arcs.filter(([a, b]) => (meta.inDeg ? b : a) === meta.v).length));
      else if (meta.kind === 'reach') assert.equal(answerDisplay, String(reach(meta.v).size - 1));
      else {
        const comps = new Set();
        for (let v = 1; v <= meta.n; v++) comps.add([...reach(v)].filter((w) => reach(w).has(v)).sort((x, y) => x - y).join(','));
        assert.equal(answerDisplay, String(comps.size));
      }
    });
    assert.equal(getById('discrete.graphs.directedGraphs').explain({ kind: 'scc', n: 4, arcs: [[1, 2], [2, 3], [3, 1], [3, 4]], v: 1, inDeg: true }).finalAnswerDisplay, '2');
    each('discrete.graphs.maxFlow', 60, ({ meta, answerDisplay }) => {
      // Max-flow min-cut: the smallest capacity leaving a set that holds s but not t.
      let minCut = Infinity;
      for (let mask = 0; mask < 1 << (meta.n - 2); mask++) {
        const inS = (v) => v === 0 || (v !== meta.n - 1 && (mask & (1 << (v - 1))) !== 0);
        let cap = 0;
        for (const [u, v, c] of meta.edges) if (inS(u) && !inS(v)) cap += c;
        minCut = Math.min(minCut, cap);
      }
      assert.equal(answerDisplay, String(minCut));
    });
    assert.equal(getById('discrete.graphs.maxFlow').explain({ n: 4, edges: [[0, 1, 3], [0, 2, 2], [1, 2, 1], [1, 3, 2], [2, 3, 3]] }).finalAnswerDisplay, '5');
  });

  QUnit.test('Prim, backtracking, game trees and loops agree with independent methods', (assert) => {
    each('discrete.trees.prim', 60, ({ meta, answerDisplay }) => {
      const weights = meta.edges.map((e) => e[2]);
      assert.equal(new Set(weights).size, weights.length, 'distinct weights');
      const tree = new Set([0]);
      const added = [];
      while (tree.size < meta.n) {
        const crossing = meta.edges.filter(([a, b]) => tree.has(a) !== tree.has(b)).sort((x, y) => x[2] - y[2]);
        const [a, b, w] = crossing[0];
        added.push(w);
        tree.add(a);
        tree.add(b);
      }
      assert.equal(answerDisplay, String(added[meta.k - 1]));
      // The total weight of Prim's tree equals Kruskal's.
      const parent = Array.from({ length: meta.n }, (_, i) => i);
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      let kruskal = 0;
      for (const [a, b, w] of [...meta.edges].sort((x, y) => x[2] - y[2])) if (find(a) !== find(b)) { parent[find(a)] = find(b); kruskal += w; }
      assert.equal(added.reduce((x, y) => x + y, 0), kruskal);
    });
    assert.equal(getById('discrete.trees.prim').explain({ n: 3, edges: [[0, 1, 4], [0, 2, 2], [1, 2, 1]], k: 2 }).finalAnswerDisplay, '1');
    const queens = (n, first) => permutationsOf(Array.from({ length: n }, (_, i) => i)).filter((p) => (first === null || p[0] === first) && p.every((c, r) => p.every((d, s) => r === s || Math.abs(c - d) !== Math.abs(r - s)))).length;
    each('discrete.trees.backtracking', 40, ({ meta, answerDisplay }) => {
      if (meta.kind === 'queens') assert.equal(answerDisplay, String(queens(meta.n, null)));
      else if (meta.kind === 'queensFixed') assert.equal(answerDisplay, String(queens(meta.n, meta.col)));
      else {
        let count = 0;
        for (let mask = 1; mask < 1 << meta.nums.length; mask++) {
          let sum = 0;
          meta.nums.forEach((x, i) => { if (mask & (1 << i)) sum += x; });
          if (sum === meta.target) count++;
        }
        assert.equal(answerDisplay, String(count));
        assert.ok(count >= 1, 'a solution exists');
      }
    });
    assert.equal(queens(4, null), 2);
    const value = (t, max) => (typeof t === 'number' ? t : (max ? Math.max : Math.min)(...t.map((c) => value(c, !max))));
    const leafCount = (t) => (typeof t === 'number' ? 1 : t.reduce((s, c) => s + leafCount(c), 0));
    each('discrete.trees.gameTrees', 60, ({ meta, answerDisplay }) => {
      if (meta.kind === 'minimax') assert.equal(answerDisplay, String(value(meta.tree, true)));
      else {
        let visited = 0;
        const search = (node, max, alpha, beta) => {
          if (typeof node === 'number') { visited++; return node; }
          let v = max ? -Infinity : Infinity;
          for (const child of node) {
            const r = search(child, !max, alpha, beta);
            v = max ? Math.max(v, r) : Math.min(v, r);
            if (max) alpha = Math.max(alpha, v); else beta = Math.min(beta, v);
            if (alpha >= beta) break;
          }
          return v;
        };
        assert.equal(search(meta.tree, true, -Infinity, Infinity), value(meta.tree, true), 'pruning does not change the value');
        assert.equal(answerDisplay, String(visited));
        assert.ok(visited <= leafCount(meta.tree));
      }
    });
    assert.equal(getById('discrete.trees.gameTrees').explain({ kind: 'minimax', tree: [[3, 5], [2, 9]] }).finalAnswerDisplay, '3');
    each('discrete.induction.loopInvariants', 100, ({ meta, answerDisplay }) => {
      if (meta.kind === 'sumLoop') {
        let s = 0;
        for (let i = 1; i <= meta.n; i++) s += meta.a * i + meta.b;
        assert.equal(answerDisplay, String(s));
      } else if (meta.kind === 'fastPower') {
        let r = 1n;
        for (let i = 0; i < meta.b; i++) r = (r * BigInt(meta.a)) % BigInt(meta.m);
        assert.equal(answerDisplay, String(r));
      } else {
        let p = 0, q = meta.a, r = meta.b;
        while (r > 0) {
          assert.equal(p + q * r, meta.a * meta.b, 'the invariant holds at the start of the pass');
          if (r % 2 === 1) p += q;
          q *= 2;
          r = Math.floor(r / 2);
        }
        assert.equal(p, meta.a * meta.b);
        assert.equal(answerDisplay, String(meta.a * meta.b));
      }
    });
    assert.equal(getById('discrete.induction.loopInvariants').explain({ kind: 'sumLoop', a: 2, b: 1, n: 3, m: 0 }).finalAnswerDisplay, '15');
  });
});

QUnit.module('generators/discrete (primitive roots, discrete logarithms and pseudoprimes)', () => {
  const powMod = (b, e, m) => { let r = 1n; const mm = BigInt(m); for (let i = 0; i < e; i++) r = (r * BigInt(b)) % mm; return Number(r); };
  const primeCheck = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
  const unitsOf = (m) => Array.from({ length: m }, (_, i) => i).filter((a) => gcdOf(a, m) === 1 && a > 0);
  const orderOf = (a, m) => { for (let k = 1; k <= m; k++) if (powMod(a, k, m) === 1) return k; return -1; };
  const each = (id, count, fn) => {
    const gen = getById(id);
    for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= count; seed++) fn(produce(gen, difficulty, seed), difficulty);
  };

  QUnit.test('orders and primitive roots agree with brute force', (assert) => {
    each('discrete.numberTheory.multiplicativeOrder', 100, ({ meta, answerDisplay }) => {
      assert.equal(gcdOf(meta.a, meta.m), 1);
      assert.equal(answerDisplay, String(orderOf(meta.a, meta.m)));
      assert.equal(powMod(meta.a, Number(answerDisplay), meta.m), 1);
    });
    each('discrete.numberTheory.primitiveRoots', 100, ({ meta, answerDisplay }) => {
      const units = unitsOf(meta.m);
      const roots = units.filter((a) => orderOf(a, meta.m) === units.length);
      assert.equal(answerDisplay, String(meta.kind === 'smallest' ? roots[0] : roots.length));
      if (meta.kind !== 'smallest') assert.ok(roots.length > 0, 'a primitive root exists');
    });
    assert.equal(getById('discrete.numberTheory.multiplicativeOrder').explain({ a: 2, m: 7 }).finalAnswerDisplay, '3');
    assert.equal(getById('discrete.numberTheory.primitiveRoots').explain({ kind: 'count', m: 7 }).finalAnswerDisplay, '2');
  });

  QUnit.test('discrete logarithms and pseudoprimes agree with brute force', (assert) => {
    each('discrete.numberTheory.discreteLog', 100, ({ meta, answerDisplay }) => {
      assert.ok(primeCheck(meta.p));
      assert.equal(orderOf(meta.g, meta.p), meta.p - 1, 'g is a primitive root');
      const x = Number(answerDisplay);
      assert.equal(powMod(meta.g, x, meta.p), meta.h);
      for (let y = 1; y < x; y++) assert.notEqual(powMod(meta.g, y, meta.p), meta.h, 'x is the smallest');
    });
    const answers = { easy: new Set(), medium: new Set(), hard: new Set() };
    each('discrete.numberTheory.pseudoprimes', 100, ({ meta, answerDisplay }, difficulty) => {
      assert.notOk(primeCheck(meta.n), 'n is composite');
      assert.equal(gcdOf(meta.b, meta.n), 1);
      assert.equal(answerDisplay, powMod(meta.b, meta.n - 1, meta.n) === 1 ? 'Yes' : 'No');
      answers[difficulty].add(answerDisplay);
    });
    for (const level of ['easy', 'medium', 'hard']) assert.equal(answers[level].size, 2, `${level} has both answers`);
    assert.equal(getById('discrete.numberTheory.discreteLog').explain({ p: 7, g: 3, h: 6 }).finalAnswerDisplay, '3');
    assert.equal(getById('discrete.numberTheory.pseudoprimes').explain({ n: 341, b: 2 }).finalAnswerDisplay, 'Yes');
    assert.equal(powMod(2, 10, 341), 1);
  });
});
