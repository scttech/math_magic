# Discrete Mathematics course

A college-level course, written as a refresher for an adult learner. It lives next to the grade 5 and 6 material but is a separate course: its registry key is `discrete`, and it shows up as "Discrete Mathematics" in the Learn, Quiz and Worksheet pickers.

All lesson text, examples and practice problems are original. The books and course below are used for topic selection and ordering, not copied.

## Sources

| Role | Source | What it adds |
|---|---|---|
| Spine | Rosen, *Discrete Mathematics and Its Applications*, 8th ed. | The chapter order and the topic list below. |
| Supplement | Levin, *Discrete Mathematics: An Open Introduction*, 4th ed. (CC BY-NC-SA 4.0) | A gentler proof-writing introduction, proofs about discrete structures, counting and graph theory with many worked examples. |
| Supplement | Gallier and Quaintance, *Mathematical Foundations and Aspects of Discrete Mathematics* (2025) | Proof templates and deduction trees, relations and functions in depth, equivalence relations and partitions, partial orders and lattices, Möbius inversion. |
| Supplement | `DiscMaths4CompSc.pdf` (a scanned text, so its extracted text is unreliable) | Sets, proof templates and induction, formal logic, relations, functions, analysis of algorithms, graph theory, counting and recurrences, from a computer-science angle. |
| Supplement | MIT OpenCourseWare 6.042J, *Mathematics for Computer Science*, Fall 2010 (CC BY-NC-SA 4.0, per the site's license link) | Lecture videos, 12 problem sets with solutions, exams and course notes. Adds stable matching and Hall's theorem, communication networks, scheduling with partial orders, sums and asymptotics, linear and divide-and-conquer recurrences, and probability through large deviations and random walks. |

MIT course page: https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/

## Course map

"Built" means the topic has generators (practice problems with worked help) and lessons.

| Rosen chapter | Topic key | Status | Notes and supplements |
|---|---|---|---|
| 1.1–1.3 Propositional logic, equivalences | `propositionalLogic` | Built | Truth values, truth tables, tautologies, converse/inverse/contrapositive, rewriting with equivalences. Levin ch. 1; Gallier ch. 1. |
| 1.4–1.5 Predicates and quantifiers | `quantifiers` | Built | Truth over a finite domain, nested quantifiers, negation. |
| 1.6 Rules of inference | `inference` | Built | Naming rules, valid and invalid arguments. Fallacies included. |
| 1.7–1.8 Proofs and proof strategy | `proofs` | Built | Because free-form proofs cannot be graded automatically, practice is the checkable part: what to assume and what to reach in direct, contrapositive and contradiction proofs, choosing the natural technique, truth of the converse, inverse and contrapositive, smallest counterexamples (Euler's polynomial, Mersenne and Fermat numbers), proof by cases on residues, parity arguments, rational and irrational numbers. Levin ch. 1.4–1.5; Gallier ch. 1. Still to add: existence and uniqueness proofs, without loss of generality, ordering the steps of a proof. |
| 2.1–2.2 Sets and set operations | `sets` | Built | Operations, counting, power sets, Cartesian products, ∈ versus ⊆, the named set laws, deciding set identities by Venn regions, and simplifying expressions with the laws. Still to add: generalized unions and intersections, indexed families of sets, multisets. |
| 2.3 Functions | `functions` | Built | One-to-one and onto, composition, floor and ceiling, when a function has an inverse (including residues mod m), evaluating inverses and inverses of compositions, and images and preimages of sets. Still to add: partial functions, the graph of a function, proofs that a specific function is one-to-one or onto. |
| 2.4 Sequences and summations | `sequences` | Built | Terms of arithmetic, geometric and quadratic sequences, closed forms for arithmetic, geometric (including infinite), square and cube sums, double sums, telescoping sums and products. MIT 6.042J sums lectures. Still to add: index shifting, the Π notation in general, harmonic numbers. |
| 2.5 Cardinality of sets | `cardinality` | Built | Countable and uncountable sets (with reasons), sizes of unions, products, power sets, functions, one-to-one functions, bijections, relations and onto functions, explicit lists of the integers and of pairs, and the diagonal argument on binary strings. Still to add: the Schröder–Bernstein theorem, cardinality of ℝ versus P(ℕ), computable and uncomputable functions. |
| 2.6 Matrices | `matrices` | Built | Sums, scalar multiples and products (single entries, trace, A²), when a product is defined and what it costs, the cheapest order for a chain of products, symmetry, zero–one matrices (join, meet, Boolean product and power, composite relations), 2×2 and 3×3 determinants, invertibility and inverses with determinant ±1. Still to add: Gaussian elimination, general inverses, adjacency-matrix walks in graphs. |
| 3 Algorithms and growth | `algorithms` | Built | Big-O claims by the fastest term, witnesses and explicit constants, polynomial degrees, crossover points, counting loop iterations (stepping, nested, triangular, doubling), tracing linear and binary search, bubble sort and the Euclidean algorithm, running-time scaling and step budgets. Still to add: big-Omega and big-Theta proofs, the master theorem (see recurrences), pseudocode writing, P versus NP. |
| 4 Number theory and cryptography | `numberTheory` | Built | Remainders and repeated squaring, congruences, gcd/lcm, modular inverses and linear congruences, prime factorization (divisors, φ), binary and hex, RSA by hand, the Chinese remainder theorem (coprime and non-coprime moduli, counting solutions), Fermat's little theorem and Euler's theorem (reducing exponents, inverses, the Fermat test), and powers modulo pq with both. Still to add: primitive roots, the discrete logarithm, pseudoprimes in depth. |
| 5 Induction and recursion | `induction` | Built | Summation formulas, where an inequality starts to hold, recursive sequences, strong induction (postage), recursively defined sets. MIT lectures 2–3. Proofs themselves are not graded: practice is the computation around a proof. Still to add: program correctness. |
| 6 Counting | `counting` | Built | Product and sum rules, permutations (with restrictions, circular, repeated letters), combinations, pigeonhole, binomial coefficients, inclusion–exclusion, stars and bars. Levin counting chapter. Still to add: permutations and combinations with repetition, the derangement count. |
| 7 Discrete probability | `probability` | Built | Equally likely outcomes, conditional probability and Bayes' theorem, independence, expected value (with linearity), variance, binomial probabilities. Answers are exact fractions; decimals and percentages also work. MIT probability lectures. Still to add: random variables beyond these, Markov and Chebyshev bounds, the birthday problem. |
| 8 Advanced counting | `recurrences` | Built | Modeling with recurrences, first-order closed forms, characteristic roots (distinct and repeated), divide-and-conquer and the master theorem, generating functions, derangements and onto functions. MIT lectures on linear and divide-and-conquer recurrences. Still to add: nonhomogeneous recurrences with polynomial terms, solving recurrences with generating functions. |
| 9 Relations | `relations` | Built | Reflexive, symmetric, antisymmetric and transitive tests, closures, composition, counting relations, equivalence classes and Bell numbers, divisibility posets (maximal elements, bounds, covers, chains, antichains). Gallier ch. 4–5; MIT lecture 11. Still to add: n-ary relations and databases, Warshall's algorithm by matrix, Hasse diagrams, topological sorting. |
| 10 Graphs | `graphs` | Built | Degrees and the handshake theorem (with Havel–Hakimi), components and bridges, Euler and Hamilton circuits, bipartite graphs and chromatic number, Dijkstra's algorithm, isomorphism, Euler's formula and planarity. MIT graph theory lectures. Still to add: adjacency and incidence matrices, matching and Hall's theorem, directed graphs, network flow. |
| 11 Trees | `trees` | Built | Tree properties and full m-ary counts, binary search trees and traversals (including rebuilding from two traversals), prefix/postfix/infix expressions, spanning trees and their counts, Kruskal's algorithm (minimum and maximum), Huffman codes and prefix codes, the sorting lower bound. Still to add: Prim's algorithm traces, backtracking, game trees. |
| 12 Boolean algebra | `booleanAlgebra` | Built | Evaluating expressions and counting truth-table rows, sum-of-products and product-of-sums (with an expression checker that accepts any equivalent formula), duals and De Morgan complements, counting Boolean functions, logic circuits, prime implicants and minimal covers (Karnaugh/Quine–McCluskey). Still to add: Boolean identity proofs, functional completeness exercises, don't-care conditions, adders and other combinational circuits. |
| 13 Computation models | `automata` | Built | DFAs (tracing, reachable states, shortest accepted string, counting accepted strings), NFAs with ε-moves and the subset construction, finite-state machines with output, regular expressions, phrase-structure grammars (membership, counting, derivation length), Turing machines (bit flipper, parity appender, binary incrementer). Still to add: regular-language closure and the pumping lemma, DFA minimization, converting between DFAs and regular expressions, the halting problem. |

## How the practice works

- **Typed answers.** Quizzes take typed text, so `js/core/answerCheckers.ts` parses it: sets compare in any order (including sets of sets and ordered pairs), truth-table columns accept `TFFT`, `T F F T` or `1001`, formulas are compared by truth table, and named answers accept common spellings.
- **Formulas.** `js/core/propositionalLogic.ts` parses `p & ~q -> r` as well as `p ∧ ¬q → r`, evaluates formulas, builds truth tables and tests equivalence. Expect later topics, such as Boolean algebra, to reuse it.
- **Help.** Every generator has an `explain()`, so every question has a worked solution on its Help page and in lessons.

## Adding a topic

1. Write the generators in `js/generators/discrete/<topic>.ts`. Each one needs `generate()`, a `checkAnswer`, and an `explain()` whose final answer matches the problem's `answerDisplay`. Keep `meta` plain data, because it is stored in a URL.
2. Import and spread it in `js/generators/discrete/index.ts`.
3. Add the topic's display name to `TOPIC_LABELS` in `js/app/topicLabels.js`.
4. Write lessons in `js/core/discreteLessons.ts`. Each lesson names one generator for its checkpoints.
5. Add the topic to the expected list in `tests/generators/discrete/discrete.test.js`. The uniform checks there cover every new generator automatically.
