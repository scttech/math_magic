// Discrete Mathematics, chapter 1: rules of inference and valid arguments.
import { randomChoice } from '../../core/rng.ts';
import type { Explanation, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { keywordCheckAnswer } from '../../core/answerCheckers.ts';
import { allAssignments, evaluate, formatFormula, parseFormula, renameVariables, variablesOf } from '../../core/propositionalLogic.ts';
import type { Assignment, Formula } from '../../core/propositionalLogic.ts';
import { COURSE, DIFFICULTIES, fillTemplate, tf } from './common.ts';

const TOPIC = 'inference';

// --- Which rule of inference? ---------------------------------------------------------------

interface Rule {
  name: string;
  aliases: string[];
  difficulty: 'easy' | 'medium';
  premises: string[];
  conclusion: string;
  explanation: string;
}

const RULES: Rule[] = [
  { name: 'Modus ponens', aliases: ['modus ponens', 'mp', 'affirming the hypothesis'], difficulty: 'easy', premises: ['{p} → {q}', '{p}'], conclusion: '{q}', explanation: 'A conditional is true and its hypothesis is true, so its conclusion must be true.' },
  { name: 'Modus tollens', aliases: ['modus tollens', 'mt', 'denying the conclusion'], difficulty: 'easy', premises: ['{p} → {q}', '¬{q}'], conclusion: '¬{p}', explanation: 'A conditional is true and its conclusion is false, so its hypothesis must be false.' },
  { name: 'Hypothetical syllogism', aliases: ['hypothetical syllogism', 'hs', 'chain rule', 'transitivity'], difficulty: 'easy', premises: ['{p} → {q}', '{q} → {r}'], conclusion: '{p} → {r}', explanation: 'Two conditionals chain together: the conclusion of the first is the hypothesis of the second.' },
  { name: 'Disjunctive syllogism', aliases: ['disjunctive syllogism', 'ds'], difficulty: 'easy', premises: ['{p} ∨ {q}', '¬{p}'], conclusion: '{q}', explanation: 'One of two statements is true and the first is false, so the other must be true.' },
  { name: 'Addition', aliases: ['addition', 'disjunction introduction', 'or introduction'], difficulty: 'medium', premises: ['{p}'], conclusion: '{p} ∨ {q}', explanation: 'If p is true then p ∨ q is true, whatever q is.' },
  { name: 'Simplification', aliases: ['simplification', 'conjunction elimination', 'and elimination'], difficulty: 'medium', premises: ['{p} ∧ {q}'], conclusion: '{p}', explanation: 'If both statements are true, each one alone is true.' },
  { name: 'Conjunction', aliases: ['conjunction', 'conjunction introduction', 'and introduction'], difficulty: 'medium', premises: ['{p}', '{q}'], conclusion: '{p} ∧ {q}', explanation: 'If two statements are each true, then so is their conjunction.' },
  { name: 'Resolution', aliases: ['resolution'], difficulty: 'medium', premises: ['{p} ∨ {q}', '¬{p} ∨ {r}'], conclusion: '{q} ∨ {r}', explanation: 'p and ¬p cannot both be true, so one of the other two statements must be.' },
];

/** Replacement formulas for the template variables, used to disguise a rule in the harder questions. */
const DISGUISES = ['{a} ∧ {b}', '{a} ∨ {b}', '¬{a}', '{a} → {b}'];

interface RuleMeta {
  ruleIndex: number;
  premises: string[];
  conclusion: string;
}

const identifyRule: ProblemGeneratorModule = {
  id: 'discrete.inference.identifyRule',
  grade: COURSE,
  topic: TOPIC,
  label: 'Rules of Inference',
  description: 'Name the rule of inference that justifies an argument.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const candidates = RULES.map((rule, index) => ({ rule, index })).filter((entry) => difficulty !== 'easy' || entry.rule.difficulty === 'easy');
    const { rule, index } = randomChoice(rng, candidates);
    const letters = ['p', 'q', 'r', 's', 't'];
    let mapping: Record<string, string> = { p: letters[0], q: letters[1], r: letters[2] };
    if (difficulty === 'hard') {
      // Replace each variable with a small compound statement over fresh letters.
      mapping = {};
      ['p', 'q', 'r'].forEach((name, i) => {
        mapping[name] = i === 0 ? '(a ∧ b)' : i === 1 ? randomChoice(rng, ['c', '¬c', '(c ∨ d)']) : randomChoice(rng, ['d', '(a → d)', '(¬a ∨ c)']);
      });
    }
    const tidy = (text: string) => formatFormula(parseFormula(text));
    const premises = rule.premises.map((p) => tidy(fillTemplate(p, mapping)));
    const conclusion = tidy(fillTemplate(rule.conclusion, mapping));
    return {
      promptText: `Which rule of inference justifies this argument? Premises: ${premises.join(';  ')}.  Conclusion: ${conclusion}.`,
      answer: rule.name,
      answerDisplay: rule.name,
      checkAnswer: keywordCheckAnswer(rule.aliases),
      meta: { generatorId: identifyRule.id, difficulty, ruleIndex: index, premises, conclusion },
    };
  },
  explain(meta): Explanation {
    const { ruleIndex, premises, conclusion } = meta as unknown as RuleMeta;
    const rule = RULES[ruleIndex];
    return {
      strategy: [
        'Compare the shape of the premises with the standard rules: Modus ponens (p → q, p ∴ q), Modus tollens (p → q, ¬q ∴ ¬p), Hypothetical syllogism (p → q, q → r ∴ p → r), Disjunctive syllogism (p ∨ q, ¬p ∴ q).',
        'The others: Addition (p ∴ p ∨ q), Simplification (p ∧ q ∴ p), Conjunction (p, q ∴ p ∧ q), Resolution (p ∨ q, ¬p ∨ r ∴ q ∨ r).',
        'The letters in a rule can stand for whole statements, so look at the overall shape.',
      ],
      workedSteps: [`The premises are ${premises.join(' and ')}, and the conclusion is ${conclusion}.`, rule.explanation, `That is ${rule.name}.`],
      finalAnswerDisplay: rule.name,
    };
  },
};

