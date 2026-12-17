// Discrete Mathematics, section 2.6: matrices (arithmetic and products, shapes and the cost of
// multiplying, zero–one matrices and Boolean products, determinants and inverses).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';

const TOPIC = 'matrices';

export type Matrix = number[][];

const yesNo = (value: boolean): string => (value ? 'Yes' : 'No');
const minus = (n: number): string => (n < 0 ? `−${-n}` : String(n));
const paren = (n: number): string => (n < 0 ? `(${minus(n)})` : String(n));
const matrixText = (m: Matrix): string => `[${m.map((row) => `[${row.map(minus).join(', ')}]`).join(', ')}]`;
const asMatrix = (value: unknown): Matrix => value as Matrix;

export const rows = (m: Matrix): number => m.length;
export const cols = (m: Matrix): number => m[0].length;

export function multiply(a: Matrix, b: Matrix): Matrix {
  return a.map((row) => b[0].map((_, j) => row.reduce((sum, x, k) => sum + x * b[k][j], 0)));
}
export const addMatrices = (a: Matrix, b: Matrix): Matrix => a.map((row, i) => row.map((x, j) => x + b[i][j]));
export const transpose = (a: Matrix): Matrix => a[0].map((_, j) => a.map((row) => row[j]));
export const trace = (a: Matrix): number => a.reduce((s, row, i) => s + row[i], 0);
export const identity = (n: number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

function randomMatrix(rng: Rng, r: number, c: number, low: number, high: number): Matrix {
  return Array.from({ length: r }, () => Array.from({ length: c }, () => randomInt(rng, low, high)));
}

// --- Arithmetic ---------------------------------------------------------------------------------------------------------------------------------------

interface ArithMeta extends Record<string, unknown> {
  kind: 'sumEntry' | 'scalarEntry' | 'productEntry' | 'trace' | 'squareEntry';
  a: Matrix;
  b: Matrix;
  i: number;
  j: number;
  c: number;
}

const ARITH_STRATEGY = [
  'Matrices of the same size add entry by entry, and a scalar multiple cA multiplies every entry by c. The (i, j) entry of a product AB is the dot product of row i of A with column j of B: the sum over k of a_ik·b_kj. It exists only when A has as many columns as B has rows.',
  'You do not need the whole product to find one entry: compute just the dot product you need. The trace of a square matrix is the sum of its diagonal entries.',
];

const matrixArithmetic = makeGenerator<ArithMeta>({
  topic: TOPIC,
  id: 'matrixArithmetic',
  label: 'Matrix Sums, Scalar Multiples and Products',
  description: 'Compute an entry of a sum, a scalar multiple or a product of matrices, the trace of a product, or an entry of a matrix squared.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const r = randomInt(rng, 2, 3);
      const c = randomInt(rng, 2, 3);
      const a = randomMatrix(rng, r, c, -5, 9);
      const b = randomMatrix(rng, r, c, -5, 9);
      const i = randomInt(rng, 1, r);
      const j = randomInt(rng, 1, c);
      return rng() < 0.5 ? { kind: 'sumEntry', a, b, i, j, c: 0 } : { kind: 'scalarEntry', a, b: [[0]], i, j, c: randomChoice(rng, [-4, -3, -2, 2, 3, 4, 5, 6]) };
    }
    if (level === 'medium') {
      const m = randomInt(rng, 2, 3);
      const n = randomInt(rng, 2, 4);
      const p = randomInt(rng, 2, 3);
      return { kind: 'productEntry', a: randomMatrix(rng, m, n, -4, 6), b: randomMatrix(rng, n, p, -4, 6), i: randomInt(rng, 1, m), j: randomInt(rng, 1, p), c: 0 };
    }
    const n = 3;
    if (rng() < 0.5) return { kind: 'trace', a: randomMatrix(rng, n, n, -3, 5), b: randomMatrix(rng, n, n, -3, 5), i: 0, j: 0, c: 0 };
    const a = randomMatrix(rng, n, n, -3, 4);
    return { kind: 'squareEntry', a, b: [[0]], i: randomInt(rng, 1, n), j: randomInt(rng, 1, n), c: 0 };
  },
  build({ kind, a, b, i, j, c }) {
    const strategy = ARITH_STRATEGY;
    const A = asMatrix(a);
    const B = asMatrix(b);
    if (kind === 'sumEntry') {
      const answer = A[i - 1][j - 1] + B[i - 1][j - 1];
      return {
        prompt: `Let A = ${matrixText(A)} and B = ${matrixText(B)} (each inner list is a row). What is the entry in row ${i}, column ${j} of A + B?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [`Add the corresponding entries: ${minus(A[i - 1][j - 1])} + ${paren(B[i - 1][j - 1])} = ${minus(answer)}.`],
      };
    }
    if (kind === 'scalarEntry') {
      const answer = c * A[i - 1][j - 1];
      return {
        prompt: `Let A = ${matrixText(A)} (each inner list is a row). What is the entry in row ${i}, column ${j} of ${minus(c)}A?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [`Multiply the entry by the scalar: ${paren(c)}·${paren(A[i - 1][j - 1])} = ${minus(answer)}.`],
      };
    }
    if (kind === 'productEntry') {
      const product = multiply(A, B);
      const answer = product[i - 1][j - 1];
      const terms = A[i - 1].map((x, k) => `${paren(x)}·${paren(B[k][j - 1])}`);
      return {
        prompt: `Let A = ${matrixText(A)} (${rows(A)}×${cols(A)}) and B = ${matrixText(B)} (${rows(B)}×${cols(B)}), each inner list being a row. What is the entry in row ${i}, column ${j} of AB?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [`Take row ${i} of A and column ${j} of B and add the products of matching entries:`, `${terms.join(' + ')} = ${minus(answer)}.`],
      };
    }
    if (kind === 'trace') {
      const product = multiply(A, B);
      const answer = trace(product);
      return {
        prompt: `Let A = ${matrixText(A)} and B = ${matrixText(B)}, each inner list being a row. What is the trace of AB (the sum of the diagonal entries of the product)?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: ['Compute only the diagonal entries of AB, each as a row-by-column dot product:', ...product.map((row, k) => `Entry (${k + 1}, ${k + 1}) of AB = ${A[k].map((x, t) => `${paren(x)}·${paren(B[t][k])}`).join(' + ')} = ${minus(row[k])}.`), `Their sum is ${minus(answer)}.`],
      };
    }
    const square = multiply(A, A);
    const answer = square[i - 1][j - 1];
    const terms = A[i - 1].map((x, k) => `${paren(x)}·${paren(A[k][j - 1])}`);
    return {
      prompt: `Let A = ${matrixText(A)}, each inner list being a row. What is the entry in row ${i}, column ${j} of A² = A·A?`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy,
      steps: [`Row ${i} of A times column ${j} of A:`, `${terms.join(' + ')} = ${minus(answer)}.`],
    };
  },
});

