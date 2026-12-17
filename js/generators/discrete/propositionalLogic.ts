// Discrete Mathematics, chapter 1: propositional logic (truth values, truth
// tables, tautologies, implications and logical equivalence).
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import {
  allAssignments,
  and,
  binary,
  classify,
  evaluate,
  formatFormula,
  formatTruthColumn,
  implies,
  negate,
  not,
  OP_SYMBOLS,
  parseFormula,
  randomFormula,
  renameVariables,
  truthColumn,
  v,
  variablesOf,
} from '../../core/propositionalLogic.ts';
import type { Assignment, BinaryOp, Formula } from '../../core/propositionalLogic.ts';
import {
  booleanCheckAnswer,
  formulaEquivalentCheckAnswer,
  formulaSameCheckAnswer,
  keywordCheckAnswer,
  truthColumnCheckAnswer,
} from '../../core/answerCheckers.ts';
import { COURSE, DIFFICULTIES, fillTemplate, pickVariables, randomVariableMapping, tf, trueFalseWord } from './common.ts';

const TOPIC = 'propositionalLogic';

const SYMBOL_HINT = 'Type ~ for ¬, & for ∧, | for ∨, -> for →, and <-> for ↔.';

const OPERATOR_RULES = [
  'p ∧ q is true only when both are true.',
  'p ∨ q is false only when both are false.',
  'p ⊕ q is true when exactly one of them is true.',
  'p → q is false only when p is true and q is false.',
  'p ↔ q is true when p and q have the same truth value.',
];

const assignmentText = (a: Assignment): string =>
  Object.keys(a)
    .sort()
    .map((name) => `${name} = ${tf(a[name])}`)
    .join(', ');

// --- Evaluating a formula --------------------------------------------------------

interface EvaluateMeta {
  formula: string;
  assignment: Assignment;
}

/** One line per operator in the formula, innermost first, showing the T/F values being combined. */
function evaluationSteps(formula: Formula, assignment: Assignment): string[] {
  const steps: string[] = [];
  const seen = new Set<string>();
  const valueText = (f: Formula): string => tf(evaluate(f, assignment));
  const walk = (f: Formula): void => {
    if (f.kind === 'not') {
      walk(f.operand);
      const text = formatFormula(f);
      if (!seen.has(text)) {
        seen.add(text);
        steps.push(`${text}: ¬${valueText(f.operand)} = ${valueText(f)}`);
      }
    } else if (f.kind === 'binary') {
      walk(f.left);
      walk(f.right);
      const text = formatFormula(f);
      if (!seen.has(text)) {
        seen.add(text);
        steps.push(`${text}: ${valueText(f.left)} ${OP_SYMBOLS[f.op]} ${valueText(f.right)} = ${valueText(f)}`);
      }
    }
  };
  walk(formula);
  return steps;
}

const evaluateFormula: ProblemGeneratorModule = {
  id: 'discrete.propositionalLogic.evaluateFormula',
  grade: COURSE,
  topic: TOPIC,
  label: 'Evaluating Compound Statements',
  description: 'Find the truth value of a compound statement when each variable has a known truth value.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const config = {
      easy: { count: 2, operators: ['and', 'or'] as BinaryOp[], size: 1 },
      medium: { count: 3, operators: ['and', 'or', 'implies'] as BinaryOp[], size: 2 },
      hard: { count: 3, operators: ['and', 'or', 'implies', 'iff', 'xor'] as BinaryOp[], size: 3 },
    }[difficulty as 'easy' | 'medium' | 'hard'];
    const formula = randomFormula(rng, { variables: pickVariables(rng, config.count), operators: config.operators, size: config.size });
    const assignment: Assignment = {};
    for (const name of variablesOf(formula)) assignment[name] = rng() < 0.5;
    const answer = evaluate(formula, assignment);
    const formulaText = formatFormula(formula);
    return {
      promptText: `Let ${assignmentText(assignment)}. Is the statement ${formulaText} true or false?`,
      answer,
      answerDisplay: trueFalseWord(answer),
      checkAnswer: booleanCheckAnswer(answer),
      meta: { generatorId: evaluateFormula.id, difficulty, formula: formulaText, assignment },
    };
  },
  explain(meta): Explanation {
    const { formula, assignment } = meta as unknown as EvaluateMeta;
    const parsed = parseFormula(formula);
    const answer = evaluate(parsed, assignment);
    return {
      strategy: ['Replace each variable with its truth value, then work from the innermost parentheses outward, one operator at a time.', ...OPERATOR_RULES],
      workedSteps: [`Substitute: ${assignmentText(assignment)}.`, ...evaluationSteps(parsed, assignment), `The whole statement is ${tf(answer)}.`],
      finalAnswerDisplay: trueFalseWord(answer),
    };
  },
};

