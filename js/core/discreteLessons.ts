// Tutorial lessons for the Discrete Mathematics course, in the same shape as the
// grade lessons in lessons.js: text, worked examples and checkpoints. Each
// checkpoint reuses its lesson's generator, so practice is scored exactly as it is in the Quiz.
// The topic order follows Rosen, Discrete Mathematics and Its Applications (8th ed.), chapters 1 and 2.

export type LessonBlock =
  | { type: 'text'; heading: string; body: string[] }
  | { type: 'example'; heading: string; prompt: string; steps: string[]; answerDisplay: string }
  | { type: 'checkpoint'; difficulty: string; intro: string };

export interface Lesson {
  id: string;
  grade: string;
  topic: string;
  generatorId: string;
  title: string;
  summary: string;
  blocks: LessonBlock[];
}

const GRADE = 'discrete';

export const DISCRETE_LESSONS: Lesson[] = [
  {
    id: 'discrete-truthValues',
    grade: GRADE,
    topic: 'propositionalLogic',
    generatorId: 'discrete.propositionalLogic.evaluateFormula',
    title: 'Propositions and Truth Values',
    summary: 'The building blocks of logic: statements that are true or false, the connectives that join them, and how to compute the truth value of a compound statement.',
    blocks: [
      {
        type: 'text',
        heading: 'Propositions',
        body: [
          'A proposition is a declarative sentence that is either true or false, but not both. "7 is prime" is a proposition (true), and so is "2 + 2 = 5" (false).',
          'Questions, commands and sentences with an unknown in them, such as "x + 1 = 4", are not propositions. "x + 1 = 4" becomes one only when x is given a value, which is where predicates come in later.',
          'We use letters such as p, q and r for propositions, and T and F for true and false.',
        ],
      },
      {
        type: 'text',
        heading: 'The Connectives',
        body: [
          'Connectives build compound statements from simpler ones. Each is defined by when it is true:',
          '¬p (not p) has the opposite truth value to p. p ∧ q (and) is true only when both are true. p ∨ q (or) is false only when both are false, so it is an inclusive "or".',
          'p ⊕ q (exclusive or) is true when exactly one of p and q is true. p → q (if p then q) is false only when p is true and q is false. p ↔ q (if and only if) is true when p and q have the same truth value.',
        ],
      },
      {
        type: 'example',
        heading: 'Evaluating a Compound Statement',
        prompt: 'p = T, q = F. Evaluate (p ∨ q) ∧ ¬q.',
        steps: ['p ∨ q = T ∨ F = T.', '¬q = ¬F = T.', 'Now combine: T ∧ T = T.'],
        answerDisplay: 'True',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Try one with two variables.' },
      {
        type: 'example',
        heading: 'A Conditional Inside',
        prompt: 'p = T, q = F, r = T. Evaluate p → (q ∨ ¬r).',
        steps: ['¬r = ¬T = F.', 'q ∨ ¬r = F ∨ F = F.', 'p → F with p true is T → F, and a conditional with a true hypothesis and a false conclusion is false.'],
        answerDisplay: 'False',
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Now three variables and a conditional.' },
      {
        type: 'text',
        heading: 'Order of Operations',
        body: [
          'When parentheses are missing, ¬ is applied first, then ∧, then ∨, and then → and ↔. This is the same idea as multiplication before addition. When in doubt, add parentheses.',
          'Programmers will recognise these: ∧ is &&, ∨ is ||, ¬ is !, and ⊕ is the ^ operator on booleans.',
        ],
      },
      { type: 'checkpoint', difficulty: 'hard', intro: 'One more, using every connective.' },
    ],
  },
  {
    id: 'discrete-truthTables',
    grade: GRADE,
    topic: 'propositionalLogic',
    generatorId: 'discrete.propositionalLogic.truthTableColumn',
    title: 'Truth Tables',
    summary: 'List every possible situation and evaluate a statement in each one.',
    blocks: [
      {
        type: 'text',
        heading: 'One Row per Situation',
        body: [
          'A truth table lists every combination of truth values for the variables, with the statement’s value for each. With n variables there are 2ⁿ rows: 4 for two variables, 8 for three.',
          'By convention the rows go from all true to all false. For p and q they are TT, TF, FT, FF; for three variables they run TTT, TTF, TFT, TFF, FTT, FTF, FFT, FFF.',
        ],
      },
      {
        type: 'example',
        heading: 'The Table for p → q',
        prompt: 'Find the result column of p → q.',
        steps: ['TT: T → T = T.', 'TF: T → F = F.', 'FT: F → T = T (a false hypothesis never makes a conditional false).', 'FF: F → F = T.'],
        answerDisplay: 'TFTT',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Fill in a one-operator table.' },
      {
        type: 'example',
        heading: 'A Table That Matches',
        prompt: 'Find the result column of ¬p ∨ q.',
        steps: ['TT: ¬T ∨ T = F ∨ T = T.', 'TF: ¬T ∨ F = F ∨ F = F.', 'FT: ¬F ∨ T = T ∨ T = T.', 'FF: ¬F ∨ F = T ∨ F = T.'],
        answerDisplay: 'TFTT',
      },
      {
        type: 'text',
        heading: 'Same Column, Same Meaning',
        body: ['¬p ∨ q has the same column as p → q. Statements with identical columns are logically equivalent, which is the subject of a later lesson.'],
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Two operators this time.' },
      { type: 'checkpoint', difficulty: 'hard', intro: 'Three variables means eight rows.' },
    ],
  },
  {
    id: 'discrete-tautologies',
    grade: GRADE,
    topic: 'propositionalLogic',
    generatorId: 'discrete.propositionalLogic.classifyFormula',
    title: 'Tautologies and Contradictions',
    summary: 'Statements that are always true, always false, or sometimes each.',
    blocks: [
      {
        type: 'text',
        heading: 'Three Kinds of Statement',
        body: [
          'A tautology is true in every row of its truth table. A contradiction is false in every row. A contingency is true in some rows and false in others.',
          'Tautologies are the logical laws you can rely on without knowing anything about the facts. Contradictions are the statements that can never be right.',
        ],
      },
      {
        type: 'example',
        heading: 'A Tautology',
        prompt: 'Classify p ∨ ¬p.',
        steps: ['If p is T, then T ∨ F = T.', 'If p is F, then F ∨ T = T.', 'The result column is TT, so it is true every time.'],
        answerDisplay: 'Tautology',
      },
      {
        type: 'example',
        heading: 'A Contradiction',
        prompt: 'Classify p ∧ ¬p.',
        steps: ['If p is T, then T ∧ F = F.', 'If p is F, then F ∧ T = F.', 'The result column is FF, so it is never true.'],
        answerDisplay: 'Contradiction',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Classify a short statement.' },
      {
        type: 'text',
        heading: 'Shortcuts',
        body: ['You do not always need the whole table. To show a statement is not a tautology, find one row where it is false. To show it is not a contradiction, find one row where it is true. A conditional is only false when its hypothesis is true and its conclusion is false, so try to make exactly that happen.'],
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Try the shortcut on a conditional.' },
      { type: 'checkpoint', difficulty: 'hard', intro: 'Three variables, so look for a clever row.' },
    ],
  },
  {
    id: 'discrete-conditionals',
    grade: GRADE,
    topic: 'propositionalLogic',
    generatorId: 'discrete.propositionalLogic.conditionalForms',
    title: 'Converse, Inverse and Contrapositive',
    summary: 'Three statements built from a conditional, and the one that always means the same thing.',
    blocks: [
      {
        type: 'text',
        heading: 'Parts of a Conditional',
        body: [
          'In p → q, p is the hypothesis and q is the conclusion. Three related conditionals come up constantly.',
          'The converse swaps the parts: q → p. The inverse negates both: ¬p → ¬q. The contrapositive does both: ¬q → ¬p.',
          'Only the contrapositive is equivalent to the original. The converse and inverse can be false when the original is true; for instance "if it rains, the street is wet" does not mean "if the street is wet, it rained".',
        ],
      },
      {
        type: 'example',
        heading: 'All Three at Once',
        prompt: 'Write the converse, inverse and contrapositive of p → ¬q.',
        steps: ['Converse: swap the parts, giving ¬q → p.', 'Inverse: negate both parts, giving ¬p → ¬¬q, and ¬¬q is just q, so ¬p → q.', 'Contrapositive: swap and negate, giving ¬¬q → ¬p, which is q → ¬p.'],
        answerDisplay: 'Converse ¬q → p, inverse ¬p → q, contrapositive q → ¬p',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Start with single variables.' },
      {
        type: 'text',
        heading: 'Negating a Whole Part',
        body: ['If a part is compound, such as p ∧ q, negate the whole thing: ¬(p ∧ q). Do not rewrite it with De Morgan’s law here, because the question is about the form of the statement. The checkpoints ask for exactly that form.'],
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'One side of the conditional is compound.' },
      { type: 'checkpoint', difficulty: 'hard', intro: 'Both sides are built from several variables.' },
    ],
  },
  {
    id: 'discrete-equivalence',
    grade: GRADE,
    topic: 'propositionalLogic',
    generatorId: 'discrete.propositionalLogic.rewriteFormula',
    title: 'Logical Equivalence',
    summary: 'Different-looking statements that always agree, and the laws for turning one into another.',
    blocks: [
      {
        type: 'text',
        heading: 'Equivalent Statements',
        body: [
          'Two statements are logically equivalent, written ≡, when they have the same truth value in every row. You can prove it with a truth table, or by applying known laws step by step.',
          'The most useful laws: De Morgan’s laws, ¬(p ∧ q) ≡ ¬p ∨ ¬q and ¬(p ∨ q) ≡ ¬p ∧ ¬q. The conditional law, p → q ≡ ¬p ∨ q. The biconditional law, p ↔ q ≡ (p → q) ∧ (q → p). Double negation, ¬¬p ≡ p.',
        ],
      },
      {
        type: 'example',
        heading: 'Eliminating a Conditional',
        prompt: 'Rewrite p → q using only ¬ and ∨.',
        steps: ['The conditional law says p → q is false only when p is true and q is false.', '¬p ∨ q is false in exactly that case too.', 'So p → q ≡ ¬p ∨ q.'],
        answerDisplay: '¬p ∨ q',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Use the conditional law or De Morgan’s laws.' },
      {
        type: 'example',
        heading: 'Negating a Conditional',
        prompt: 'Rewrite ¬(p → q) using only ¬ and ∧.',
        steps: ['¬(p → q) is true only when p → q is false.', 'p → q is false exactly when p is true and q is false, which is p ∧ ¬q.', 'So ¬(p → q) ≡ p ∧ ¬q.'],
        answerDisplay: 'p ∧ ¬q',
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Any equivalent answer with the allowed operators is accepted.' },
      {
        type: 'text',
        heading: 'More Than One Right Answer',
        body: ['There is usually more than one correct rewrite, and the checker accepts any statement with the right truth table that uses only the allowed operators. If you are unsure, write a truth table for both and compare columns.'],
      },
      { type: 'checkpoint', difficulty: 'hard', intro: 'Combine more than one law.' },
    ],
  },
  {
    id: 'discrete-quantifierTruth',
    grade: GRADE,
    topic: 'quantifiers',
    generatorId: 'discrete.quantifiers.quantifierTruth',
    title: 'Predicates and Quantifiers',
    summary: 'Statements about every element or some element of a domain, including nested quantifiers.',
    blocks: [
      {
        type: 'text',
        heading: 'Predicates',
        body: [
          'A predicate is a statement with a variable in it, like P(x): "x > 3". It has no truth value until x is given a value. P(5) is true and P(2) is false.',
          'Quantifiers turn a predicate into a proposition by saying how many values of x to look at. The domain is the set of values x may take.',
          '∀x P(x) ("for all x") is true if P(x) holds for every x in the domain. ∃x P(x) ("there exists x") is true if P(x) holds for at least one x.',
        ],
      },
      {
        type: 'example',
        heading: 'One Quantifier',
        prompt: 'Domain {1, 2, 3, 4}. Are ∀x (x > 0) and ∃x (x² = 9) true?',
        steps: ['∀x (x > 0): 1, 2, 3 and 4 are all greater than 0, so it is true.', '∃x (x² = 9): x = 3 gives 9, so it is true. One witness is enough.'],
        answerDisplay: 'Both true',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Test a statement with one quantifier.' },
      {
        type: 'text',
        heading: 'Nested Quantifiers: Order Matters',
        body: ['With two quantifiers, read from left to right. In ∀x ∃y P(x, y), each x gets its own y, which may be different for different x. In ∃y ∀x P(x, y) there must be one single y that works for every x. The second is much stronger.'],
      },
      {
        type: 'example',
        heading: 'Swapping the Order',
        prompt: 'Domain {1, 2, 3, 4}. Compare ∀x ∃y (x + y = 5) with ∃y ∀x (x + y = 5).',
        steps: ['∀x ∃y: x = 1 needs y = 4, x = 2 needs y = 3, x = 3 needs y = 2, x = 4 needs y = 1. Every x has a partner, so it is true.', '∃y ∀x: we need one y that works for all x. y = 4 fails for x = 2 (2 + 4 = 6), and no other y works for every x either, so it is false.'],
        answerDisplay: 'The first is true and the second is false',
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Now with two quantifiers.' },
      { type: 'checkpoint', difficulty: 'hard', intro: 'The domain now includes zero and negative numbers.' },
    ],
  },
  {
    id: 'discrete-quantifierNegation',
    grade: GRADE,
    topic: 'quantifiers',
    generatorId: 'discrete.quantifiers.quantifierNegation',
    title: 'Negating Quantified Statements',
    summary: 'How a negation moves through ∀ and ∃.',
    blocks: [
      {
        type: 'text',
        heading: 'De Morgan’s Laws for Quantifiers',
        body: [
          '"Not everything has the property" means "something lacks it": ¬∀x P(x) ≡ ∃x ¬P(x).',
          '"Nothing has the property" means "everything lacks it": ¬∃x P(x) ≡ ∀x ¬P(x).',
          'To push a negation through a statement, flip each quantifier (∀ becomes ∃ and ∃ becomes ∀), and negate the predicate at the end.',
        ],
      },
      {
        type: 'example',
        heading: 'Two Quantifiers',
        prompt: 'Negate ∀x ∃y (x < y), keeping no ¬ in front of the statement.',
        steps: ['Start with ¬∀x ∃y (x < y).', 'Passing ¬ through ∀x gives ∃x ¬∃y (x < y).', 'Passing it through ∃y gives ∃x ∀y ¬(x < y).', 'Finally ¬(x < y) is x ≥ y, so the answer is ∃x ∀y (x ≥ y).'],
        answerDisplay: '∃x ∀y (x ≥ y)',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Start with one quantifier.' },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Two quantifiers and an abstract predicate.' },
      {
        type: 'text',
        heading: 'Typing the Symbols',
        body: ['You can type the words forall and exists in place of ∀ and ∃, and ~ or "not" for ¬. For a concrete predicate, turn ¬(x < y) into x ≥ y; either form is accepted.'],
      },
      { type: 'checkpoint', difficulty: 'hard', intro: 'Negate a concrete inequality.' },
    ],
  },
  {
    id: 'discrete-inferenceRules',
    grade: GRADE,
    topic: 'inference',
    generatorId: 'discrete.inference.identifyRule',
    title: 'Rules of Inference',
    summary: 'The standard patterns that let you draw a conclusion from premises.',
    blocks: [
      {
        type: 'text',
        heading: 'Arguments',
        body: [
          'An argument is a list of premises and a conclusion. It is valid if the conclusion is true whenever all the premises are true. Validity is about the form of the argument, not whether the premises are actually true.',
          'A rule of inference is a form that is always valid. Together they let you build a proof one justified step at a time.',
        ],
      },
      {
        type: 'text',
        heading: 'The Standard Rules',
        body: [
          'Modus ponens: from p → q and p, conclude q. Modus tollens: from p → q and ¬q, conclude ¬p. Hypothetical syllogism: from p → q and q → r, conclude p → r. Disjunctive syllogism: from p ∨ q and ¬p, conclude q.',
          'Addition: from p, conclude p ∨ q. Simplification: from p ∧ q, conclude p. Conjunction: from p and q, conclude p ∧ q. Resolution: from p ∨ q and ¬p ∨ r, conclude q ∨ r.',
        ],
      },
      {
        type: 'example',
        heading: 'Spotting a Rule',
        prompt: 'If it snows, school is closed. School is not closed. Therefore it did not snow.',
        steps: ['Let p be "it snows" and q be "school is closed".', 'The premises are p → q and ¬q, and the conclusion is ¬p.', 'That is the shape of modus tollens.'],
        answerDisplay: 'Modus tollens',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Name the rule.' },
      { type: 'checkpoint', difficulty: 'medium', intro: 'More rules this time, including resolution.' },
      {
        type: 'text',
        heading: 'Rules Apply to Whole Statements',
        body: ['In a rule, p and q can stand for any statements, however long. From (a ∧ b) → c and a ∧ b you can conclude c by modus ponens. Look at the overall shape and not at the letters.'],
      },
      { type: 'checkpoint', difficulty: 'hard', intro: 'The letters are replaced by compound statements.' },
    ],
  },
  {
    id: 'discrete-setOperations',
    grade: GRADE,
    topic: 'sets',
    generatorId: 'discrete.sets.setOperation',
    title: 'Sets and Set Operations',
    summary: 'Combining sets with union, intersection, difference and complement.',
    blocks: [
      {
        type: 'text',
        heading: 'Sets',
        body: [
          'A set is an unordered collection of distinct objects, written in braces: {1, 2, 3}. Order and repetition do not matter, so {3, 1, 2, 2} is the same set as {1, 2, 3}. The empty set ∅ has no elements.',
          'x ∈ A means x is an element of A. A ⊆ B means every element of A is also in B.',
        ],
      },
      {
        type: 'text',
        heading: 'Operations',
        body: [
          'A ∪ B (union) holds everything in A or B or both. A ∩ B (intersection) holds what is in both. A − B (difference) holds what is in A but not B.',
          'A ⊕ B (symmetric difference) holds what is in exactly one of the two. The complement of A holds everything in the universal set U that is not in A.',
        ],
      },
      {
        type: 'example',
        heading: 'Every Operation',
        prompt: 'A = {1, 2, 3, 4}, B = {3, 4, 5}, U = {1, 2, 3, 4, 5, 6}.',
        steps: ['A ∪ B = {1, 2, 3, 4, 5}.', 'A ∩ B = {3, 4}.', 'A − B = {1, 2} and B − A = {5}.', 'A ⊕ B = (A − B) ∪ (B − A) = {1, 2, 5}.', 'The complement of A is {5, 6}.'],
        answerDisplay: '{1, 2, 3, 4, 5}, {3, 4}, {1, 2}, {5}, {1, 2, 5}, {5, 6}',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Union, intersection or difference.' },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Symmetric difference and complements.' },
      {
        type: 'text',
        heading: 'Typing Sets',
        body: ['Type a set with braces and commas, in any order: {2, 1, 3}. Write the empty set as ∅ or {}.'],
      },
      { type: 'checkpoint', difficulty: 'hard', intro: 'Three sets and parentheses. Work from the inside out.' },
    ],
  },
  {
    id: 'discrete-cardinality',
    grade: GRADE,
    topic: 'sets',
    generatorId: 'discrete.sets.cardinality',
    title: 'Counting the Elements of Sets',
    summary: 'Inclusion–exclusion, power sets and Cartesian products.',
    blocks: [
      {
        type: 'text',
        heading: 'Cardinality',
        body: ['The cardinality |A| of a finite set is its number of elements. Counting carefully matters when sets overlap, because an element in both would otherwise be counted twice.'],
      },
      {
        type: 'example',
        heading: 'Inclusion–Exclusion for Two Sets',
        prompt: '|A| = 10, |B| = 8, |A ∩ B| = 3. Find |A ∪ B|.',
        steps: ['Adding 10 + 8 counts the 3 shared elements twice.', 'Subtract the overlap once: |A ∪ B| = |A| + |B| − |A ∩ B|.', '10 + 8 − 3 = 15.'],
        answerDisplay: '15',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'A union, a power set or a product.' },
      {
        type: 'text',
        heading: 'Power Sets and Products',
        body: [
          'The power set P(A) is the set of all subsets of A. Each element is either in a subset or out of it, so a set with n elements has 2ⁿ subsets.',
          'The Cartesian product A × B is the set of ordered pairs (a, b) with a in A and b in B. It has |A| × |B| elements.',
        ],
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Include the symmetric difference.' },
      {
        type: 'text',
        heading: 'Three Sets',
        body: ['For three sets, add the sets, subtract each pairwise overlap, and add back the triple overlap: |A ∪ B ∪ C| = |A| + |B| + |C| − |A ∩ B| − |A ∩ C| − |B ∩ C| + |A ∩ B ∩ C|. The triple overlap was added three times and subtracted three times in the pairs, so it needs to be added back once.'],
      },
      { type: 'checkpoint', difficulty: 'hard', intro: 'Use three-set inclusion–exclusion.' },
    ],
  },
  {
    id: 'discrete-powerSets',
    grade: GRADE,
    topic: 'sets',
    generatorId: 'discrete.sets.powerSet',
    title: 'Listing Power Sets',
    summary: 'Write out every subset of a set, systematically.',
    blocks: [
      {
        type: 'text',
        heading: 'A Systematic Method',
        body: ['To list all subsets without missing any, go by size: first ∅, then every subset with one element, then two, and so on up to the whole set. The count should come to 2ⁿ for a set of n elements.'],
      },
      {
        type: 'example',
        heading: 'A Three-Element Set',
        prompt: 'List P({a, b, c}).',
        steps: ['Size 0: ∅.', 'Size 1: {a}, {b}, {c}.', 'Size 2: {a, b}, {a, c}, {b, c}.', 'Size 3: {a, b, c}.', 'That is 1 + 3 + 3 + 1 = 8 = 2³ subsets.'],
        answerDisplay: '{∅, {a}, {b}, {c}, {a, b}, {a, c}, {b, c}, {a, b, c}}',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Start with two elements.' },
      {
        type: 'text',
        heading: 'A Set of Sets',
        body: ['The power set is itself a set whose elements are sets, so each subset gets its own braces: {∅, {1}, {2}, {1, 2}}. Do not forget ∅ and the whole set.'],
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'Three elements means eight subsets.' },
      { type: 'checkpoint', difficulty: 'hard', intro: 'The same, with letters.' },
    ],
  },
  {
    id: 'discrete-functionProperties',
    grade: GRADE,
    topic: 'functions',
    generatorId: 'discrete.functions.functionProperty',
    title: 'One-to-One and Onto Functions',
    summary: 'Whether a function repeats outputs and whether it reaches every element of its codomain.',
    blocks: [
      {
        type: 'text',
        heading: 'Functions',
        body: [
          'A function f from A to B gives each element of A exactly one element of B. A is the domain and B is the codomain.',
          'f is one-to-one (injective) if different inputs always give different outputs. f is onto (surjective) if every element of B is an output of something. A function that is both is a bijection.',
        ],
      },
      {
        type: 'example',
        heading: 'One-to-One but Not Onto',
        prompt: 'f: {1, 2, 3} → {a, b, c, d} with f(1) = a, f(2) = b, f(3) = c.',
        steps: ['The outputs a, b, c are all different, so f is one-to-one.', 'The element d is never an output, so f is not onto.'],
        answerDisplay: 'One-to-one only',
      },
      {
        type: 'example',
        heading: 'Onto but Not One-to-One',
        prompt: 'f: {1, 2, 3, 4} → {a, b, c} with f(1) = a, f(2) = a, f(3) = b, f(4) = c.',
        steps: ['The output a is used twice, so f is not one-to-one.', 'Every one of a, b and c is an output, so f is onto.'],
        answerDisplay: 'Onto only',
      },
      { type: 'checkpoint', difficulty: 'easy', intro: 'Both sets have three elements.' },
      {
        type: 'text',
        heading: 'Sizes Give Hints',
        body: ['If A is larger than B, some output must repeat, so f cannot be one-to-one (this is the pigeonhole principle). If A is smaller than B, some element of B is missed, so f cannot be onto. A bijection needs the two sets to be the same size.'],
      },
      { type: 'checkpoint', difficulty: 'medium', intro: 'The domain is larger than the codomain.' },
      { type: 'checkpoint', difficulty: 'hard', intro: 'The codomain is larger than the domain.' },
    ],
  },
];