// --- Shapes and the cost of multiplying -----------------------------------------------------------------------------------------------------

/** The fewest scalar multiplications to multiply a chain of matrices, with dimensions d0×d1, d1×d2, … */
export function chainCost(dims: readonly number[]): number {
  const n = dims.length - 1;
  const best: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len - 1 < n; i++) {
      const j = i + len - 1;
      best[i][j] = Infinity;
      for (let k = i; k < j; k++) best[i][j] = Math.min(best[i][j], best[i][k] + best[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1]);
    }
  }
  return best[0][n - 1];
}

interface ShapeMeta extends Record<string, unknown> {
  kind: 'defined' | 'entries' | 'multiplications' | 'symmetric' | 'chain';
  dims: number[];
  matrix: Matrix;
}

const SHAPE_STRATEGY = [
  'An m×n matrix has m rows and n columns. The product AB is defined exactly when the number of columns of A equals the number of rows of B; an m×n matrix times an n×p matrix is an m×p matrix.',
  'Computing each of the m·p entries of the product takes n multiplications, so the product needs m·n·p scalar multiplications. When three or more matrices are multiplied, the answer is the same whatever the grouping, but the cost is not, so choose the order carefully.',
  'A square matrix is symmetric when A = Aᵀ, that is, a_ij = a_ji for every i and j.',
];