// --- Truth-table columns ----------------------------------------------------------

interface TruthTableMeta {
  formula: string;
}

const rowLabel = (row: Assignment, names: readonly string[]): string => names.map((name) => tf(row[name])).join('');

const truthTableColumn: ProblemGeneratorModule = {
  id: 'discrete.propositionalLogic.truthTableColumn',
  grade: COURSE,
  topic: TOPIC,
  label: 'Truth Tables',
  description: 'Fill in the result column of a truth table.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const config = {
      easy: { count: 2, operators: ['and', 'or', 'implies'] as BinaryOp[], size: 1 },
      medium: { count: 2, operators: ['and', 'or', 'implies', 'iff', 'xor'] as BinaryOp[], size: 2 },
      hard: { count: 3, operators: ['and', 'or', 'implies', 'iff'] as BinaryOp[], size: 2 },
    }[difficulty as 'easy' | 'medium' | 'hard'];
    const formula = randomFormula(rng, { variables: pickVariables(rng, config.count), operators: config.operators, size: config.size });
    const names = variablesOf(formula);
    const column = truthColumn(formula, names);
    const rows = allAssignments(names).map((row) => rowLabel(row, names));
    return {
      promptText:
        `Build the truth table for ${formatFormula(formula)}. Its rows run in this order, with ${names.join(', ')} as the columns: ${rows.join(', ')}. ` +
        'Enter the result column as a string of T and F, such as TFFT.',
      answer: column,
      answerDisplay: formatTruthColumn(column),
      checkAnswer: truthColumnCheckAnswer(column),
      meta: { generatorId: truthTableColumn.id, difficulty, formula: formatFormula(formula) },
    };
  },
  explain(meta): Explanation {
    const parsed = parseFormula((meta as unknown as TruthTableMeta).formula);
    const names = variablesOf(parsed);
    const rows = allAssignments(names);
    return {
      strategy: [
        'List every combination of truth values, with all-true first and all-false last. With n variables there are 2ⁿ rows.',
        'Evaluate the statement on each row, then read the results from top to bottom.',
        ...OPERATOR_RULES,
      ],
      workedSteps: rows.map((row) => `${names.map((name) => `${name} = ${tf(row[name])}`).join(', ')}: ${formatFormula(parsed)} is ${tf(evaluate(parsed, row))}`),
      finalAnswerDisplay: formatTruthColumn(truthColumn(parsed, names)),
    };
  },
};

// --- Tautology, contradiction or contingency ------------------------------------------

