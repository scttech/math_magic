import '../../js/generators/grade6/index.ts';
import { buildProblemSet } from '../../js/core/problemSet.ts';
import { DEFAULT_WORD_LISTS } from '../../js/core/wordListStore.ts';

const PARAMS = { grade: '6', topics: ['fractionsDecimals', 'ratiosProportions'], difficulty: 'medium', count: 8, seed: 42 };

QUnit.module('core/problemSet', (hooks) => {
  hooks.beforeEach(() => localStorage.clear());

  QUnit.test('buildProblemSet returns the requested count', (assert) => {
    const problems = buildProblemSet(PARAMS);
    assert.equal(problems.length, PARAMS.count);
  });

  QUnit.test('buildProblemSet is deterministic for the same seed', (assert) => {
    const a = buildProblemSet(PARAMS);
    const b = buildProblemSet(PARAMS);
    assert.deepEqual(
      a.map((p) => p.promptText),
      b.map((p) => p.promptText)
    );
  });

  QUnit.test('a different seed produces a different set', (assert) => {
    const a = buildProblemSet(PARAMS);
    const b = buildProblemSet({ ...PARAMS, seed: 43 });
    assert.notDeepEqual(
      a.map((p) => p.promptText),
      b.map((p) => p.promptText)
    );
  });

  QUnit.test('each problem carries its own reproducible seed (seed + index)', (assert) => {
    const problems = buildProblemSet(PARAMS);
    problems.forEach((p, i) => assert.equal(p.seed, PARAMS.seed + i));
  });

  QUnit.test('each problem is tagged with a topic from the requested set', (assert) => {
    const problems = buildProblemSet(PARAMS);
    for (const p of problems) {
      assert.ok(PARAMS.topics.includes(p.topic), `"${p.topic}" is one of the requested topics`);
    }
  });

  QUnit.test('a word-problems-only batch cycles through every person name before repeating any', (assert) => {
    const count = DEFAULT_WORD_LISTS.person.length;
    const problems = buildProblemSet({ grade: '6', topics: ['wordProblems'], difficulty: 'medium', count, seed: 100 });
    const names = problems.map((p) => DEFAULT_WORD_LISTS.person.find((name) => p.promptText.includes(name)));
    assert.ok(names.every(Boolean), 'every problem names someone from the person list');
    assert.equal(new Set(names).size, count, 'one full lap of the batch uses every name exactly once, with no repeats');
  });

  QUnit.test('the person-name cycle picks up where it left off across a second, larger batch with the same seed', (assert) => {
    const count = DEFAULT_WORD_LISTS.person.length;
    const shortRun = buildProblemSet({ grade: '6', topics: ['wordProblems'], difficulty: 'medium', count, seed: 100 });
    const longRun = buildProblemSet({ grade: '6', topics: ['wordProblems'], difficulty: 'medium', count: count + 3, seed: 100 });
    const namesShort = shortRun.map((p) => DEFAULT_WORD_LISTS.person.find((name) => p.promptText.includes(name)));
    const namesLong = longRun.slice(0, count).map((p) => DEFAULT_WORD_LISTS.person.find((name) => p.promptText.includes(name)));
    assert.deepEqual(namesLong, namesShort, 'the same seed reproduces the same per-problem names (determinism is unaffected by cycling)');
  });
});