const matrixShapes = makeGenerator<ShapeMeta>({
  topic: TOPIC,
  id: 'matrixShapes',
  label: 'Matrix Sizes, Cost and Symmetry',
  description: 'Decide when a product is defined, find its size and cost, test for symmetry, and find the cheapest order for a chain of products.',
  makeMeta(level, rng) {
    const none = { dims: [] as number[], matrix: [[0]] as Matrix };
    if (level === 'easy') {
      const m = randomInt(rng, 2, 9);
      const n = randomInt(rng, 2, 9);
      const p = randomInt(rng, 2, 9);
      if (rng() < 0.5) {
        const same = rng() < 0.5;
        return { ...none, kind: 'defined', dims: [m, n, same ? n : n + randomInt(rng, 1, 3), p] };
      }
      return { ...none, kind: 'entries', dims: [m, n, n, p] };
    }
    if (level === 'medium') {
      if (rng() < 0.5) return { ...none, kind: 'multiplications', dims: [randomInt(rng, 2, 12), randomInt(rng, 2, 12), randomInt(rng, 2, 12)] };
      const n = 3;
      const upper = randomMatrix(rng, n, n, 0, 9);
      const sym = rng() < 0.5;
      const matrix = upper.map((row, i) => row.map((x, j) => (j < i && sym ? upper[j][i] : x)));
      return { ...none, kind: 'symmetric', matrix };
    }
    for (let tries = 0; tries < 100; tries++) {
      const dims = Array.from({ length: 4 }, () => randomChoice(rng, [5, 10, 15, 20, 30, 50]));
      const costs = new Set<number>();
      const [d0, d1, d2, d3] = dims;
      costs.add(d0 * d1 * d2 + d0 * d2 * d3); // (AB)C
      costs.add(d1 * d2 * d3 + d0 * d1 * d3); // A(BC)
      if (costs.size === 2) return { ...none, kind: 'chain', dims };
    }
    return { ...none, kind: 'chain', dims: [10, 30, 5, 60] };
  },
  build({ kind, dims, matrix }) {
    const strategy = SHAPE_STRATEGY;
    if (kind === 'defined') {
      const [m, n, q, p] = dims;
      const defined = n === q;
      return {
        prompt: `A is a ${m}×${n} matrix and B is a ${q}×${p} matrix. Is the product AB defined? (Yes or No)`,
        answerDisplay: yesNo(defined),
        check: booleanCheckAnswer(defined),
        strategy,
        steps: [`A has ${n} columns and B has ${q} rows.`, defined ? 'They match, so AB is defined: Yes.' : 'They differ, so AB is not defined: No.'],
      };
    }
    if (kind === 'entries') {
      const [m, n, , p] = dims;
      return {
        prompt: `A is a ${m}×${n} matrix and B is a ${n}×${p} matrix. How many entries does the product AB have?`,
        answerDisplay: String(m * p),
        check: integerCheckAnswer(m * p),
        strategy,
        steps: [`AB is a ${m}×${p} matrix (rows of A by columns of B).`, `It has ${m}·${p} = ${m * p} entries.`],
      };
    }
    if (kind === 'multiplications') {
      const [m, n, p] = dims;
      return {
        prompt: `A is a ${m}×${n} matrix and B is a ${n}×${p} matrix. How many scalar multiplications does the usual method of computing AB use?`,
        answerDisplay: String(m * n * p),
        check: integerCheckAnswer(m * n * p),
        strategy,
        steps: [`AB has ${m}·${p} entries, and each is a dot product of length ${n}, which takes ${n} multiplications.`, `Total ${m}·${p}·${n} = ${m * n * p}.`],
      };
    }
    if (kind === 'symmetric') {
      const M = asMatrix(matrix);
      const t = transpose(M);
      const symmetric = M.every((row, i) => row.every((x, j) => x === t[i][j]));
      const bad = M.flatMap((row, i) => row.map((x, j) => [i, j, x] as const)).find(([i, j, x]) => x !== M[j][i]);
      return {
        prompt: `Is the matrix ${matrixText(M)} (each inner list is a row) symmetric? (Yes or No)`,
        answerDisplay: yesNo(symmetric),
        check: booleanCheckAnswer(symmetric),
        strategy,
        steps: symmetric ? ['Compare each entry a_ij with a_ji: they all match, so the matrix equals its transpose: Yes.'] : [`The entry in row ${bad ? bad[0] + 1 : 1}, column ${bad ? bad[1] + 1 : 1} is ${bad ? bad[2] : 0}, but the entry in row ${bad ? bad[1] + 1 : 1}, column ${bad ? bad[0] + 1 : 1} is ${bad ? M[bad[1]][bad[0]] : 0}.`, 'They differ, so the matrix is not symmetric: No.'],
      };
    }
    const [d0, d1, d2, d3] = dims;
    const left = d0 * d1 * d2 + d0 * d2 * d3;
    const right = d1 * d2 * d3 + d0 * d1 * d3;
    const best = chainCost(dims);
    return {
      prompt: `A is ${d0}×${d1}, B is ${d1}×${d2} and C is ${d2}×${d3}. What is the fewest scalar multiplications needed to compute ABC, choosing the better order of multiplication?`,
      answerDisplay: String(best),
      check: integerCheckAnswer(best),
      strategy,
      steps: [`(AB)C: AB costs ${d0}·${d1}·${d2} = ${d0 * d1 * d2} and gives ${d0}×${d2}; then times C costs ${d0}·${d2}·${d3} = ${d0 * d2 * d3}. Total ${left}.`, `A(BC): BC costs ${d1}·${d2}·${d3} = ${d1 * d2 * d3} and gives ${d1}×${d3}; then A times that costs ${d0}·${d1}·${d3} = ${d0 * d1 * d3}. Total ${right}.`, `The cheaper order costs ${best}.`],
    };
  },
});