const CLASSIFY_POOLS: Record<'easy' | 'medium' | 'hard', string[]> = {
  easy: ['p ∨ ¬p', 'p ∧ ¬p', 'p → p', 'p ↔ ¬p', 'p ∧ q', 'p ∨ q', 'p → q', 'p ⊕ p', 'p ↔ p', '¬p ∨ q'],
  medium: [
    '(p ∧ q) → p',
    'p → (p ∨ q)',
    '(p → q) ∨ (q → p)',
    '¬(p ∨ q) ∧ p',
    '(p ↔ q) ∧ (p ⊕ q)',
    '(p → q) ∧ p',
    'p ∨ (q ∧ ¬q)',
    '(p ∧ q) → (p ∨ q)',
    '(p ∨ q) → (p ∧ q)',
    'p ↔ (p ∧ (p ∨ q))',
  ],
  hard: [
    '((p → q) ∧ (q → r)) → (p → r)',
    '(p ∧ (p → q)) → q',
    '(p ∨ q) ∧ (¬p ∧ ¬q)',
    '(p → q) ∧ (p ∧ ¬q)',
    '((p ∨ q) ∧ ¬p) → q',
    '(p → q) → (q → p)',
    '(p ∧ q) ∨ (¬p ∧ r)',
    '¬(p ∧ q) ↔ (¬p ∨ ¬q)',
    '(p → (q → r)) ↔ ((p ∧ q) → r)',
    '(p ∨ q) ∧ (p → r) ∧ (q → r) ∧ ¬r',
    '(p ⊕ q) ⊕ (p ↔ q)',
  ],
};

const CLASS_ANSWERS = {
  tautology: { display: 'Tautology', accepted: ['tautology', 'a tautology'] },
  contradiction: { display: 'Contradiction', accepted: ['contradiction', 'a contradiction'] },
  contingency: { display: 'Contingency', accepted: ['contingency', 'a contingency', 'contingent'] },
};

const CLASS_MEANING = {
  tautology: 'is true on every row, so it is a tautology',
  contradiction: 'is false on every row, so it is a contradiction',
  contingency: 'is true on some rows and false on others, so it is a contingency',
};

const classifyFormula: ProblemGeneratorModule = {
  id: 'discrete.propositionalLogic.classifyFormula',
  grade: COURSE,
  topic: TOPIC,
  label: 'Tautologies and Contradictions',
  description: 'Decide whether a statement is always true, always false, or sometimes each.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const pool = CLASSIFY_POOLS[difficulty as keyof typeof CLASSIFY_POOLS];
    const wanted = randomChoice(rng, ['tautology', 'contradiction', 'contingency'] as const);
    const matching = pool.filter((text) => classify(parseFormula(text)) === wanted);
    const template = randomChoice(rng, matching.length > 0 ? matching : pool);
    const parsed = parseFormula(template);
    const mapping = randomVariableMapping(rng, variablesOf(parsed));
    const formula = formatFormula(renameVariables(parsed, mapping));
    const kind = classify(parsed);
    return {
      promptText: `Is ${formula} a tautology, a contradiction, or a contingency?`,
      answer: kind,
      answerDisplay: CLASS_ANSWERS[kind].display,
      checkAnswer: keywordCheckAnswer(CLASS_ANSWERS[kind].accepted),
      meta: { generatorId: classifyFormula.id, difficulty, formula },
    };
  },
  explain(meta): Explanation {
    const parsed = parseFormula((meta as unknown as TruthTableMeta).formula);
    const names = variablesOf(parsed);
    const column = truthColumn(parsed, names);
    const kind = classify(parsed);
    return {
      strategy: [
        'A tautology is true on every row of its truth table. A contradiction is false on every row. A contingency is neither: it is true on some rows and false on others.',
        'Build the truth table and look at the result column.',
      ],
      workedSteps: [`Rows run over ${names.join(', ')}, all true first and all false last.`, `The result column is ${formatTruthColumn(column)}.`, `The statement ${CLASS_MEANING[kind]}.`],
      finalAnswerDisplay: CLASS_ANSWERS[kind].display,
    };
  },
};

// --- Converse, inverse and contrapositive ---------------------------------------------

type ConditionalKind = 'converse' | 'inverse' | 'contrapositive';

interface ConditionalMeta {
  hypothesis: string;
  conclusion: string;
  kind: ConditionalKind;
}

const CONDITIONAL_ALL: ConditionalKind[] = ['converse', 'inverse', 'contrapositive'];

function relatedConditional(hypothesis: Formula, conclusion: Formula, kind: ConditionalKind): Formula {
  if (kind === 'converse') return implies(conclusion, hypothesis);
  if (kind === 'inverse') return implies(negate(hypothesis), negate(conclusion));
  return implies(negate(conclusion), negate(hypothesis));
}

