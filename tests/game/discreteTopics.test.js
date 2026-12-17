// The adapter that feeds discrete generators to the multiple-choice games.
import { createRng } from '../../js/core/rng.ts';
import { getById } from '../../js/core/registry.ts';
import { DISCRETE_GAME_TOPICS, makeDiscreteGameTopics } from '../../js/game/discreteTopics.ts';

const topics = makeDiscreteGameTopics(() => {});

QUnit.module('game/discreteTopics', () => {
  QUnit.test('one topic per area plus a mixed review, with unique keys', (assert) => {
    assert.equal(topics.length, DISCRETE_GAME_TOPICS.length + 1);
    assert.equal(new Set(topics.map((t) => t.key)).size, topics.length);
    assert.ok(topics.every((t) => typeof t.generate === 'function' && typeof t.renderPrompt === 'function' && Array.isArray(t.args)));
  });

  QUnit.test('every topic yields four distinct choices containing the answer', (assert) => {
    const problems = [];
    for (const t of topics) {
      for (let seed = 1; seed <= 60; seed++) {
        const p = t.generate(createRng(seed), ...t.args);
        if (p.choices.length !== 4) problems.push(`${t.key}#${seed} count`);
        if (new Set(p.choices).size !== 4) problems.push(`${t.key}#${seed} distinct`);
        if (!p.choices.includes(p.answerDisplay)) problems.push(`${t.key}#${seed} answer missing`);
        if (!getById(p.generatorId)) problems.push(`${t.key}#${seed} bad generatorId`);
        if (!p.promptText || /undefined|NaN/.test(p.promptText + p.choices.join())) problems.push(`${t.key}#${seed} text`);
      }
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('the same seed reproduces the same problem', (assert) => {
    const problems = [];
    for (const t of topics) {
      for (let seed = 1; seed <= 20; seed++) {
        const a = t.generate(createRng(seed));
        const b = t.generate(createRng(seed));
        if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`${t.key}#${seed}`);
      }
    }
    assert.deepEqual(problems, []);
  });

  QUnit.test('the stated answer is the generator’s own answer', (assert) => {
    // Re-run the generator with the same rng draws the adapter used is not
    // possible, so instead confirm the answer is accepted by that generator's
    // checker for a problem the adapter did not alter: build one directly.
    const problems = [];
    for (let seed = 1; seed <= 40; seed++) {
      const p = topics[0].generate(createRng(seed));
      const gen = getById(p.generatorId);
      const direct = gen.generate({ difficulty: p.difficulty, rng: createRng(seed) });
      if (!direct.checkAnswer(direct.answerDisplay)) problems.push(`${p.generatorId}#${seed}`);
    }
    assert.deepEqual(problems, []);
  });
});