// --- Zero–one matrices ----------------------------------------------------------------------------------------------------------------------------

export const joinMatrices = (a: Matrix, b: Matrix): Matrix => a.map((row, i) => row.map((x, j) => (x === 1 || b[i][j] === 1 ? 1 : 0)));
export const meetMatrices = (a: Matrix, b: Matrix): Matrix => a.map((row, i) => row.map((x, j) => (x === 1 && b[i][j] === 1 ? 1 : 0)));
/** The Boolean product A ⊙ B: c_ij = OR over k of (a_ik AND b_kj). */
export const booleanProduct = (a: Matrix, b: Matrix): Matrix => a.map((row) => b[0].map((_, j) => (row.some((x, k) => x === 1 && b[k][j] === 1) ? 1 : 0)));
export function booleanPower(a: Matrix, k: number): Matrix {
  let result = a;
  for (let i = 1; i < k; i++) result = booleanProduct(result, a);
  return result;
}
const countOnes = (m: Matrix): number => m.flat().reduce((s, x) => s + x, 0);

function randomZeroOne(rng: Rng, n: number, density: number): Matrix {
  return Array.from({ length: n }, () => Array.from({ length: n }, () => (rng() < density ? 1 : 0)));
}

interface BooleanMeta extends Record<string, unknown> {
  kind: 'join' | 'meet' | 'product' | 'power' | 'relation';
  a: Matrix;
  b: Matrix;
  k: number;
}

const BOOLEAN_STRATEGY = [
  'Zero–one matrices of the same size have a join A ∨ B (entry is 1 if either entry is 1) and a meet A ∧ B (entry is 1 only if both are 1). The Boolean product A ⊙ B has c_ij = 1 exactly when there is some k with a_ik = 1 and b_kj = 1: do the usual product but with AND for multiplication and OR for addition.',
  'The Boolean power A^[k] is A ⊙ A ⊙ … ⊙ A (k factors). If A is the matrix of a relation R on a set, then A^[k] is the matrix of Rᵏ (paths of length k), and A ⊙ B is the matrix of the composition of the relations.',
];