// --- Is the argument valid? ---------------------------------------------------------------------

interface Argument {
  difficulty: 'easy' | 'medium' | 'hard';
  premises: string[];
  conclusion: string;
  fallacy?: string;
}

const ARGUMENTS: Argument[] = [
  { difficulty: 'easy', premises: ['p → q', 'p'], conclusion: 'q' },
  { difficulty: 'easy', premises: ['p → q', 'q'], conclusion: 'p', fallacy: 'affirming the conclusion' },
  { difficulty: 'easy', premises: ['p → q', '¬p'], conclusion: '¬q', fallacy: 'denying the hypothesis' },
  { difficulty: 'easy', premises: ['p → q', '¬q'], conclusion: '¬p' },
  { difficulty: 'easy', premises: ['p ∨ q', 'p'], conclusion: '¬q' },
  { difficulty: 'easy', premises: ['p ∨ q', '¬p'], conclusion: 'q' },
  { difficulty: 'medium', premises: ['p → q', 'q → r', 'p'], conclusion: 'r' },
  { difficulty: 'medium', premises: ['p → q', 'q → r'], conclusion: 'r → p' },
  { difficulty: 'medium', premises: ['p ∧ q', 'p → r'], conclusion: 'r' },
  { difficulty: 'medium', premises: ['p → (q ∨ r)', '¬q'], conclusion: 'p → r' },
  { difficulty: 'medium', premises: ['p ∨ q', 'p → r', 'q → r'], conclusion: 'r' },
  { difficulty: 'medium', premises: ['p ↔ q', 'q'], conclusion: 'p' },
  { difficulty: 'hard', premises: ['p → q', 'r → ¬q', 'r'], conclusion: '¬p' },
  { difficulty: 'hard', premises: ['(p ∧ q) → r', '¬r', 'p'], conclusion: '¬q' },
  { difficulty: 'hard', premises: ['p ∨ q', '¬p ∨ r'], conclusion: 'q ∨ r' },
  { difficulty: 'hard', premises: ['p → q', 'r → s', 'p ∨ r'], conclusion: 'q ∨ s' },
  { difficulty: 'hard', premises: ['p → (q ∧ r)', 'q'], conclusion: 'p' },
  { difficulty: 'hard', premises: ['(p ∨ q) → r', 'r'], conclusion: 'p ∨ q' },
  { difficulty: 'hard', premises: ['p ⊕ q', 'q'], conclusion: '¬p' },
  { difficulty: 'hard', premises: ['p → q', 'q → r', '¬r'], conclusion: '¬p' },
];