function conditionalOperand(rng: Rng, names: string[], compound: boolean): Formula {
  if (compound) return randomFormula(rng, { variables: names, operators: ['and', 'or'], size: 1, negationChance: 0.2 });
  const leaf = v(randomChoice(rng, names));
  return rng() < 0.3 ? not(leaf) : leaf;
}

const conditionalForms: ProblemGeneratorModule = {
  id: 'discrete.propositionalLogic.conditionalForms',
  grade: COURSE,
  topic: TOPIC,
  label: 'Converse, Inverse and Contrapositive',
  description: 'Write the converse, inverse or contrapositive of a conditional statement.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const names = pickVariables(rng, difficulty === 'hard' ? 3 : 2);
    let hypothesis: Formula;
    let conclusion: Formula;
    if (difficulty === 'easy') {
      hypothesis = v(names[0]);
      conclusion = v(names[1]);
      if (rng() < 0.4) conclusion = not(conclusion);
    } else {
      const compoundOnLeft = rng() < 0.5;
      hypothesis = conditionalOperand(rng, difficulty === 'hard' ? [names[0], names[1]] : names, compoundOnLeft);
      conclusion = conditionalOperand(rng, difficulty === 'hard' ? [names[2], names[1]] : names, !compoundOnLeft || difficulty === 'hard');
    }
    const kind = randomChoice(rng, CONDITIONAL_ALL);
    const expected = relatedConditional(hypothesis, conclusion, kind);
    return {
      promptText: `The conditional statement is ${formatFormula(implies(hypothesis, conclusion))}. Write its ${kind}. Negate the whole hypothesis or conclusion, and do not simplify. ${SYMBOL_HINT}`,
      answer: formatFormula(expected),
      answerDisplay: formatFormula(expected),
      checkAnswer: formulaSameCheckAnswer(expected),
      meta: { generatorId: conditionalForms.id, difficulty, hypothesis: formatFormula(hypothesis), conclusion: formatFormula(conclusion), kind },
    };
  },
  explain(meta): Explanation {
    const { hypothesis, conclusion, kind } = meta as unknown as ConditionalMeta;
    const h = parseFormula(hypothesis);
    const c = parseFormula(conclusion);
    const expected = relatedConditional(h, c, kind);
    const rule = {
      converse: 'The converse swaps the hypothesis and the conclusion: q → p.',
      inverse: 'The inverse negates both parts but keeps their order: ¬p → ¬q.',
      contrapositive: 'The contrapositive swaps the parts and negates both: ¬q → ¬p. It is always equivalent to the original statement.',
    }[kind];
    return {
      strategy: ['For the conditional p → q, p is the hypothesis and q is the conclusion.', rule],
      workedSteps: [
        `The hypothesis is ${hypothesis} and the conclusion is ${conclusion}.`,
        `Apply the rule for the ${kind}.`,
        'Negating a statement that is already negated removes the ¬ instead of stacking a second one.',
        `The ${kind} is ${formatFormula(expected)}.`,
      ],
      finalAnswerDisplay: formatFormula(expected),
    };
  },
};

// --- Rewriting with logical equivalences ----------------------------------------------------

interface RewriteTemplate {
  difficulty: 'easy' | 'medium' | 'hard';
  /** Template with {p}, {q}, {r}. */
  formula: string;
  allowed: ('not' | BinaryOp)[];
  solution: string;
  law: string;
  steps: string[];
}

const ALLOWED_TEXT: Record<string, string> = { not: '¬', and: '∧', or: '∨', implies: '→', iff: '↔', xor: '⊕' };
const listOperators = (ops: readonly string[]): string => ops.map((op) => ALLOWED_TEXT[op]).join(', ');

