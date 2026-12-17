// Discrete Mathematics, chapter 3 (continued): big-Theta degrees, big-Omega witnesses and which problems
// are known to have polynomial-time algorithms (the P versus NP landscape).
import { randomChoice, randomInt } from '../../core/rng.ts';
import type { ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';
import { makeCuratedGenerator } from './curated.ts';
import type { CuratedCase } from './curated.ts';

const TOPIC = 'algorithms';

// --- Θ degrees and Ω witnesses -------------------------------------------------------------------------------------------------------------

interface ThetaMeta extends Record<string, unknown> {
  kind: 'degree' | 'upper' | 'omega';
  form: number;
  a: number;
  b: number;
  c: number;
  k: number;
}

/** The smallest C with a n² + b n + c ≤ C n² for all n ≥ 1. */
export function smallestUpperConstant(a: number, b: number, c: number): number {
  let best = 0;
  for (let n = 1; n <= 200; n++) best = Math.max(best, (a * n * n + b * n + c) / (n * n));
  return Math.ceil(best - 1e-9);
}

/** The smallest n₀ so that (a/2)·n² ≤ a n² − b n − c for every n ≥ n₀. */
export function smallestOmegaStart(a: number, b: number, c: number): number {
  let lastFail = 0;
  for (let n = 1; n <= 400; n++) if (a * n * n - b * n - c < (a / 2) * n * n) lastFail = n;
  return lastFail + 1;
}

const THETA_STRATEGY = [
  'f is Θ(g) when there are positive constants c₁, c₂ and a starting point n₀ with c₁·g(n) ≤ f(n) ≤ c₂·g(n) for all n ≥ n₀: f grows at the same rate as g. For a sum of terms, only the fastest-growing term matters, and its coefficient can be ignored. Logarithms grow more slowly than any positive power of n.',
  'To show f(n) = O(g(n)) with an explicit constant, bound every term by a multiple of g(n) for n ≥ 1. To show f(n) = Ω(g(n)), find a smaller multiple of g(n) that f(n) stays above once n is large enough.',
];

const bigOmegaTheta = makeGenerator<ThetaMeta>({
  topic: TOPIC,
  id: 'bigOmegaTheta',
  label: 'Big-Theta Degrees and Big-Omega Witnesses',
  description: 'Find the degree k with f(n) = Θ(n^k), a constant that bounds f above, or the point from which f stays above half its leading term.',
  makeMeta(level, rng) {
    if (level === 'easy') {
      const k = randomInt(rng, 2, 5);
      return { kind: 'degree', form: randomInt(rng, 0, 2), a: randomInt(rng, 2, 9), b: randomInt(rng, 5, 60), c: randomInt(rng, 10, 200), k };
    }
    if (level === 'medium') return { kind: 'upper', form: 0, a: randomInt(rng, 1, 6), b: randomInt(rng, 1, 9), c: randomInt(rng, 1, 15), k: 2 };
    return { kind: 'omega', form: 0, a: randomChoice(rng, [2, 4, 6, 8]), b: randomInt(rng, 2, 14), c: randomInt(rng, 5, 40), k: 2 };
  },
  build({ kind, form, a, b, c, k }) {
    const strategy = THETA_STRATEGY;
    if (kind === 'degree') {
      const power = (e: number) => (e === 1 ? 'n' : `n^${e}`);
      if (form === 0) {
        return { prompt: `The function f(n) = ${a}${power(k)} + ${b}${power(k - 1)} + ${c} is Θ(n^k). What is k?`, answerDisplay: String(k), check: integerCheckAnswer(k), strategy, steps: [`The fastest-growing term is ${a}${power(k)}, since ${power(k)} beats ${power(k - 1)} and the constant.`, `The coefficient does not change the growth rate, so f(n) is Θ(n^${k}), and k = ${k}.`] };
      }
      if (form === 1) {
        return { prompt: `The function f(n) = ${a}${power(k)} + ${b}${power(k - 1)} log n + ${c}n is Θ(n^k). What is k?`, answerDisplay: String(k), check: integerCheckAnswer(k), strategy, steps: [`${power(k - 1)} log n grows more slowly than ${power(k)}, because log n is smaller than n, and ${c}n is smaller still (k ≥ 2).`, `So the first term dominates, f(n) is Θ(n^${k}), and k = ${k}.`] };
      }
      const p = Math.max(1, k - 2);
      const q = k - p;
      return { prompt: `The function f(n) = (${power(p)} + ${c})(${a}${power(q)} + ${b}) is Θ(n^k). What is k?`, answerDisplay: String(k), check: integerCheckAnswer(k), strategy, steps: [`Multiplying out, the leading term is ${power(p)} · ${a}${power(q)} = ${a}${power(k)}.`, `So f(n) is Θ(n^${k}), and k = ${k}.`] };
    }
    if (kind === 'upper') {
      const answer = smallestUpperConstant(a, b, c);
      return {
        prompt: `Let f(n) = ${a}n² + ${b}n + ${c}. What is the smallest integer C such that f(n) ≤ C·n² for all n ≥ 1?`,
        answerDisplay: String(answer),
        check: integerCheckAnswer(answer),
        strategy,
        steps: [`Divide by n²: f(n)/n² = ${a} + ${b}/n + ${c}/n², which is largest at n = 1 and decreases as n grows.`, `At n = 1 it equals ${a} + ${b} + ${c} = ${a + b + c}, so C = ${answer}.`],
      };
    }
    const answer = smallestOmegaStart(a, b, c);
    const half = a / 2;
    const hn = `${half === 1 ? '' : half}n²`;
    const neg = (v: number): string => (v < 0 ? `−${-v}` : String(v));
    return {
      prompt: `Let f(n) = ${a}n² − ${b}n − ${c}. What is the smallest n₀ such that f(n) ≥ ${hn} for every n ≥ n₀?`,
      answerDisplay: String(answer),
      check: integerCheckAnswer(answer),
      strategy,
      steps: [`f(n) ≥ ${hn} exactly when ${hn} − ${b}n − ${c} ≥ 0.`, `Test values: at n = ${answer - 1} the expression is ${neg(half * (answer - 1) ** 2 - b * (answer - 1) - c)} (negative), and at n = ${answer} it is ${half * answer ** 2 - b * answer - c} (not negative), and it keeps growing after that. So n₀ = ${answer}, which shows f(n) = Ω(n²).`].map((s, i) => (i === 1 && answer === 1 ? `At n = 1 the expression is ${half - b - c}, which is already not negative, so n₀ = 1.` : s)),
    };
  },
});

// --- Which problems have known polynomial-time algorithms? -------------------------------------------------------------------------------

export const COMPLEXITY_CASES: CuratedCase[] = [
  { tier: 'easy', text: 'sorting a list of n numbers', answer: 'Yes', why: 'Merge sort runs in O(n log n) time, which is polynomial.' },
  { tier: 'easy', text: 'finding a shortest path between two vertices of a graph with positive edge weights', answer: 'Yes', why: 'Dijkstra’s algorithm solves it in O(n²) time.' },
  { tier: 'easy', text: 'finding a minimum spanning tree of a weighted graph', answer: 'Yes', why: 'Kruskal’s and Prim’s algorithms both run in polynomial time.' },
  { tier: 'easy', text: 'deciding whether a graph has a Hamilton circuit', answer: 'No', why: 'Hamilton circuit is NP-complete: no polynomial-time algorithm is known, and finding one would show P = NP.' },
  { tier: 'easy', text: 'the traveling salesman problem (finding the shortest tour through all cities)', answer: 'No', why: 'Its decision version is NP-complete, so no polynomial-time algorithm is known.' },
  { tier: 'medium', text: 'deciding whether a number is prime', answer: 'Yes', why: 'The AKS algorithm (2002) tests primality in polynomial time in the number of digits.' },
  { tier: 'medium', text: 'finding a maximum flow in a network', answer: 'Yes', why: 'The Ford–Fulkerson method with shortest augmenting paths (Edmonds–Karp) is polynomial.' },
  { tier: 'medium', text: 'finding a maximum matching in a bipartite graph', answer: 'Yes', why: 'It reduces to maximum flow, which has a polynomial-time algorithm.' },
  { tier: 'medium', text: 'deciding whether a Boolean formula is satisfiable (SAT)', answer: 'No', why: 'SAT was the first problem shown to be NP-complete (the Cook–Levin theorem). No polynomial algorithm is known.' },
  { tier: 'medium', text: 'factoring an integer into primes', answer: 'No', why: 'No polynomial-time algorithm is known on ordinary computers; the security of RSA depends on this.' },
  { tier: 'medium', text: 'deciding whether a graph can be colored with 3 colors', answer: 'No', why: '3-colorability is NP-complete, so no polynomial algorithm is known.' },
  { tier: 'hard', text: 'deciding whether a graph has an Euler circuit', answer: 'Yes', why: 'A connected graph has an Euler circuit exactly when every vertex has even degree, which can be checked in polynomial time.' },
  { tier: 'hard', text: 'deciding whether a Boolean formula in which every clause has two literals (2-SAT) is satisfiable', answer: 'Yes', why: '2-SAT can be solved in linear time using implication graphs, even though 3-SAT is NP-complete.' },
  { tier: 'hard', text: 'deciding whether two DFAs accept the same language', answer: 'Yes', why: 'Minimize both machines (or test the product automaton for a state that accepts for only one) in polynomial time.' },
  { tier: 'hard', text: 'finding a largest clique in a graph', answer: 'No', why: 'The decision version, “is there a clique of size k?”, is NP-complete, so no polynomial algorithm is known.' },
  { tier: 'hard', text: 'deciding whether a graph has a vertex cover of size at most k (k part of the input)', answer: 'No', why: 'Vertex cover is NP-complete, so no polynomial-time algorithm is known.' },
  { tier: 'hard', text: 'deciding whether some subset of n given numbers (written in binary) adds up to exactly S', answer: 'No', why: 'Subset sum is NP-complete when the numbers are written in binary, so no polynomial algorithm is known. (It can be solved in time polynomial in the values of the numbers, which is not polynomial in their length.)' },
];

const complexityClasses = makeCuratedGenerator({
  topic: TOPIC,
  id: 'complexityClasses',
  label: 'Polynomial Time, NP and P versus NP',
  description: 'Say whether a well-known problem has a known polynomial-time algorithm.',
  cases: COMPLEXITY_CASES,
  prompt: (text) => `Is there a known algorithm that solves this problem in polynomial time: ${text}?`,
  strategy: ['The class P contains the decision problems with polynomial-time algorithms. NP contains the problems whose “yes” answers can be checked in polynomial time. Every problem in P is in NP, and whether P = NP is the major open question.', 'NP-complete problems are the hardest in NP: if any one had a polynomial algorithm, all would. Examples are SAT, 3-colorability, Hamilton circuit, clique, vertex cover and subset sum. None of them has a known polynomial algorithm. Sorting, shortest paths, spanning trees, flows, matching, primality and Euler circuits do.'],
  conclusion: (answer) => (answer === 'Yes' ? 'So a polynomial-time algorithm is known. Yes.' : 'So no polynomial-time algorithm is known. No.'),
});

export const generators: ProblemGeneratorModule[] = [bigOmegaTheta, complexityClasses];