interface ArgumentMeta {
  premises: string[];
  conclusion: string;
  fallacy?: string;
}

/** An assignment that makes every premise true and the conclusion false, or null if the argument is valid. */
function findCounterexample(premises: readonly Formula[], conclusion: Formula): Assignment | null {
  const names = Array.from(new Set([...premises, conclusion].flatMap(variablesOf))).sort();
  return allAssignments(names).find((row) => premises.every((p) => evaluate(p, row)) && !evaluate(conclusion, row)) ?? null;
}

const argumentValidity: ProblemGeneratorModule = {
  id: 'discrete.inference.argumentValidity',
  grade: COURSE,
  topic: TOPIC,
  label: 'Valid and Invalid Arguments',
  description: 'Decide whether a conclusion must follow from the premises.',
  difficulties: DIFFICULTIES,
  generate({ difficulty, rng }) {
    const pool = ARGUMENTS.filter((a) => a.difficulty === difficulty);
    const argument = randomChoice(rng, pool);
    const names = Array.from(new Set([...argument.premises, argument.conclusion].flatMap((text) => variablesOf(parseFormula(text))))).sort();
    const letters = ['p', 'q', 'r', 's', 't'].slice(0, names.length);
    const mapping = Object.fromEntries(names.map((name, i) => [name, letters[i]]));
    const rename = (text: string) => formatFormula(renameVariables(parseFormula(text), mapping));
    const premises = argument.premises.map(rename);
    const conclusion = rename(argument.conclusion);
    const valid = findCounterexample(premises.map((p) => parseFormula(p)), parseFormula(conclusion)) === null;
    return {
      promptText: `Premises: ${premises.join(';  ')}.  Conclusion: ${conclusion}.  Is this argument valid or invalid?`,
      answer: valid,
      answerDisplay: valid ? 'Valid' : 'Invalid',
      checkAnswer: keywordCheckAnswer(valid ? ['valid', 'it is valid'] : ['invalid', 'not valid', 'it is invalid']),
      meta: { generatorId: argumentValidity.id, difficulty, premises, conclusion, fallacy: argument.fallacy },
    };
  },
  explain(meta): Explanation {
    const { premises, conclusion, fallacy } = meta as unknown as ArgumentMeta;
    const parsed = premises.map((p) => parseFormula(p));
    const goal = parseFormula(conclusion);
    const counterexample = findCounterexample(parsed, goal);
    const describe = (row: Assignment) =>
      Object.keys(row)
        .sort()
        .map((name) => `${name} = ${tf(row[name])}`)
        .join(', ');
    return {
      strategy: [
        'An argument is valid when the conclusion is true in every situation where all the premises are true.',
        'To show it is invalid, find one situation (a counterexample) where every premise is true and the conclusion is false.',
        'To show it is valid, check every row of the truth table, or build the conclusion from the premises using rules of inference.',
      ],
      workedSteps: counterexample
        ? [`Try ${describe(counterexample)}.`, ...premises.map((p, i) => `Premise ${p} is ${tf(evaluate(parsed[i], counterexample))}.`), `The conclusion ${conclusion} is ${tf(evaluate(goal, counterexample))}.`, `All premises are true and the conclusion is false, so the argument is invalid${fallacy ? ` (it commits the fallacy of ${fallacy})` : ''}.`]
        : ['Look at every row of the truth table where all the premises are true.', `In each of them the conclusion ${conclusion} is also true; no row has true premises and a false conclusion.`, 'So the argument is valid.'],
      finalAnswerDisplay: counterexample ? 'Invalid' : 'Valid',
    };
  },
};

export const generators: ProblemGeneratorModule[] = [identifyRule, argumentValidity];
