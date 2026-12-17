// Human-readable topic names, shared by the Quiz and Worksheet Builder UIs.
// The registry only knows topic *keys* (e.g. "fractionsDecimals"); this is
// the one place that maps a key to display text.
export const TOPIC_LABELS: Record<string, string> = {
  placeValueDecimals: 'Place Value & Decimals',
  multiDigitArithmetic: 'Multi-Digit Arithmetic',
  orderOfOperations: 'Order of Operations & Patterns',
  fractionsOperations: 'Fractions',
  measurementVolume: 'Measurement & Volume',
  classifyShapes: 'Classifying Shapes',
  fractionsDecimals: 'Fractions & Decimals',
  ratiosProportions: 'Ratios & Proportions',
  negativeNumbers: 'Negative Numbers',
  expressionsEquations: 'Expressions & Equations',
  areaSurfaceVolume: 'Area, Surface Area & Volume',
  statistics: 'Statistics',
  wordProblems: 'Word Problems',
  rationalIrrational: 'Rational & Irrational Numbers',
  coordinatePlane: 'The Coordinate Plane',
  multiplicationTables: 'Multiplication Tables',
  shapeIdentification: 'Identifying Shapes',
  additionFacts: 'Addition Facts',
  subtractionFacts: 'Subtraction Facts',
  divisionFacts: 'Division Facts',
  fractionSimplification: 'Fraction Simplification',
  mixedNumbers: 'Mixed Numbers & Improper Fractions',
  propositionalLogic: 'Propositional Logic',
  quantifiers: 'Predicates & Quantifiers',
  inference: 'Rules of Inference',
  sets: 'Sets',
  functions: 'Functions',
  numberTheory: 'Number Theory',
  induction: 'Induction & Recursion',
  counting: 'Counting',
  probability: 'Discrete Probability',
  recurrences: 'Recurrences & Advanced Counting',
  relations: 'Relations',
  graphs: 'Graphs',
  trees: 'Trees',
  algorithms: 'Algorithms & Growth',
  booleanAlgebra: 'Boolean Algebra',
  automata: 'Automata & Computation',
  proofs: 'Proof Methods',
  sequences: 'Sequences & Summations',
  matrices: 'Matrices',
  cardinality: 'Cardinality of Sets',
};

// The registry's "grade" key is either a grade number or a college-level course.
export const COURSE_LABELS: Record<string, string> = {
  discrete: 'Discrete Mathematics',
};

/** Display name for a registry grade key: "Grade 6", or the course name such as "Discrete Mathematics". */
export function gradeLabel(gradeKey: string) {
  return COURSE_LABELS[gradeKey] || `Grade ${gradeKey}`;
}

export function topicLabel(topicKey: string) {
  return TOPIC_LABELS[topicKey] || topicKey;
}
