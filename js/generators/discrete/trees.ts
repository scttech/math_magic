// Discrete Mathematics, chapter 11: trees (tree facts, binary search trees and traversals,
// expression notation, spanning trees, minimum spanning trees and Huffman codes).
import { randomChoice, randomInt, shuffle } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { CheckAnswer, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { booleanCheckAnswer, integerCheckAnswer } from '../../core/answerCheckers.ts';
import { makeGenerator } from './relations.ts';
import { components, randomEdges } from './graphs.ts';
import type { Edge } from './graphs.ts';

const TOPIC = 'trees';

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const yesNo = (value: boolean): string => (value ? 'Yes' : 'No');
const asEdges = (value: unknown): Edge[] => value as Edge[];
const edgeList = (edges: readonly Edge[]): string => [...edges].sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(([a, b]) => `${a}–${b}`).join(', ');

/** Accepts the same sequence of numbers or letters, in the same order, however it is separated. */
const sequenceCheck = (expected: readonly (number | string)[]): CheckAnswer => (input) => {
  if (typeof input !== 'string') return false;
  const tokens = input.match(/[A-Za-z0-9]+/g) ?? [];
  return tokens.length === expected.length && tokens.every((t, i) => t.toLowerCase() === String(expected[i]).toLowerCase());
};

// --- Tree facts -------------------------------------------------------------------------------------------------------

export const isTree = (n: number, edges: readonly Edge[]): boolean => edges.length === n - 1 && components(n, edges).length === 1;

/** The fewest comparisons any comparison sort needs in the worst case: ⌈log₂ n!⌉. */
export function sortingBound(n: number): number {
  let factorial = 1;
  for (let k = 2; k <= n; k++) factorial *= k;
  let bits = 0;
  while (2 ** bits < factorial) bits++;
  return bits;
}

/** The smallest height of an m-ary tree with the given number of leaves. */
export function minHeight(m: number, leaves: number): number {
  let h = 0;
  while (m ** h < leaves) h++;
  return h;
}

function randomTree(rng: Rng, n: number): Edge[] {
  const edges: Edge[] = [];
  const order = shuffle(rng, range(n));
  for (let i = 1; i < n; i++) {
    const parent = order[randomInt(rng, 0, i - 1)];
    edges.push(parent < order[i] ? [parent, order[i]] : [order[i], parent]);
  }
  return edges;
}

interface FactMeta extends Record<string, unknown> {
  kind: 'edges' | 'fullMary' | 'maxLeaves' | 'minHeight' | 'isTree' | 'sortBound';
  n: number;
  m: number;
  x: number;
  ask: number;
  edges: Edge[];
}

const FACT_STRATEGY = [
  'A tree is a connected graph with no cycles. A tree with n vertices has exactly n − 1 edges; a forest with n vertices and c trees has n − c.',
  'A graph with n vertices is a tree exactly when it is connected and has n − 1 edges (either condition alone is not enough).',
  'In a full m-ary tree every internal vertex has exactly m children, so n = m·i + 1 for i internal vertices, and the leaves are l = n − i = (m − 1)·i + 1.',
  'An m-ary tree of height h has at most m^h leaves, so l leaves need height at least ⌈log_m l⌉. A decision tree for sorting n items has n! leaves, so it needs height at least ⌈log₂ n!⌉.',
];

const treeFacts = makeGenerator<FactMeta>({
  topic: TOPIC,
  id: 'treeFacts',
  label: 'Tree Properties',
  description: 'Count edges, vertices and leaves of trees and m-ary trees, bound the height, and decide whether a graph is a tree.',
  makeMeta(level, rng) {
    const none = { n: 0, m: 0, x: 0, ask: 0, edges: [] as Edge[] };
    if (level === 'easy') {
      if (rng() < 0.5) return { ...none, kind: 'edges', n: randomInt(rng, 6, 40), x: 1 };
      const n = randomInt(rng, 10, 40);
      return { ...none, kind: 'edges', n, x: randomInt(rng, 2, 5) };
    }
    if (level === 'medium') {
      const m = randomInt(rng, 2, 5);
      const roll = rng();
      if (roll < 0.6) return { ...none, kind: 'fullMary', m, x: randomInt(rng, 4, 20), ask: randomInt(rng, 0, 2) };
      return { ...none, kind: 'maxLeaves', m, x: randomInt(rng, 2, 5) };
    }
    const roll = rng();
    if (roll < 0.4) {
      const n = randomInt(rng, 5, 7);
      const wantYes = rng() < 0.5;
      let edges = randomTree(rng, n);
      if (!wantYes) {
        for (let tries = 0; tries < 200; tries++) {
          const extra = randomEdges(rng, n, n * n)[randomInt(rng, 0, (n * (n - 1)) / 2 - 1)];
          const present = edges.some(([a, b]) => a === extra[0] && b === extra[1]);
          if (present) continue;
          if (rng() < 0.5) {
            edges = [...edges, extra];
          } else {
            const drop = randomInt(rng, 0, edges.length - 1);
            edges = [...edges.slice(0, drop), ...edges.slice(drop + 1), extra];
            if (isTree(n, edges)) continue;
          }
          break;
        }
      }
      return { ...none, kind: 'isTree', n, edges };
    }
    if (roll < 0.7) return { ...none, kind: 'minHeight', m: randomInt(rng, 2, 4), x: randomInt(rng, 10, 100) };
    return { ...none, kind: 'sortBound', n: randomInt(rng, 4, 9) };
  },
  build({ kind, n, m, x, ask, edges }) {
    const strategy = FACT_STRATEGY;
    switch (kind) {
      case 'edges': {
        const answer = n - x;
        return {
          prompt: x === 1 ? `A tree has ${n} vertices. How many edges does it have?` : `A forest has ${n} vertices and consists of ${x} trees. How many edges does it have?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: x === 1 ? [`A tree on n vertices has n − 1 edges: ${n} − 1 = ${answer}.`] : [`Each tree on k vertices has k − 1 edges, so the forest has n − c edges: ${n} − ${x} = ${answer}.`],
        };
      }
      case 'fullMary': {
        const label = ['vertices', 'leaves', 'internal vertices'];
        const known = ask === 2 ? `${(m - 1) * x + 1} leaves` : `${x} internal vertices`;
        const answer = ask === 0 ? m * x + 1 : ask === 1 ? (m - 1) * x + 1 : x;
        const steps =
          ask === 0
            ? [`n = m·i + 1 = ${m}·${x} + 1 = ${answer}.`]
            : ask === 1
              ? [`Total vertices n = m·i + 1 = ${m}·${x} + 1 = ${m * x + 1}.`, `Leaves = n − i = ${m * x + 1} − ${x} = ${answer}.`]
              : [`Leaves l = (m − 1)·i + 1, so (m − 1)·i = ${(m - 1) * x}.`, `i = ${(m - 1) * x}/${m - 1} = ${answer}.`];
        return {
          prompt: `A full ${m}-ary tree has ${known}. How many ${label[ask]} does it have?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps,
        };
      }
      case 'maxLeaves':
        return {
          prompt: `What is the largest number of leaves a ${m}-ary tree of height ${x} can have?`,
          answerDisplay: String(m ** x),
          check: integerCheckAnswer(m ** x),
          strategy,
          steps: [`Level k can hold at most ${m}^k vertices, so the leaves are at most ${m}^${x} = ${m ** x}.`],
        };
      case 'minHeight': {
        const h = minHeight(m, x);
        return {
          prompt: `What is the smallest possible height of an ${m}-ary tree with ${x} leaves?`,
          answerDisplay: String(h),
          check: integerCheckAnswer(h),
          strategy,
          steps: [`Height h allows at most ${m}^h leaves, so we need ${m}^h ≥ ${x}.`, `${m}^${h - 1} = ${m ** (h - 1)} < ${x} ≤ ${m ** h} = ${m}^${h}, so the height is ${h}.`],
        };
      }
      case 'isTree': {
        const list = asEdges(edges);
        const connected = components(n, list).length === 1;
        const answer = isTree(n, list);
        const steps = [`There are ${n} vertices and ${list.length} edges; a tree needs exactly ${n - 1}.`];
        if (list.length !== n - 1) steps.push(`${list.length} ≠ ${n - 1}, so it is not a tree.`);
        else steps.push(`The count matches. Now check connectivity: the graph has ${components(n, list).length} component${connected ? '' : 's'}.`, connected ? 'Connected with n − 1 edges, so it is a tree.' : 'It is disconnected (so it must contain a cycle), so it is not a tree.');
        return {
          prompt: `A graph has vertices ${range(n).join(', ')} and edges ${edgeList(list)}. Is it a tree? (Yes or No)`,
          answerDisplay: yesNo(answer),
          check: booleanCheckAnswer(answer),
          strategy,
          steps,
        };
      }
      default: {
        const bound = sortingBound(n);
        let factorial = 1;
        for (let k = 2; k <= n; k++) factorial *= k;
        return {
          prompt: `Any algorithm that sorts ${n} distinct items using only comparisons corresponds to a binary decision tree. At least how many comparisons does it need in the worst case?`,
          answerDisplay: String(bound),
          check: integerCheckAnswer(bound),
          strategy,
          steps: [`The tree needs a leaf for each of the ${n}! = ${factorial} orderings, and a binary tree of height h has at most 2^h leaves.`, `So 2^h ≥ ${factorial}. Since 2^${bound - 1} = ${2 ** (bound - 1)} < ${factorial} ≤ ${2 ** bound} = 2^${bound}, h = ${bound}.`],
        };
      }
    }
  },
});

// --- Binary search trees and traversals ---------------------------------------------------------------------------

export interface TreeNode {
  key: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

export function bstFrom(keys: readonly number[]): { root: TreeNode | null; placements: string[] } {
  let root: TreeNode | null = null;
  const placements: string[] = [];
  for (const key of keys) {
    const fresh: TreeNode = { key, left: null, right: null };
    if (root === null) {
      root = fresh;
      placements.push(`${key} becomes the root.`);
      continue;
    }
    let at: TreeNode = root;
    const path: string[] = [];
    for (;;) {
      const goLeft = key < at.key;
      path.push(`${key} ${goLeft ? '<' : '>'} ${at.key}, go ${goLeft ? 'left' : 'right'}`);
      const next: TreeNode | null = goLeft ? at.left : at.right;
      if (next === null) {
        if (goLeft) at.left = fresh;
        else at.right = fresh;
        break;
      }
      at = next;
    }
    placements.push(`Insert ${key}: ${path.join('; ')}, and place it there.`);
  }
  return { root, placements };
}

export const preorder = (t: TreeNode | null): number[] => (t === null ? [] : [t.key, ...preorder(t.left), ...preorder(t.right)]);
export const inorder = (t: TreeNode | null): number[] => (t === null ? [] : [...inorder(t.left), t.key, ...inorder(t.right)]);
export const postorder = (t: TreeNode | null): number[] => (t === null ? [] : [...postorder(t.left), ...postorder(t.right), t.key]);
export const treeHeight = (t: TreeNode | null): number => (t === null ? -1 : 1 + Math.max(treeHeight(t.left), treeHeight(t.right)));
export const leafCount = (t: TreeNode | null): number => (t === null ? 0 : t.left === null && t.right === null ? 1 : leafCount(t.left) + leafCount(t.right));

/** Rebuilds the binary tree from its preorder and inorder lists (distinct keys). */
export function rebuild(pre: readonly number[], inord: readonly number[]): TreeNode | null {
  if (pre.length === 0) return null;
  const root = pre[0];
  const at = inord.indexOf(root);
  return { key: root, left: rebuild(pre.slice(1, 1 + at), inord.slice(0, at)), right: rebuild(pre.slice(1 + at), inord.slice(at + 1)) };
}

function rebuildSteps(pre: readonly number[], inord: readonly number[], out: string[]): void {
  if (pre.length < 2) return;
  const root = pre[0];
  const at = inord.indexOf(root);
  const left = inord.slice(0, at);
  const right = inord.slice(at + 1);
  out.push(`The first preorder key ${root} is the root of (${inord.join(', ')}). In inorder it splits the keys into left {${left.join(', ') || '—'}} and right {${right.join(', ') || '—'}}.`);
  rebuildSteps(pre.slice(1, 1 + at), left, out);
  rebuildSteps(pre.slice(1 + at), right, out);
}

interface TraversalMeta extends Record<string, unknown> {
  kind: 'traverse' | 'height' | 'leaves' | 'rebuild';
  keys: number[];
  order: number;
}

const ORDERS = ['preorder', 'inorder', 'postorder'];

const TRAVERSAL_STRATEGY = [
  'A binary search tree keeps smaller keys in the left subtree and larger keys in the right. Insert each key by walking down from the root: go left if it is smaller, right if larger, and attach it at the first empty spot.',
  'Preorder visits root, left subtree, right subtree. Inorder visits left, root, right (on a search tree this lists the keys in sorted order). Postorder visits left, right, root.',
  'Preorder and inorder together determine the tree: the first preorder key is the root, and its position in the inorder list splits the left and right subtrees.',
];

const traversal = (list: readonly number[], order: number): number[] => {
  const tree = bstFrom(list).root;
  return order === 0 ? preorder(tree) : order === 1 ? inorder(tree) : postorder(tree);
};

const binaryTrees = makeGenerator<TraversalMeta>({
  topic: TOPIC,
  id: 'binaryTrees',
  label: 'Binary Search Trees and Traversals',
  description: 'Build a binary search tree by insertion and list its preorder, inorder or postorder traversal, height or leaves; rebuild a tree from two traversals.',
  makeMeta(level, rng) {
    const draw = (count: number): number[] => shuffle(rng, range(20)).slice(0, count);
    if (level === 'easy') return { kind: 'traverse', keys: draw(randomInt(rng, 5, 6)), order: randomChoice(rng, [0, 2, 0, 2, 1]) };
    if (level === 'medium') {
      const keys = draw(randomInt(rng, 7, 8));
      const roll = rng();
      if (roll < 0.5) return { kind: 'traverse', keys, order: randomInt(rng, 0, 2) };
      return { kind: roll < 0.75 ? 'height' : 'leaves', keys, order: 0 };
    }
    return { kind: 'rebuild', keys: draw(randomInt(rng, 6, 8)), order: 0 };
  },
  build({ kind, keys, order }) {
    const strategy = TRAVERSAL_STRATEGY;
    const { root, placements } = bstFrom(keys);
    const intro = `Insert the keys ${keys.join(', ')}, in that order, into an empty binary search tree (smaller keys go left, larger keys go right).`;
    if (kind === 'traverse') {
      const answer = traversal(keys, order);
      return {
        prompt: `${intro} List the ${ORDERS[order]} traversal.`,
        answerDisplay: answer.join(', '),
        check: sequenceCheck(answer),
        strategy,
        steps: [...placements, `The ${ORDERS[order]} traversal ${['visits the root, then the left subtree, then the right subtree', 'visits the left subtree, then the root, then the right subtree', 'visits the left subtree, then the right subtree, then the root'][order]}: ${answer.join(', ')}.`],
      };
    }
    if (kind === 'height') {
      const h = treeHeight(root);
      return {
        prompt: `${intro} What is the height of the tree? (A single vertex has height 0; height is the number of edges on the longest path from the root.)`,
        answerDisplay: String(h),
        check: integerCheckAnswer(h),
        strategy,
        steps: [...placements, `The longest root-to-leaf path has ${h} edges, so the height is ${h}.`],
      };
    }
    if (kind === 'leaves') {
      const l = leafCount(root);
      return {
        prompt: `${intro} How many leaves does the tree have?`,
        answerDisplay: String(l),
        check: integerCheckAnswer(l),
        strategy,
        steps: [...placements, `A leaf is a vertex with no children. Counting them in the finished tree gives ${l}.`],
      };
    }
    const pre = preorder(root);
    const inord = inorder(root);
    const answer = postorder(root);
    const steps: string[] = [];
    rebuildSteps(pre, inord, steps);
    steps.push(`Reading the rebuilt tree left, right, root gives the postorder traversal ${answer.join(', ')}.`);
    return {
      prompt: `A binary tree with distinct keys has preorder ${pre.join(', ')} and inorder ${inord.join(', ')}. List its postorder traversal.`,
      answerDisplay: answer.join(', '),
      check: sequenceCheck(answer),
      strategy,
      steps,
    };
  },
});

// --- Expression trees: prefix, postfix and infix notation ----------------------------------------------------------------

export interface Expr {
  op?: string;
  val?: number;
  left?: Expr;
  right?: Expr;
}

const OPS = ['+', '-', '*'];
const apply = (op: string, a: number, b: number): number => (op === '+' ? a + b : op === '-' ? a - b : a * b);

export function randomExpr(rng: Rng, operators: number): Expr {
  if (operators === 0) return { val: randomInt(rng, 1, 9) };
  const leftOps = randomInt(rng, 0, operators - 1);
  return { op: randomChoice(rng, OPS), left: randomExpr(rng, leftOps), right: randomExpr(rng, operators - 1 - leftOps) };
}

export function evalExpr(e: Expr): number {
  return e.op === undefined ? (e.val as number) : apply(e.op, evalExpr(e.left as Expr), evalExpr(e.right as Expr));
}

export const prefixTokens = (e: Expr): string[] => (e.op === undefined ? [String(e.val)] : [e.op, ...prefixTokens(e.left as Expr), ...prefixTokens(e.right as Expr)]);
export const postfixTokens = (e: Expr): string[] => (e.op === undefined ? [String(e.val)] : [...postfixTokens(e.left as Expr), ...postfixTokens(e.right as Expr), e.op]);

export function infixText(e: Expr, top = true): string {
  if (e.op === undefined) return String(e.val);
  const text = `${infixText(e.left as Expr, false)} ${e.op} ${infixText(e.right as Expr, false)}`;
  return top ? text : `(${text})`;
}

/** Evaluates a prefix list right to left (op = 'prefix') or a postfix list left to right, with the stack steps. */
export function evaluateTokens(tokens: readonly string[], prefix: boolean): { value: number; steps: string[] } {
  const stack: number[] = [];
  const steps: string[] = [];
  const show = (v: number): string => (v < 0 ? `−${-v}` : String(v));
  const sequence = prefix ? [...tokens].reverse() : [...tokens];
  for (const token of sequence) {
    if (!OPS.includes(token)) {
      stack.push(Number(token));
      steps.push(`Read ${token}: push it. Stack: ${stack.map(show).join(', ')}.`);
      continue;
    }
    const first = stack.pop() as number;
    const second = stack.pop() as number;
    const [a, b] = prefix ? [first, second] : [second, first];
    const result = apply(token, a, b);
    stack.push(result);
    steps.push(`Read ${token}: pop ${show(first)} and ${show(second)}, compute ${show(a)} ${token} ${show(b)} = ${show(result)}. Stack: ${stack.map(show).join(', ')}.`);
  }
  return { value: stack[0], steps };
}

const normalizeExpression = (text: string): string => text.replace(/[\s,]+/g, '').replace(/[×·x]/gi, '*').replace(/[−–]/g, '-');

interface ExprMeta extends Record<string, unknown> {
  kind: 'prefix' | 'postfix' | 'toPostfix' | 'toPrefix';
  seed: number;
  operators: number;
}

const EXPR_STRATEGY = [
  'An expression can be drawn as a tree: leaves are numbers and each internal vertex is an operator applied to its two subtrees. Walking the tree in preorder gives prefix notation, inorder (with parentheses) gives infix, and postorder gives postfix.',
  'To evaluate prefix, scan right to left: push numbers, and at an operator pop two values (the first popped is the left operand) and push the result. To evaluate postfix, scan left to right the same way, but the first value popped is the right operand.',
  'Neither prefix nor postfix needs parentheses. Write * for multiplication.',
];

function exprFor(seed: number, operators: number): Expr {
  let e: Expr;
  let state = seed >>> 0;
  const rng: Rng = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let tries = 0; tries < 200; tries++) {
    e = randomExpr(rng, operators);
    const v = evalExpr(e);
    if (Math.abs(v) <= 300 && prefixTokens(e).filter((t) => t === '*').length <= 2) return e;
  }
  return { op: '+', left: { val: 1 }, right: { val: 2 } };
}

function subexpressionSteps(e: Expr, notation: 'prefix' | 'postfix', out: string[]): string {
  if (e.op === undefined) return String(e.val);
  const l = subexpressionSteps(e.left as Expr, notation, out);
  const r = subexpressionSteps(e.right as Expr, notation, out);
  const text = notation === 'postfix' ? `${l} ${r} ${e.op}` : `${e.op} ${l} ${r}`;
  out.push(`${infixText(e, false)} becomes ${text}.`);
  return text;
}

const expressionNotation = makeGenerator<ExprMeta>({
  topic: TOPIC,
  id: 'expressionNotation',
  label: 'Prefix, Postfix and Infix Notation',
  description: 'Evaluate prefix and postfix expressions, and convert a fully parenthesized infix expression to postfix or prefix.',
  makeMeta(level, rng) {
    const seed = randomInt(rng, 1, 2 ** 30);
    if (level === 'easy') return { kind: rng() < 0.5 ? 'prefix' : 'postfix', seed, operators: randomInt(rng, 2, 3) };
    if (level === 'medium') return { kind: rng() < 0.5 ? 'prefix' : 'postfix', seed, operators: randomInt(rng, 4, 5) };
    return { kind: rng() < 0.5 ? 'toPostfix' : 'toPrefix', seed, operators: randomInt(rng, 3, 4) };
  },
  build({ kind, seed, operators }) {
    const strategy = EXPR_STRATEGY;
    const e = exprFor(seed, operators);
    if (kind === 'prefix' || kind === 'postfix') {
      const tokens = kind === 'prefix' ? prefixTokens(e) : postfixTokens(e);
      const { value, steps } = evaluateTokens(tokens, kind === 'prefix');
      return {
        prompt: `Evaluate the ${kind} expression: ${tokens.join(' ')}`,
        answerDisplay: String(value),
        check: integerCheckAnswer(value),
        strategy,
        steps: [kind === 'prefix' ? 'Scan from right to left.' : 'Scan from left to right.', ...steps, `The value is ${value}.`],
      };
    }
    const notation = kind === 'toPostfix' ? 'postfix' : 'prefix';
    const tokens = notation === 'postfix' ? postfixTokens(e) : prefixTokens(e);
    const steps: string[] = [];
    subexpressionSteps(e, notation, steps);
    const expected = tokens.join('');
    return {
      prompt: `Write ${infixText(e)} in ${notation} notation. (Use * for multiplication; spaces are optional.)`,
      answerDisplay: tokens.join(' '),
      check: (input) => typeof input === 'string' && normalizeExpression(input) === expected,
      strategy,
      steps: [`Convert the innermost subexpressions first, ${notation === 'postfix' ? 'putting the operator after its two operands' : 'putting the operator before its two operands'}:`, ...steps, `The result is ${tokens.join(' ')}.`],
    };
  },
});

// --- Spanning trees ---------------------------------------------------------------------------------------------------------

/** How many spanning trees a graph has, found by testing every choice of n − 1 edges. */
export function spanningTreeCount(n: number, edges: readonly Edge[]): number {
  const need = n - 1;
  let count = 0;
  const chosen: Edge[] = [];
  const search = (start: number): void => {
    if (chosen.length === need) {
      if (components(n, chosen).length === 1) count++;
      return;
    }
    for (let i = start; i < edges.length; i++) {
      if (edges.length - i < need - chosen.length) break;
      chosen.push(edges[i]);
      search(i + 1);
      chosen.pop();
    }
  };
  search(0);
  return count;
}

const binomial = (n: number, k: number): number => {
  let result = 1;
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i;
  return Math.round(result);
};

function connectedGraph(rng: Rng, n: number, m: number): Edge[] {
  for (let tries = 0; tries < 500; tries++) {
    const edges = randomEdges(rng, n, m);
    if (components(n, edges).length === 1) return edges;
  }
  return [...randomTree(rng, n)];
}

interface SpanMeta extends Record<string, unknown> {
  kind: 'remove' | 'complete' | 'bipartite' | 'cycle' | 'count';
  n: number;
  m: number;
  edges: Edge[];
}

const SPAN_STRATEGY = [
  'A spanning tree of a connected graph is a subgraph that contains every vertex and is a tree. It always has n − 1 edges, so you must delete e − (n − 1) edges, chosen so the graph stays connected.',
  "Counting spanning trees: Cayley's formula gives n^(n−2) for K_n; the cycle C_n has n (delete any one edge); K_{m,n} has m^(n−1)·n^(m−1).",
  'For a small graph, count the ways to choose n − 1 of the e edges, and keep only the choices that connect all the vertices.',
];

const spanningTrees = makeGenerator<SpanMeta>({
  topic: TOPIC,
  id: 'spanningTrees',
  label: 'Spanning Trees',
  description: 'Count the edges removed to make a spanning tree, and count the spanning trees of complete graphs, cycles, complete bipartite graphs and small graphs.',
  makeMeta(level, rng) {
    const none = { n: 0, m: 0, edges: [] as Edge[] };
    if (level === 'easy') {
      const n = randomInt(rng, 5, 7);
      return { ...none, kind: 'remove', n, edges: connectedGraph(rng, n, randomInt(rng, n + 1, n + 4)) };
    }
    if (level === 'medium') {
      const roll = rng();
      if (roll < 0.4) return { ...none, kind: 'complete', n: randomInt(rng, 4, 8) };
      if (roll < 0.7) return { ...none, kind: 'cycle', n: randomInt(rng, 4, 12) };
      return { ...none, kind: 'bipartite', n: randomInt(rng, 2, 5), m: randomInt(rng, 2, 5) };
    }
    const n = randomInt(rng, 4, 6);
    const e = n === 4 ? randomInt(rng, 4, 5) : randomInt(rng, n, n + 2);
    return { ...none, kind: 'count', n, edges: connectedGraph(rng, n, e) };
  },
  build({ kind, n, m, edges }) {
    const strategy = SPAN_STRATEGY;
    switch (kind) {
      case 'remove': {
        const list = asEdges(edges);
        const answer = list.length - (n - 1);
        return {
          prompt: `A connected graph has vertices ${range(n).join(', ')} and edges ${edgeList(list)}. How many edges must be removed to leave a spanning tree?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`A spanning tree on ${n} vertices has ${n - 1} edges.`, `The graph has ${list.length}, so remove ${list.length} − ${n - 1} = ${answer}.`],
        };
      }
      case 'complete': {
        const answer = n ** (n - 2);
        return {
          prompt: `How many spanning trees does the complete graph K${n} have?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`By Cayley's formula, K_n has n^(n−2) spanning trees.`, `${n}^${n - 2} = ${answer}.`],
        };
      }
      case 'cycle':
        return {
          prompt: `How many spanning trees does the cycle C${n} have?`,
          answerDisplay: String(n),
          check: integerCheckAnswer(n),
          strategy,
          steps: [`A spanning tree of C${n} has ${n - 1} of its ${n} edges, so exactly one edge is deleted.`, `Deleting any one edge leaves a path, so there are ${n} spanning trees.`],
        };
      case 'bipartite': {
        const answer = m ** (n - 1) * n ** (m - 1);
        return {
          prompt: `How many spanning trees does the complete bipartite graph K${n},${m} have?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`K_{a,b} has a^(b−1)·b^(a−1) spanning trees. With a = ${n} and b = ${m}:`, `${n}^${m - 1} · ${m}^${n - 1} = ${n ** (m - 1)} · ${m ** (n - 1)} = ${answer}.`],
        };
      }
      default: {
        const list = asEdges(edges);
        const total = binomial(list.length, n - 1);
        const answer = spanningTreeCount(n, list);
        return {
          prompt: `A connected graph has vertices ${range(n).join(', ')} and edges ${edgeList(list)}. How many different spanning trees does it have?`,
          answerDisplay: String(answer),
          check: integerCheckAnswer(answer),
          strategy,
          steps: [`A spanning tree uses ${n - 1} of the ${list.length} edges, so there are C(${list.length}, ${n - 1}) = ${total} choices to test.`, `A choice is a spanning tree exactly when it connects all ${n} vertices (with ${n - 1} edges that also means no cycle). The choices that fail (they contain a cycle and leave a vertex cut off) number ${total - answer}.`, `So the graph has ${total} − ${total - answer} = ${answer} spanning trees.`],
        };
      }
    }
  },
});

// --- Minimum spanning trees -----------------------------------------------------------------------------------------------------

export interface Weighted {
  a: number;
  b: number;
  w: number;
}

/** Kruskal's algorithm; with `maximize` it builds a maximum spanning tree instead. */
export function kruskal(n: number, edges: readonly Weighted[], maximize = false): { total: number; chosen: Weighted[]; steps: string[] } {
  const parent = range(n + 1).map((_, i) => i);
  const find = (v: number): number => (parent[v] === v ? v : (parent[v] = find(parent[v])));
  const sorted = edges.map((e, i) => ({ e, i })).sort((p, q) => (maximize ? q.e.w - p.e.w : p.e.w - q.e.w) || p.i - q.i).map((x) => x.e);
  const chosen: Weighted[] = [];
  const steps: string[] = [`Sort the edges by weight${maximize ? ' (largest first)' : ''}: ${sorted.map((e) => `${e.a}–${e.b} (${e.w})`).join(', ')}.`];
  let total = 0;
  for (const e of sorted) {
    if (chosen.length === n - 1) break;
    const ra = find(e.a);
    const rb = find(e.b);
    if (ra === rb) {
      steps.push(`${e.a}–${e.b} (${e.w}): ${e.a} and ${e.b} are already connected, so it would form a cycle. Skip.`);
    } else {
      parent[ra] = rb;
      chosen.push(e);
      total += e.w;
      steps.push(`${e.a}–${e.b} (${e.w}): joins two separate pieces. Take it. Total so far ${total}.`);
    }
  }
  return { total, chosen, steps };
}

interface MstMeta extends Record<string, unknown> {
  n: number;
  edges: [number, number, number][];
  maximize: boolean;
}

const MST_STRATEGY = [
  "A minimum spanning tree is a spanning tree of least total weight. Kruskal's algorithm: sort the edges by weight, then take each edge in order unless it would close a cycle, stopping when you have n − 1 edges.",
  "Prim's algorithm reaches the same total: start at a vertex and repeatedly add the cheapest edge leaving the tree so far. For a maximum spanning tree, run the same procedure preferring heavy edges.",
];

const minimumSpanningTree = makeGenerator<MstMeta>({
  topic: TOPIC,
  id: 'minimumSpanningTree',
  label: 'Minimum Spanning Trees (Kruskal and Prim)',
  description: "Find the total weight of a minimum (or maximum) spanning tree of a weighted graph using Kruskal's algorithm.",
  makeMeta(level, rng) {
    const n = level === 'easy' ? randomInt(rng, 4, 5) : level === 'medium' ? 6 : 7;
    const m = level === 'easy' ? randomInt(rng, n + 1, n + 2) : level === 'medium' ? randomInt(rng, 9, 11) : randomInt(rng, 11, 13);
    const edges = connectedGraph(rng, n, m).map(([a, b]): [number, number, number] => [a, b, randomInt(rng, 1, 12)]);
    return { n, edges, maximize: level === 'hard' && rng() < 0.5 };
  },
  build({ n, edges, maximize }) {
    const weighted = edges.map(([a, b, w]) => ({ a, b, w }));
    const result = kruskal(n, weighted, maximize);
    const list = weighted.map((e) => `${e.a}–${e.b} (${e.w})`).join(', ');
    const kind = maximize ? 'maximum' : 'minimum';
    return {
      prompt: `A connected weighted graph has vertices ${range(n).join(', ')} and edges ${list}, where the number in parentheses is the weight. What is the total weight of a ${kind} spanning tree?`,
      answerDisplay: String(result.total),
      check: integerCheckAnswer(result.total),
      strategy: MST_STRATEGY,
      steps: [...result.steps, `The ${n - 1} chosen edges weigh ${result.chosen.map((e) => e.w).join(' + ')} = ${result.total}.`],
    };
  },
});

// --- Huffman codes --------------------------------------------------------------------------------------------------------------------

/** Huffman's algorithm: the total bits to encode a message with the given symbol counts. */
export function huffman(weights: readonly number[], labels: readonly string[]): { cost: number; steps: string[] } {
  let pool = weights.map((w, i) => ({ w, name: labels[i] }));
  const steps: string[] = [];
  let cost = 0;
  while (pool.length > 1) {
    pool.sort((p, q) => p.w - q.w);
    const [x, y, ...rest] = pool;
    const merged = { w: x.w + y.w, name: `${x.name}${y.name}` };
    cost += merged.w;
    steps.push(`Merge the two smallest, ${x.name} (${x.w}) and ${y.name} (${y.w}), into ${merged.name} (${merged.w}).`);
    pool = [...rest, merged];
  }
  return { cost, steps };
}

export function isPrefixCode(words: readonly string[]): boolean {
  for (let i = 0; i < words.length; i++) for (let j = 0; j < words.length; j++) if (i !== j && words[j].startsWith(words[i])) return false;
  return true;
}

/** Codewords from a Huffman-style tree built on the weights (used to produce valid prefix codes). */
function codewords(weights: readonly number[]): string[] {
  let pool = weights.map((w, i) => ({ w, words: [i] }));
  const code = weights.map(() => '');
  while (pool.length > 1) {
    pool.sort((p, q) => p.w - q.w);
    const [x, y, ...rest] = pool;
    for (const i of x.words) code[i] = `0${code[i]}`;
    for (const i of y.words) code[i] = `1${code[i]}`;
    pool = [...rest, { w: x.w + y.w, words: [...x.words, ...y.words] }];
  }
  return code;
}

interface HuffmanMeta extends Record<string, unknown> {
  kind: 'bits' | 'saved' | 'prefix';
  weights: number[];
  words: string[];
}

const HUFFMAN_STRATEGY = [
  "A prefix code gives every symbol a bit string, with no codeword the start of another, so a message decodes without separators. Huffman's algorithm builds an optimal one: repeatedly merge the two least frequent items into one whose frequency is their sum.",
  'Each merge adds one bit to every symbol beneath it, so the total number of bits for the whole message equals the sum of all the merged frequencies. A fixed-length code for k symbols uses ⌈log₂ k⌉ bits per symbol.',
];

const huffmanCodes = makeGenerator<HuffmanMeta>({
  topic: TOPIC,
  id: 'huffman',
  label: 'Prefix Codes and Huffman Coding',
  description: "Run Huffman's algorithm to find the length of an optimal encoding, compare with a fixed-length code, and test whether a set of codewords is a prefix code.",
  makeMeta(level, rng) {
    const count = level === 'easy' ? randomInt(rng, 4, 5) : level === 'medium' ? randomInt(rng, 5, 6) : randomInt(rng, 6, 7);
    const weights = Array.from({ length: count }, () => randomInt(rng, 1, level === 'easy' ? 12 : 25));
    if (level === 'easy') return { kind: 'bits', weights, words: [] };
    if (level === 'hard' || rng() < 0.4) return { kind: level === 'hard' ? 'saved' : 'bits', weights, words: [] };
    let words = codewords(weights);
    if (rng() < 0.5) {
      const i = randomInt(rng, 0, count - 1);
      const donor = words[(i + 1 + randomInt(rng, 0, count - 2)) % count];
      const len = randomInt(rng, 1, Math.max(1, donor.length - 1));
      words = words.map((w, k) => (k === i ? donor.slice(0, len) : w));
    }
    return { kind: 'prefix', weights, words: shuffle(rng, words) };
  },
  build({ kind, weights, words }) {
    const strategy = HUFFMAN_STRATEGY;
    const labels = weights.map((_, i) => String.fromCharCode(65 + i));
    const table = weights.map((w, i) => `${labels[i]}: ${w}`).join(', ');
    if (kind === 'prefix') {
      const answer = isPrefixCode(words);
      const clash = (() => {
        for (const a of words) for (const b of words) if (a !== b && b.startsWith(a)) return [a, b];
        return null;
      })();
      return {
        prompt: `Is the set of codewords {${words.join(', ')}} a prefix code? (Yes or No)`,
        answerDisplay: yesNo(answer),
        check: booleanCheckAnswer(answer),
        strategy,
        steps: clash === null ? ['No codeword is the beginning of another codeword, so it is a prefix code.'] : [`${clash[0]} is the beginning of ${clash[1]}, so a message could be decoded two ways.`, 'So it is not a prefix code.'],
      };
    }
    const { cost, steps } = huffman(weights, labels);
    const total = weights.reduce((s, w) => s + w, 0);
    if (kind === 'bits') {
      return {
        prompt: `A message uses these symbols with these frequencies: ${table}. Using an optimal prefix code from Huffman's algorithm, how many bits does the whole message take?`,
        answerDisplay: String(cost),
        check: integerCheckAnswer(cost),
        strategy,
        steps: [...steps, `The merged frequencies add up to the total bit count: ${cost}.`],
      };
    }
    const bits = Math.ceil(Math.log2(weights.length));
    const fixed = bits * total;
    return {
      prompt: `A message uses these symbols with these frequencies: ${table}. How many fewer bits does a Huffman code use for the whole message than a fixed-length code?`,
      answerDisplay: String(fixed - cost),
      check: integerCheckAnswer(fixed - cost),
      strategy,
      steps: [`A fixed-length code for ${weights.length} symbols needs ${bits} bits each; the message has ${total} symbols, so ${bits}·${total} = ${fixed} bits.`, ...steps, `Huffman uses ${cost} bits, saving ${fixed} − ${cost} = ${fixed - cost}.`],
    };
  },
});

export const generators: ProblemGeneratorModule[] = [treeFacts, binaryTrees, expressionNotation, spanningTrees, minimumSpanningTree, huffmanCodes];

export const _internal = { sequenceCheck, exprFor, ORDERS, codewords, binomial, connectedGraph, randomTree };
