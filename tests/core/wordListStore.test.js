import { getWordLists, addWord, removeWord, setWordList, resetCategoryToDefaults, createWordCycle, DEFAULT_WORD_LISTS } from '../../js/core/wordListStore.js';
import { createRng } from '../../js/core/rng.js';

QUnit.module('core/wordListStore', (hooks) => {
  hooks.beforeEach(() => localStorage.clear());

  QUnit.test('getWordLists seeds localStorage with defaults on first read', (assert) => {
    const lists = getWordLists();
    assert.deepEqual(lists, DEFAULT_WORD_LISTS);
    assert.ok(localStorage.getItem('mathmagic.wordLists'));
  });

  QUnit.test('addWord appends a new word to the given category', (assert) => {
    const lists = addWord('food', 'kiwi');
    assert.ok(lists.food.includes('kiwi'));
  });

  QUnit.test('addWord is case-insensitively deduped', (assert) => {
    addWord('food', 'Kiwi');
    const lists = addWord('food', 'kiwi');
    assert.equal(lists.food.filter((w) => w.toLowerCase() === 'kiwi').length, 1);
  });

  QUnit.test('addWord ignores blank input', (assert) => {
    const before = getWordLists();
    const after = addWord('food', '   ');
    assert.deepEqual(after, before);
  });

  QUnit.test('removeWord removes a word from a category', (assert) => {
    addWord('object', 'kite');
    const lists = removeWord('object', 'kite');
    assert.notOk(lists.object.includes('kite'));
  });

  QUnit.test('removeWord refuses to empty a category', (assert) => {
    let lists = getWordLists();
    for (const word of lists.object.slice(1)) {
      lists = removeWord('object', word);
    }
    assert.equal(lists.object.length, 1, 'stopped removing before the category was empty');
    const lastWord = lists.object[0];
    lists = removeWord('object', lastWord);
    assert.equal(lists.object.length, 1, 'the last word cannot be removed');
    assert.equal(lists.object[0], lastWord);
  });

  QUnit.test('setWordList replaces the entire category with the given list', (assert) => {
    const lists = setWordList('person', ['Ava', 'Liam', 'Noah']);
    assert.deepEqual(lists.person, ['Ava', 'Liam', 'Noah']);
  });

  QUnit.test('setWordList trims whitespace and drops blank entries', (assert) => {
    const lists = setWordList('person', ['  Ava ', '', '  ', 'Liam']);
    assert.deepEqual(lists.person, ['Ava', 'Liam']);
  });

  QUnit.test('setWordList de-dupes case-insensitively, keeping the first casing seen', (assert) => {
    const lists = setWordList('person', ['Ava', 'ava', 'AVA', 'Liam']);
    assert.deepEqual(lists.person, ['Ava', 'Liam']);
  });

  QUnit.test('setWordList leaves the category unchanged if the result would be empty', (assert) => {
    const before = getWordLists();
    const after = setWordList('person', ['', '   ', '\n']);
    assert.deepEqual(after.person, before.person);
  });

  QUnit.test('setWordList only touches the given category, leaving the others alone', (assert) => {
    const before = getWordLists();
    const after = setWordList('person', ['Ava', 'Liam']);
    assert.deepEqual(after.food, before.food);
    assert.deepEqual(after.object, before.object);
  });

  QUnit.test('setWordList ignores an unknown category or non-array input', (assert) => {
    const before = getWordLists();
    assert.deepEqual(setWordList('color', ['red']), before);
    assert.deepEqual(setWordList('person', 'Ava, Liam'), before);
  });

  QUnit.test('resetCategoryToDefaults restores a category after edits', (assert) => {
    addWord('person', 'ExtraPerson');
    resetCategoryToDefaults('person');
    assert.deepEqual(getWordLists().person, DEFAULT_WORD_LISTS.person);
  });

  QUnit.test('createWordCycle steps sequentially through a category, wrapping around, with no repeat before every word is used', (assert) => {
    const cycle = createWordCycle(createRng(5));
    const personList = getWordLists().person;
    const draws = Array.from({ length: personList.length * 3 }, () => cycle.next('person'));
    for (let i = 0; i < personList.length; i++) {
      assert.equal(draws[i + personList.length], draws[i], `draw ${i} repeats only after a full lap of the list`);
    }
    const firstLap = draws.slice(0, personList.length);
    assert.deepEqual(new Set(firstLap), new Set(personList), 'the first lap uses every word exactly once');
  });

  QUnit.test('createWordCycle starts at a seed-dependent position, not always index 0', (assert) => {
    const firsts = new Set();
    for (let seed = 0; seed < 20; seed++) {
      firsts.add(createWordCycle(createRng(seed)).next('object'));
    }
    assert.ok(firsts.size > 1, 'different seeds start the cycle at different words');
  });

  QUnit.test('createWordCycle is deterministic for the same rng seed', (assert) => {
    const a = createWordCycle(createRng(9));
    const b = createWordCycle(createRng(9));
    const drawsA = Array.from({ length: 10 }, () => a.next('food'));
    const drawsB = Array.from({ length: 10 }, () => b.next('food'));
    assert.deepEqual(drawsA, drawsB);
  });

  QUnit.test('createWordCycle tracks each category independently', (assert) => {
    const cycle = createWordCycle(createRng(3));
    const personFirst = cycle.next('person');
    const foodFirst = cycle.next('food');
    const personSecond = cycle.next('person');
    assert.notEqual(personFirst, foodFirst, 'different categories draw from different lists');
    assert.notEqual(personSecond, foodFirst, 'advancing one category does not skip the other');
  });
});
