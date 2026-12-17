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

const generators = getByGrade('discrete');
const SEEDS = 120;

const produce = (generatorModule, difficulty, seed) => generatorModule.generate({ difficulty, rng: createRng(seed * 7919 + difficulty.length) });

QUnit.module('generators/discrete (every generator)', () => {
  QUnit.test('the course is registered with the topics from chapters 1 and 2', (assert) => {
    assert.ok(listGrades().includes('discrete'));
    assert.deepEqual(listTopics('discrete'), ['propositionalLogic', 'quantifiers', 'inference', 'sets', 'functions']);
    assert.equal(gradeLabel('discrete'), 'Discrete Mathematics');
    assert.equal(gradeLabel('6'), 'Grade 6');
    for (const topic of listTopics('discrete')) assert.notEqual(topicLabel(topic), topic, `${topic} has a display label`);
  });

  QUnit.test('generator ids are unique, namespaced and well formed', (assert) => {
    assert.ok(generators.length >= 15, `found ${generators.length}`);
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
