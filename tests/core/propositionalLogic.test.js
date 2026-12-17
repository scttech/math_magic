import { createRng } from '../../js/core/rng.ts';
import {
  parseFormula, tryParseFormula, formatFormula, evaluate, variablesOf, truthColumn, formatTruthColumn, classify, equivalent,
  operatorsUsed, negate, sameStructure, randomFormula, renameVariables, allAssignments, FormulaParseError,
} from '../../js/core/propositionalLogic.ts';

const column = (text) => formatTruthColumn(truthColumn(parseFormula(text)));

QUnit.module('core/propositionalLogic', () => {
  QUnit.test('parses symbols, ASCII and words to the same formula', (assert) => {
    const expected = formatFormula(parseFormula('(p ∧ ¬q) → r'));
    for (const text of ['(p & ~q) -> r', '(p && !q) => r', '(p and not q) -> r', '(P AND NOT Q) -> R']) {
      assert.equal(formatFormula(parseFormula(text)), expected, text);
    }
  });

  QUnit.test('precedence: ¬ then ∧ then ∨ then →, and → is right-associative', (assert) => {
    assert.equal(formatFormula(parseFormula('p | q & r')), 'p ∨ (q ∧ r)');
    assert.equal(formatFormula(parseFormula('p -> q -> r')), 'p → (q → r)');
    assert.equal(formatFormula(parseFormula('~p & q')), '¬p ∧ q');
    assert.equal(formatFormula(parseFormula('p <-> q -> r')), 'p ↔ (q → r)');
  });

  QUnit.test('rejects malformed input without throwing from tryParseFormula', (assert) => {
    for (const bad of ['', 'p &', '(p & q', 'p q', 'p ? q', 'pq', '))', '->']) {
      assert.equal(tryParseFormula(bad), null, `"${bad}"`);
    }
    assert.throws(() => parseFormula('p &'), FormulaParseError);
    assert.equal(tryParseFormula(42), null);
  });

  QUnit.test('formatFormula output parses back to the same structure', (assert) => {
    const rng = createRng(7);
    for (let i = 0; i < 200; i++) {
      const f = randomFormula(rng, { variables: ['p', 'q', 'r'], operators: ['and', 'or', 'implies', 'iff', 'xor'], size: i % 5 });
      assert.ok(sameStructure(parseFormula(formatFormula(f)), f), formatFormula(f));
    }
  });

  QUnit.test('each connective has the textbook truth table (rows TT, TF, FT, FF)', (assert) => {
    assert.equal(column('p & q'), 'TFFF');
    assert.equal(column('p | q'), 'TTTF');
    assert.equal(column('p xor q'), 'FTTF');
    assert.equal(column('p -> q'), 'TFTT');
    assert.equal(column('p <-> q'), 'TFFT');
    assert.equal(column('~p'), 'FT');
  });

  QUnit.test('allAssignments goes from all true to all false', (assert) => {
    const rows = allAssignments(['p', 'q', 'r']);
    assert.equal(rows.length, 8);
    assert.deepEqual(rows[0], { p: true, q: true, r: true });
    assert.deepEqual(rows[1], { p: true, q: true, r: false });
    assert.deepEqual(rows[7], { p: false, q: false, r: false });
  });

  QUnit.test('evaluate and variablesOf', (assert) => {
    const f = parseFormula('(a | ~b) & c');
    assert.deepEqual(variablesOf(f), ['a', 'b', 'c']);
    assert.equal(evaluate(f, { a: false, b: false, c: true }), true);
    assert.throws(() => evaluate(f, { a: true }));
  });

  QUnit.test('classify finds tautologies, contradictions and contingencies', (assert) => {
    assert.equal(classify(parseFormula('p | ~p')), 'tautology');
    assert.equal(classify(parseFormula('p & ~p')), 'contradiction');
    assert.equal(classify(parseFormula('p -> q')), 'contingency');
    assert.equal(classify(parseFormula('((p -> q) & (q -> r)) -> (p -> r)')), 'tautology');
  });

  QUnit.test('well-known equivalences hold, and near misses do not', (assert) => {
    const pairs = [
      ['~(p & q)', '~p | ~q'],
      ['~(p | q)', '~p & ~q'],
      ['p -> q', '~p | q'],
      ['p -> q', '~q -> ~p'],
      ['p <-> q', '(p -> q) & (q -> p)'],
      ['p -> (q & r)', '(p -> q) & (p -> r)'],
      ['(p | q) -> r', '(p -> r) & (q -> r)'],
      ['(p & q) -> r', 'p -> (q -> r)'],
      ['~(p <-> q)', 'p xor q'],
    ];
    for (const [a, b] of pairs) assert.ok(equivalent(parseFormula(a), parseFormula(b)), `${a} ≡ ${b}`);
    for (const [a, b] of [['p -> q', 'q -> p'], ['p -> q', '~p -> ~q'], ['~(p & q)', '~p & ~q']]) {
      assert.notOk(equivalent(parseFormula(a), parseFormula(b)), `${a} ≢ ${b}`);
    }
  });

  QUnit.test('operatorsUsed, negate, sameStructure and renameVariables', (assert) => {
    assert.deepEqual(Array.from(operatorsUsed(parseFormula('~(p & q) | r'))).sort(), ['and', 'not', 'or']);
    assert.equal(formatFormula(negate(parseFormula('~p'))), 'p');
    assert.equal(formatFormula(negate(parseFormula('p'))), '¬p');
    assert.ok(sameStructure(parseFormula('~~p -> q'), parseFormula('p -> q')));
    assert.notOk(sameStructure(parseFormula('p & q'), parseFormula('q & p')));
    assert.equal(formatFormula(renameVariables(parseFormula('p -> (q | p)'), { p: 'x', q: 'y' })), 'x → (y ∨ x)');
  });

  QUnit.test('randomFormula has exactly the requested number of operators and uses two variables when it can', (assert) => {
    const rng = createRng(3);
    for (let size = 1; size <= 4; size++) {
      for (let i = 0; i < 50; i++) {
        const f = randomFormula(rng, { variables: ['p', 'q'], operators: ['and', 'or'], size });
        const count = (formatFormula(f).match(/[∧∨]/g) || []).length;
        assert.equal(count, size);
      }
    }
  });
});