const REWRITE_TEMPLATES: RewriteTemplate[] = [
  {
    difficulty: 'easy',
    formula: '{p} → {q}',
    allowed: ['not', 'or'],
    solution: '¬{p} ∨ {q}',
    law: 'The conditional law: p → q ≡ ¬p ∨ q.',
    steps: ['{p} → {q} is false only when {p} is true and {q} is false.', '¬{p} ∨ {q} is false in exactly the same case.', 'So {p} → {q} ≡ ¬{p} ∨ {q}.'],
  },
  {
    difficulty: 'easy',
    formula: '¬({p} ∧ {q})',
    allowed: ['not', 'or'],
    solution: '¬{p} ∨ ¬{q}',
    law: "De Morgan's law: ¬(p ∧ q) ≡ ¬p ∨ ¬q.",
    steps: ['¬({p} ∧ {q}) is true unless both {p} and {q} are true.', 'That means at least one of them is false: ¬{p} ∨ ¬{q}.'],
  },
  {
    difficulty: 'easy',
    formula: '¬({p} ∨ {q})',
    allowed: ['not', 'and'],
    solution: '¬{p} ∧ ¬{q}',
    law: "De Morgan's law: ¬(p ∨ q) ≡ ¬p ∧ ¬q.",
    steps: ['¬({p} ∨ {q}) is true only when neither {p} nor {q} is true.', 'That means both are false: ¬{p} ∧ ¬{q}.'],
  },
  {
    difficulty: 'easy',
    formula: '{p} → {q}',
    allowed: ['not', 'and'],
    solution: '¬({p} ∧ ¬{q})',
    law: 'The conditional law, then De Morgan: p → q ≡ ¬p ∨ q ≡ ¬(p ∧ ¬q).',
    steps: ['{p} → {q} fails exactly when {p} is true and {q} is false, which is {p} ∧ ¬{q}.', 'So {p} → {q} is the negation of that: ¬({p} ∧ ¬{q}).'],
  },
  {
    difficulty: 'medium',
    formula: '{p} ∨ {q}',
    allowed: ['not', 'and'],
    solution: '¬(¬{p} ∧ ¬{q})',
    law: "De Morgan's law applied backwards: p ∨ q ≡ ¬(¬p ∧ ¬q).",
    steps: ['{p} ∨ {q} is false only when both are false, which is ¬{p} ∧ ¬{q}.', 'So {p} ∨ {q} is the negation of that: ¬(¬{p} ∧ ¬{q}).'],
  },
  {
    difficulty: 'medium',
    formula: '¬({p} → {q})',
    allowed: ['not', 'and'],
    solution: '{p} ∧ ¬{q}',
    law: 'The negation of a conditional: ¬(p → q) ≡ p ∧ ¬q.',
    steps: ['{p} → {q} is false only when {p} is true and {q} is false.', 'So its negation is true exactly in that case: {p} ∧ ¬{q}.'],
  },
  {
    difficulty: 'medium',
    formula: '{p} ↔ {q}',
    allowed: ['implies', 'and'],
    solution: '({p} → {q}) ∧ ({q} → {p})',
    law: 'The biconditional law: p ↔ q ≡ (p → q) ∧ (q → p).',
    steps: ['{p} ↔ {q} says each one implies the other.', 'Write both directions and join them with ∧.'],
  },
  {
    difficulty: 'medium',
    formula: '{p} ⊕ {q}',
    allowed: ['not', 'and', 'or'],
    solution: '({p} ∨ {q}) ∧ ¬({p} ∧ {q})',
    law: 'Exclusive or: p ⊕ q ≡ (p ∨ q) ∧ ¬(p ∧ q).',
    steps: ['{p} ⊕ {q} means at least one is true...', '...but not both.', 'Join the two conditions: ({p} ∨ {q}) ∧ ¬({p} ∧ {q}).'],
  },
  {
    difficulty: 'medium',
    formula: '¬({p} ↔ {q})',
    allowed: ['not', 'and', 'or'],
    solution: '({p} ∨ {q}) ∧ ¬({p} ∧ {q})',
    law: 'The negation of a biconditional is the exclusive or: ¬(p ↔ q) ≡ p ⊕ q.',
    steps: ['{p} ↔ {q} is false when {p} and {q} differ.', 'They differ when at least one is true but not both: ({p} ∨ {q}) ∧ ¬({p} ∧ {q}).'],
  },
  {
    difficulty: 'hard',
    formula: '{p} → ({q} ∧ {r})',
    allowed: ['implies', 'and'],
    solution: '({p} → {q}) ∧ ({p} → {r})',
    law: 'Distributing a conditional over a conjunction: p → (q ∧ r) ≡ (p → q) ∧ (p → r).',
    steps: ['If {p} is true, both {q} and {r} must be true.', 'That is the same as requiring {p} → {q} and {p} → {r} together.'],
  },
  {
    difficulty: 'hard',
    formula: '({p} ∨ {q}) → {r}',
    allowed: ['implies', 'and'],
    solution: '({p} → {r}) ∧ ({q} → {r})',
    law: 'Cases: (p ∨ q) → r ≡ (p → r) ∧ (q → r).',
    steps: ['If either {p} or {q} is true, then {r} must be true.', 'That is the same as requiring {p} → {r} and {q} → {r} together.'],
  },
  {
    difficulty: 'hard',
    formula: '({p} ∧ {q}) → {r}',
    allowed: ['implies'],
    solution: '{p} → ({q} → {r})',
    law: 'Exportation: (p ∧ q) → r ≡ p → (q → r).',
    steps: ['Both {p} and {q} together force {r}.', 'Equivalently, once {p} is true, {q} alone forces {r}: {p} → ({q} → {r}).'],
  },
  {
    difficulty: 'hard',
    formula: '¬({p} ∧ ({q} ∨ {r}))',
    allowed: ['not', 'or', 'and'],
    solution: '¬{p} ∨ (¬{q} ∧ ¬{r})',
    law: "De Morgan's laws, applied twice.",
    steps: ['¬({p} ∧ ({q} ∨ {r})) ≡ ¬{p} ∨ ¬({q} ∨ {r}).', '¬({q} ∨ {r}) ≡ ¬{q} ∧ ¬{r}.', 'Together: ¬{p} ∨ (¬{q} ∧ ¬{r}).'],
  },
];