const booleanMatrices = makeGenerator<BooleanMeta>({
  topic: TOPIC,
  id: 'booleanMatrices',
  label: 'Zero–One Matrices and Boolean Products',
  description: 'Count the 1s in the join, meet or Boolean product of zero–one matrices, in a Boolean power, or in the matrix of a composite relation.',
  makeMeta(level, rng) {
    const none = { b: [[0]] as Matrix, k: 0 };
    if (level === 'easy') {
      const n = 3;
      return { kind: rng() < 0.5 ? 'join' : 'meet', a: randomZeroOne(rng, n, 0.5), b: randomZeroOne(rng, n, 0.5), k: 0 };
    }
    if (level === 'medium') return { kind: 'product', a: randomZeroOne(rng, 3, 0.4), b: randomZeroOne(rng, 3, 0.4), k: 0 };
    if (rng() < 0.5) return { kind: 'power', a: randomZeroOne(rng, 4, 0.4), ...none, k: randomInt(rng, 2, 3) };
    return { kind: 'relation', a: randomZeroOne(rng, 4, 0.35), b: randomZeroOne(rng, 4, 0.35), k: 0 };
  },
  build({ kind, a, b, k }) {
    const strategy = BOOLEAN_STRATEGY;
    const A = asMatrix(a);
    const B = asMatrix(b);
    if (kind === 'join' || kind === 'meet') {
      const result = kind === 'join' ? joinMatrices(A, B) : meetMatrices(A, B);
      const answer = countOnes(result);
      return {
        prompt: `Let A = ${matrixText(A)} and B = ${matrixText(B)} be zero–one matrices (each inner list is a row). How many 1s does the ${kind} A ${kind === 'join' ? '∨' : '∧'} B have?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [`${kind === 'join' ? 'A ∨ B' : 'A ∧ B'} = ${matrixText(result)}.`, `It has ${answer} ones.`],
      };
    }
    if (kind === 'product') {
      const result = booleanProduct(A, B);
      const answer = countOnes(result);
      return {
        prompt: `Let A = ${matrixText(A)} and B = ${matrixText(B)} be zero–one matrices (each inner list is a row). How many 1s does the Boolean product A ⊙ B have?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: ['Entry (i, j) is 1 when some k has a_ik = 1 and b_kj = 1.', `A ⊙ B = ${matrixText(result)}.`, `It has ${answer} ones.`],
      };
    }
    if (kind === 'power') {
      const steps: string[] = [];
      let current = A;
      for (let i = 2; i <= k; i++) {
        current = booleanProduct(current, A);
        steps.push(`A^[${i}] = ${matrixText(current)}.`);
      }
      const answer = countOnes(current);
      return {
        prompt: `Let A = ${matrixText(A)} be a zero–one matrix (each inner list is a row). How many 1s does the Boolean power A^[${k}] have?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [...steps, `The last matrix has ${answer} ones.`],
      };
    }
    const composite = booleanProduct(A, B);
    const answer = countOnes(composite);
    const pairs = (m: Matrix): number => countOnes(m);
    return {
      prompt: `Relations R and S on {1, 2, 3, 4} have the zero–one matrices M_R = ${matrixText(A)} and M_S = ${matrixText(B)} (row i, column j is 1 when i is related to j). How many pairs does the relation "R followed by S" have, whose matrix is the Boolean product M_R ⊙ M_S?`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy,
      steps: [`R has ${pairs(A)} pairs and S has ${pairs(B)} pairs.`, `M_R ⊙ M_S = ${matrixText(composite)}.`, `It has ${answer} ones, so the composite relation has ${answer} pairs.`],
    };
  },
});

// --- Determinants and inverses ----------------------------------------------------------------------------------------------------------------------------

export function determinant(m: Matrix): number {
  if (m.length === 1) return m[0][0];
  if (m.length === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
  return m[0].reduce((sum, x, j) => sum + (j % 2 === 0 ? 1 : -1) * x * determinant(minor(m, 0, j)), 0);
}
const minor = (m: Matrix, row: number, col: number): Matrix => m.filter((_, i) => i !== row).map((r) => r.filter((_, j) => j !== col));

/** The inverse of an integer matrix whose determinant is 1 or −1, through the adjugate. */
export function unimodularInverse(m: Matrix): Matrix {
  const det = determinant(m);
  const n = m.length;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      const cofactor = (i + j) % 2 === 0 ? determinant(n === 1 ? [[1]] : minor(m, j, i)) : -determinant(minor(m, j, i));
      return cofactor / det;
    }),
  );
}

function randomUnimodular(rng: Rng, n: number): Matrix {
  let m = identity(n);
  for (let step = 0; step < 6; step++) {
    const i = randomInt(rng, 0, n - 1);
    let j = randomInt(rng, 0, n - 1);
    if (j === i) j = (j + 1) % n;
    const c = randomChoice(rng, [-2, -1, 1, 2]);
    m = m.map((row, r) => (r === i ? row.map((x, k) => x + c * m[j][k]) : row));
  }
  if (rng() < 0.5) {
    const order = shuffle(rng, Array.from({ length: n }, (_, i) => i));
    m = order.map((r) => m[r]);
  }
  return m;
}

interface DetMeta extends Record<string, unknown> {
  kind: 'det2' | 'det3' | 'invertible' | 'inverseEntry';
  a: Matrix;
  i: number;
  j: number;
}

const DET_STRATEGY = [
  'For a 2×2 matrix [[a, b], [c, d]] the determinant is ad − bc. For 3×3, expand along the first row: a(ei − fh) − b(di − fg) + c(dh − eg), where the second matrix row is d, e, f and the third is g, h, i.',
  'A square matrix has an inverse exactly when its determinant is not 0. For 2×2, the inverse of [[a, b], [c, d]] is (1/det)·[[d, −b], [−c, a]]; in general the inverse is the adjugate (transposed matrix of cofactors) divided by the determinant. When the determinant is 1 or −1 the inverse has integer entries.',
];

const determinantInverse = makeGenerator<DetMeta>({
  topic: TOPIC,
  id: 'determinantInverse',
  label: 'Determinants and Inverses',
  description: 'Compute 2×2 and 3×3 determinants, decide whether a matrix is invertible, and find an entry of an inverse with determinant ±1.',
  makeMeta(level, rng) {
    if (level === 'easy') return { kind: 'det2', a: randomMatrix(rng, 2, 2, -6, 9), i: 0, j: 0 };
    if (level === 'medium') {
      if (rng() < 0.6) return { kind: 'det3', a: randomMatrix(rng, 3, 3, -3, 5), i: 0, j: 0 };
      const singular = rng() < 0.5;
      let a = randomMatrix(rng, 3, 3, -3, 5);
      if (singular) a = [a[0], a[1], a[0].map((x, k) => 2 * x - a[1][k])];
      return { kind: 'invertible', a, i: 0, j: 0 };
    }
    const n = rng() < 0.5 ? 2 : 3;
    return { kind: 'inverseEntry', a: randomUnimodular(rng, n), i: randomInt(rng, 1, n), j: randomInt(rng, 1, n) };
  },
  build({ kind, a, i, j }) {
    const strategy = DET_STRATEGY;
    const A = asMatrix(a);
    const det = determinant(A);
    if (kind === 'det2') {
      return {
        prompt: `What is the determinant of ${matrixText(A)} (each inner list is a row)?`,
        answerDisplay: String(det),
        check: integerCheckAnswer(det),
        strategy,
        steps: [`ad − bc = ${paren(A[0][0])}·${paren(A[1][1])} − ${paren(A[0][1])}·${paren(A[1][0])} = ${minus(A[0][0] * A[1][1])} − ${paren(A[0][1] * A[1][0])} = ${minus(det)}.`],
      };
    }
    if (kind === 'det3' || kind === 'invertible') {
      const [[p, q, r], [d, e, f], [g, h, k]] = A;
      const expansion = `${paren(p)}·(${paren(e)}·${paren(k)} − ${paren(f)}·${paren(h)}) − ${paren(q)}·(${paren(d)}·${paren(k)} − ${paren(f)}·${paren(g)}) + ${paren(r)}·(${paren(d)}·${paren(h)} − ${paren(e)}·${paren(g)})`;
      if (kind === 'det3') {
        return {
          prompt: `What is the determinant of ${matrixText(A)} (each inner list is a row)?`,
          answerDisplay: String(det),
          check: integerCheckAnswer(det),
          strategy,
          steps: ['Expand along the first row:', `${expansion} = ${minus(det)}.`],
        };
      }
      const invertible = det !== 0;
      return {
        prompt: `Does the matrix ${matrixText(A)} (each inner list is a row) have an inverse? (Yes or No)`,
        answerDisplay: yesNo(invertible),
        check: booleanCheckAnswer(invertible),
        strategy,
        steps: ['A square matrix is invertible exactly when its determinant is nonzero. Expanding along the first row:', `${expansion} = ${minus(det)}.`, invertible ? 'The determinant is not 0, so it is invertible: Yes.' : 'The determinant is 0, so it has no inverse: No.'],
      };
    }
    const inverse = unimodularInverse(A);
    const answer = inverse[i - 1][j - 1];
    return {
      prompt: `The matrix A = ${matrixText(A)} (each inner list is a row) has determinant ${minus(det)}, so its inverse has whole-number entries. What is the entry in row ${i}, column ${j} of A⁻¹?`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy,
      steps: [`The inverse is the adjugate divided by the determinant ${minus(det)}.`, `The entry in row ${i}, column ${j} is the cofactor of the entry in row ${j}, column ${i} of A, divided by ${minus(det)}: ${minus(answer)}.`, `(Check: A times A⁻¹ = ${matrixText(multiply(A, inverse))}, the identity.)`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [matrixArithmetic, matrixShapes, booleanMatrices, determinantInverse];

export const _internal = { matrixText, randomUnimodular };
