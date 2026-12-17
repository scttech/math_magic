import {
  canonicalizeSet, canonicalizeElement, formatSet, sortElements, setCheckAnswer, booleanCheckAnswer, parseTruthColumn, truthColumnCheckAnswer,
  parseInteger, integerCheckAnswer, keywordCheckAnswer, formulaEquivalentCheckAnswer, formulaSameCheckAnswer, symbolicCheckAnswer,
} from '../../js/core/answerCheckers.ts';
import { parseFormula } from '../../js/core/propositionalLogic.ts';

QUnit.module('core/answerCheckers', () => {
  QUnit.test('sets ignore order, spacing, repeats and missing braces', (assert) => {
    const check = setCheckAnswer('{1, 2, 3}');
    for (const ok of ['{1,2,3}', '{ 3, 2, 1 }', '{1, 1, 2, 3}', '1, 2, 3', '{01, 2, 3.0}']) assert.ok(check(ok), ok);
    for (const bad of ['{1, 2}', '{1, 2, 3, 4}', '{1, 2, 4}', '', '{1, 2, 3', 'abc}']) assert.notOk(check(bad), `"${bad}"`);
  });

  QUnit.test('the empty set can be written several ways', (assert) => {
    const check = setCheckAnswer('∅');
    for (const ok of ['∅', '{}', '{ }', 'empty set', 'emptyset']) assert.ok(check(ok), ok);
    assert.notOk(check('{0}'));
    assert.notOk(check('{∅}'), '{∅} has one element, so it is not the empty set');
  });

  QUnit.test('nested sets and tuples compare as sets of sets and pairs', (assert) => {
    const power = setCheckAnswer('{∅, {1}, {2}, {1, 2}}');
    assert.ok(power('{{2,1}, {}, {2}, {1}}'));
    assert.ok(power('{ {1}, ∅, {1,2}, {2} }'));
    assert.notOk(power('{∅, {1}, {2}}'));
    const product = setCheckAnswer('{(1, a), (1, b), (2, a), (2, b)}');
    assert.ok(product('{(2,b),(1,a), (2, a), (1,b)}'));
    assert.notOk(product('{(a,1), (b,1), (a,2), (b,2)}'), 'order inside a pair matters');
  });

  QUnit.test('an element and a one-element set are different', (assert) => {
    assert.notEqual(canonicalizeElement('1'), canonicalizeElement('{1}'));
    assert.equal(canonicalizeElement('{2, 1}'), '{1,2}');
    assert.equal(canonicalizeElement('∅'), '{}');
    assert.equal(canonicalizeElement('{1'), null);
    assert.equal(canonicalizeSet('{{1}'), null);
    assert.equal(canonicalizeSet(5), null);
  });

  QUnit.test('formatSet and sortElements', (assert) => {
    assert.equal(formatSet([]), '∅');
    assert.equal(formatSet([1, 2, 3]), '{1, 2, 3}');
    assert.deepEqual(sortElements([10, 9, 2]), [2, 9, 10]);
    assert.throws(() => setCheckAnswer('{1,'));
  });

  QUnit.test('booleans accept true/false spellings', (assert) => {
    for (const ok of ['true', 'True', ' T ', 'yes', '1']) assert.ok(booleanCheckAnswer(true)(ok), ok);
    for (const ok of ['false', 'F', 'no', '0']) assert.ok(booleanCheckAnswer(false)(ok), ok);
    assert.notOk(booleanCheckAnswer(true)('false'));
    assert.notOk(booleanCheckAnswer(true)('maybe'));
    assert.notOk(booleanCheckAnswer(true)(''));
  });

  QUnit.test('truth columns accept TFFT in several layouts and reject the wrong length', (assert) => {
    const check = truthColumnCheckAnswer([true, false, false, true]);
    for (const ok of ['TFFT', 'tfft', 'T F F T', 'T, F, F, T', 'true false false true', '1001']) assert.ok(check(ok), ok);
    for (const bad of ['TFF', 'TFFTT', 'FTTF', '', 'TXFT']) assert.notOk(check(bad), `"${bad}"`);
    assert.deepEqual(parseTruthColumn('TF'), [true, false]);
    assert.equal(parseTruthColumn('hello'), null);
  });

  QUnit.test('integers allow thousands separators but not decimals or words', (assert) => {
    assert.equal(parseInteger('3,628,800'), 3628800);
    assert.equal(parseInteger(' -12 '), -12);
    assert.equal(parseInteger('1.5'), null);
    assert.equal(parseInteger('12 apples'), null);
    assert.equal(parseInteger('1,00'), null);
    assert.ok(integerCheckAnswer(120)('120'));
    assert.notOk(integerCheckAnswer(120)('121'));
  });

  QUnit.test('keywords ignore case, punctuation and spacing', (assert) => {
    const check = keywordCheckAnswer(['one-to-one', 'injective']);
    for (const ok of ['One-to-one', 'one to one', 'ONE  TO  ONE!', 'Injective']) assert.ok(check(ok), ok);
    assert.notOk(check('onto'));
    assert.notOk(check(''));
  });

  QUnit.test('equivalent formulas are accepted only with the allowed operators', (assert) => {
    const target = parseFormula('p -> q');
    const any = formulaEquivalentCheckAnswer(target);
    assert.ok(any('~p | q'));
    assert.ok(any('~(p & ~q)'));
    assert.ok(any('~q -> ~p'));
    assert.notOk(any('q -> p'));
    assert.notOk(any('p &'), 'unparseable text is wrong, not an error');
    const restricted = formulaEquivalentCheckAnswer(target, { allowedOperators: ['not', 'or'] });
    assert.ok(restricted('~p | q'));
    assert.ok(restricted('q | ~p'));
    assert.notOk(restricted('~(p & ~q)'), 'uses ∧, which is not allowed');
  });

  QUnit.test('same-structure checking accepts only the exact form', (assert) => {
    const check = formulaSameCheckAnswer(parseFormula('~q -> ~p'));
    assert.ok(check('!q -> !p'));
    assert.ok(check('¬q → ¬p'));
    assert.notOk(check('p -> q'), 'equivalent but not the contrapositive as written');
    assert.notOk(check('~p -> ~q'));
    assert.ok(formulaSameCheckAnswer(parseFormula('~p -> q'))('~p -> ~~q'), 'double negations are ignored');
  });

  QUnit.test('symbolic answers accept keyboard spellings and ignore spaces and parentheses', (assert) => {
    const check = symbolicCheckAnswer('∃x ∀y (x ≥ y)');
    for (const ok of ['∃x ∀y (x ≥ y)', 'exists x forall y (x >= y)', '∃x∀y x≥y', 'there exists x for all y x >= y']) assert.ok(check(ok), ok);
    assert.notOk(check('∀x ∃y (x ≥ y)'));
    assert.notOk(check('∃x ∀y (x > y)'));
    assert.ok(symbolicCheckAnswer('∃x ¬P(x)')('exists x not P(x)'));
    assert.ok(symbolicCheckAnswer('∃x ¬P(x)')('∃x ~P(x)'));
    assert.ok(symbolicCheckAnswer('∃x (x ≠ y)')('exists x (x != y)'));
  });
});