interface RewriteMeta {
  templateIndex: number;
  mapping: Record<string, string>;
}

const rewriteFormula: ProblemGeneratorModule = {
  id: 'discrete.propositionalLogic.rewriteFormula',
  grade: COURSE,
  topic: TOPIC,
  label: 'Logical Equivalence',
  description: 'Rewrite a statement as an equivalent one that uses only certain operators.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const candidates = REWRITE_TEMPLATES.map((template, index) => ({ template, index })).filter((entry) => entry.template.difficulty === difficulty);
    const { template, index } = randomChoice(rng, candidates);
    const mapping = randomVariableMapping(rng, ['p', 'q', 'r']);
    const formula = fillTemplate(template.formula, mapping);
    const solution = fillTemplate(template.solution, mapping);
    const target = parseFormula(formula);
    return {
      promptText: `Rewrite ${formula} as a logically equivalent statement that uses only these operators: ${listOperators(template.allowed)}. ${SYMBOL_HINT}`,
      answer: solution,
      answerDisplay: solution,
      checkAnswer: formulaEquivalentCheckAnswer(target, { allowedOperators: template.allowed }),
      meta: { generatorId: rewriteFormula.id, difficulty, templateIndex: index, mapping },
    };
  },
  explain(meta): Explanation {
    const { templateIndex, mapping } = meta as unknown as RewriteMeta;
    const template = REWRITE_TEMPLATES[templateIndex];
    return {
      strategy: [fillTemplate(template.law, mapping), 'Any answer with the same truth table and only the allowed operators is correct. You can confirm it by comparing truth tables.'],
      workedSteps: template.steps.map((step) => fillTemplate(step, mapping)),
      finalAnswerDisplay: fillTemplate(template.solution, mapping),
    };
  },
};

export const generators: ProblemGeneratorModule[] = [evaluateFormula, truthTableColumn, classifyFormula, conditionalForms, rewriteFormula];

// Exposed for tests.
export const _internal = { REWRITE_TEMPLATES, CLASSIFY_POOLS, relatedConditional, and, binary, randomInt };
