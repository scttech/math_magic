import { createRng } from '../../js/core/rng.ts';
import { formatLabeledPoints } from '../../js/core/problemGenerator.ts';
import { generators } from '../../js/generators/grade6/coordinatePlane.ts';

const byId = Object.fromEntries(generators.map((g) => [g.id, g]));

// Hard difficulty can use a decimal grid scale (0.1, 0.25, 0.5, 2, 5), so a
// few assertions below compare a value derived by live arithmetic on already
// -rounded vertex coordinates against the generator's own answer; those use
// a small tolerance to absorb ordinary binary-float noise (e.g. 0.8 - 0.3).

/** The shoelace formula — a geometric cross-check independent of any generator's own area bookkeeping. */
function polygonArea(vertices) {
  let sum = 0;
  for (let i = 0; i < vertices.length; i++) {
    const p1 = vertices[i];
    const p2 = vertices[(i + 1) % vertices.length];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(sum) / 2;
}

QUnit.module('generators/grade6/coordinatePlane', () => {
  QUnit.test('every generator declares grade 6 and the coordinatePlane topic, and carries a visual field', (assert) => {
    for (const gen of generators) {
      assert.equal(gen.grade, '6', `${gen.id} grade`);
      assert.equal(gen.topic, 'coordinatePlane', `${gen.id} topic`);
      assert.ok(gen.id.startsWith('grade6.coordinatePlane.'), `${gen.id} id prefix`);
      const rng = createRng(1);
      const problem = gen.generate({ difficulty: 'medium', rng });
      assert.ok(problem.visual && typeof problem.visual.range === 'number' && problem.visual.range > 0, `${gen.id}: visual.range is a positive number`);
    }
  });

  const SCALED_GENERATOR_IDS = [
    'grade6.coordinatePlane.identifyCoordinates',
    'grade6.coordinatePlane.reflectPoint',
    'grade6.coordinatePlane.distanceBetweenPoints',
    'grade6.coordinatePlane.polygonSideLength',
    'grade6.coordinatePlane.rectangleArea',
    'grade6.coordinatePlane.rightTriangleArea',
    'grade6.coordinatePlane.compositeArea',
  ];
  const SCALES = [0.1, 0.25, 0.5, 1, 2, 5];

  QUnit.test('hard difficulty draws from the full scale set on every scale-aware generator; easy/medium always stay at scale 1', (assert) => {
    for (const id of SCALED_GENERATOR_IDS) {
      const gen = byId[id];
      const seenHardScales = new Set();
      for (let seed = 0; seed < 150; seed++) {
        const easyProblem = gen.generate({ difficulty: 'easy', rng: createRng(seed) });
        const mediumProblem = gen.generate({ difficulty: 'medium', rng: createRng(seed) });
        const hardProblem = gen.generate({ difficulty: 'hard', rng: createRng(seed) });
        assert.equal(easyProblem.visual.scale, 1, `${id} seed ${seed}: easy stays at scale 1`);
        assert.equal(mediumProblem.visual.scale, 1, `${id} seed ${seed}: medium stays at scale 1`);
        assert.ok(SCALES.includes(hardProblem.visual.scale), `${id} seed ${seed}: hard's scale is one of the allowed set`);
        seenHardScales.add(hardProblem.visual.scale);
      }
      assert.equal(seenHardScales.size, SCALES.length, `${id}: all ${SCALES.length} scales appear across 150 hard seeds`);
    }
  });

  QUnit.test('identifyCoordinates and reflectPoint: checkAnswer accepts a decimal-coordinate answer at hard difficulty', (assert) => {
    for (const id of ['grade6.coordinatePlane.identifyCoordinates', 'grade6.coordinatePlane.reflectPoint']) {
      const gen = byId[id];
      for (let seed = 0; seed < 150; seed++) {
        const rng = createRng(seed);
        const problem = gen.generate({ difficulty: 'hard', rng });
        assert.ok(problem.checkAnswer(problem.answerDisplay), `${id} seed ${seed}: checkAnswer accepts its own (possibly decimal) answerDisplay`);
        const [x, y] = problem.answer;
        assert.ok(problem.checkAnswer(`${x},${y}`), `${id} seed ${seed}: checkAnswer accepts the compact "x,y" form too`);
      }
    }
  });

  QUnit.test('identifyCoordinates: checkAnswer accepts several equivalent formats', (assert) => {
    const gen = byId['grade6.coordinatePlane.identifyCoordinates'];
    for (let seed = 0; seed < 60; seed++) {
      const rng = createRng(seed);
      const problem = gen.generate({ difficulty: 'medium', rng });
      const { x, y } = problem.meta;
      assert.ok(problem.checkAnswer(`(${x}, ${y})`), `seed ${seed}: accepts "(x, y)"`);
      assert.ok(problem.checkAnswer(`${x},${y}`), `seed ${seed}: accepts "x,y"`);
      assert.ok(problem.checkAnswer(`  ${x} , ${y}  `), `seed ${seed}: tolerates extra whitespace`);
      if (x !== y) {
        assert.notOk(problem.checkAnswer(`(${y}, ${x})`), `seed ${seed}: rejects swapped coordinates`);
      }
    }
  });

  QUnit.test('reflectPoint: reflecting across the x-axis flips y only; across the y-axis flips x only', (assert) => {
    const gen = byId['grade6.coordinatePlane.reflectPoint'];
    for (let seed = 0; seed < 100; seed++) {
      const rng = createRng(seed);
      const problem = gen.generate({ difficulty: 'medium', rng });
      const { x, y, axis } = problem.meta;
      const [rx, ry] = problem.answer;
      if (axis === 'x-axis') {
        assert.equal(rx, x, `seed ${seed}: x unchanged`);
        assert.equal(ry, -y, `seed ${seed}: y flipped`);
      } else {
        assert.equal(rx, -x, `seed ${seed}: x flipped`);
        assert.equal(ry, y, `seed ${seed}: y unchanged`);
      }
      assert.ok(problem.checkAnswer(problem.answerDisplay), `seed ${seed}: checkAnswer accepts its own answer`);
    }
  });

  QUnit.test('distanceBetweenPoints: the two points always share exactly one coordinate, are distinct, and the distance is correct', (assert) => {
    const gen = byId['grade6.coordinatePlane.distanceBetweenPoints'];
    for (const difficulty of gen.difficulties) {
      for (let seed = 0; seed < 80; seed++) {
        const rng = createRng(seed);
        const problem = gen.generate({ difficulty, rng });
        const { ax, ay, bx, by, sameAxis } = problem.meta;
        assert.notOk(ax === bx && ay === by, `[${difficulty}] seed ${seed}: points are distinct`);
        if (sameAxis === 'x') {
          assert.equal(ax, bx, `[${difficulty}] seed ${seed}: x-coordinates match`);
          assert.ok(Math.abs(problem.answer - Math.abs(by - ay)) < 1e-6, `[${difficulty}] seed ${seed}: distance is |Δy|`);
        } else {
          assert.equal(ay, by, `[${difficulty}] seed ${seed}: y-coordinates match`);
          assert.ok(Math.abs(problem.answer - Math.abs(bx - ax)) < 1e-6, `[${difficulty}] seed ${seed}: distance is |Δx|`);
        }
        assert.ok(problem.answer > 0, `[${difficulty}] seed ${seed}: distance is positive`);
      }
    }
  });

  QUnit.test('identifyQuadrant: the quadrant always matches the sign of x and y, and checkAnswer accepts roman numeral, digit, and "Quadrant X" forms', (assert) => {
    const gen = byId['grade6.coordinatePlane.identifyQuadrant'];
    const expectedByQuadrant = { I: [1, 1], II: [-1, 1], III: [-1, -1], IV: [1, -1] };
    for (let seed = 0; seed < 100; seed++) {
      const rng = createRng(seed);
      const problem = gen.generate({ difficulty: 'medium', rng });
      const { x, y, quadrant } = problem.meta;
      const [signX, signY] = expectedByQuadrant[quadrant];
      assert.equal(Math.sign(x), signX, `seed ${seed}: x sign matches quadrant ${quadrant}`);
      assert.equal(Math.sign(y), signY, `seed ${seed}: y sign matches quadrant ${quadrant}`);
      assert.ok(problem.checkAnswer(quadrant), `seed ${seed}: accepts roman numeral`);
      assert.ok(problem.checkAnswer(`Quadrant ${quadrant}`), `seed ${seed}: accepts "Quadrant X"`);
      assert.ok(problem.checkAnswer({ I: '1', II: '2', III: '3', IV: '4' }[quadrant]), `seed ${seed}: accepts the digit form`);
    }
  });

  QUnit.test('polygonSideLength: ABCD is a true axis-aligned rectangle, and the asked side length is exact', (assert) => {
    const gen = byId['grade6.coordinatePlane.polygonSideLength'];
    for (const difficulty of gen.difficulties) {
      for (let seed = 0; seed < 80; seed++) {
        const rng = createRng(seed);
        const problem = gen.generate({ difficulty, rng });
        const [a, b, c, d] = problem.meta.vertices;
        assert.equal(a.y, b.y, `[${difficulty}] seed ${seed}: AB is horizontal`);
        assert.equal(b.x, c.x, `[${difficulty}] seed ${seed}: BC is vertical`);
        assert.equal(c.y, d.y, `[${difficulty}] seed ${seed}: CD is horizontal`);
        assert.equal(d.x, a.x, `[${difficulty}] seed ${seed}: DA is vertical`);
        const width = Math.abs(b.x - a.x);
        const height = Math.abs(c.y - b.y);
        const expected = problem.meta.sideChoice === 'AB' ? width : height;
        assert.ok(Math.abs(problem.answer - expected) < 1e-6, `[${difficulty}] seed ${seed}: ${problem.meta.sideChoice} length is correct`);
        assert.ok(problem.answer > 0, `[${difficulty}] seed ${seed}: side length is positive`);
      }
    }
  });

  QUnit.test('rectangleArea: ABCD is a true axis-aligned rectangle, and the area is width times height', (assert) => {
    const gen = byId['grade6.coordinatePlane.rectangleArea'];
    for (const difficulty of gen.difficulties) {
      for (let seed = 0; seed < 80; seed++) {
        const rng = createRng(seed);
        const problem = gen.generate({ difficulty, rng });
        const [a, b, c, d] = problem.meta.vertices;
        assert.equal(a.y, b.y, `[${difficulty}] seed ${seed}: AB is horizontal`);
        assert.equal(b.x, c.x, `[${difficulty}] seed ${seed}: BC is vertical`);
        assert.equal(c.y, d.y, `[${difficulty}] seed ${seed}: CD is horizontal`);
        assert.equal(d.x, a.x, `[${difficulty}] seed ${seed}: DA is vertical`);
        const width = Math.abs(b.x - a.x);
        const height = Math.abs(d.y - a.y);
        assert.ok(Math.abs(problem.answer - width * height) < 1e-6, `[${difficulty}] seed ${seed}: area is width × height`);
        assert.ok(problem.checkAnswer(String(problem.answer)), `[${difficulty}] seed ${seed}: checkAnswer accepts its own answer`);
      }
    }
  });

  QUnit.test('rightTriangleArea: ABC has a right angle at B with legs parallel to the axes, and the area is half the legs\' product', (assert) => {
    const gen = byId['grade6.coordinatePlane.rightTriangleArea'];
    for (const difficulty of gen.difficulties) {
      for (let seed = 0; seed < 80; seed++) {
        const rng = createRng(seed);
        const problem = gen.generate({ difficulty, rng });
        const [a, b, c] = problem.meta.vertices;
        assert.equal(a.y, b.y, `[${difficulty}] seed ${seed}: AB is horizontal`);
        assert.equal(b.x, c.x, `[${difficulty}] seed ${seed}: BC is vertical`);
        const base = Math.abs(b.x - a.x);
        const height = Math.abs(c.y - b.y);
        // Rounded to the hundredth by design (see the generator) — a half
        // cell product at a scale like 0.25 needs a 5th decimal place, more
        // precision than this generator's area answer intentionally keeps.
        assert.ok(Math.abs(problem.answer - (base * height) / 2) < 0.01, `[${difficulty}] seed ${seed}: area is ½ × base × height`);
        if (difficulty !== 'hard') assert.equal(problem.answer, Math.round(problem.answer), `[${difficulty}] seed ${seed}: area is a whole number below hard difficulty`);
        assert.ok(problem.checkAnswer(String(problem.answer)), `[${difficulty}] seed ${seed}: checkAnswer accepts its own answer`);
      }
    }
  });

  QUnit.test('compositeArea: the polygon is a valid axis-aligned L-shape whose true geometric area matches the claimed answer', (assert) => {
    const gen = byId['grade6.coordinatePlane.compositeArea'];
    for (const difficulty of gen.difficulties) {
      for (let seed = 0; seed < 80; seed++) {
        const rng = createRng(seed);
        const problem = gen.generate({ difficulty, rng });
        const vertices = problem.meta.vertices;
        assert.equal(vertices.length, 6, `[${difficulty}] seed ${seed}: has 6 vertices`);
        for (let i = 0; i < vertices.length; i++) {
          const p1 = vertices[i];
          const p2 = vertices[(i + 1) % vertices.length];
          assert.ok(p1.x === p2.x || p1.y === p2.y, `[${difficulty}] seed ${seed}: edge ${p1.label}${p2.label} is axis-aligned`);
        }
        assert.ok(Math.abs(polygonArea(vertices) - problem.answer) < 1e-6, `[${difficulty}] seed ${seed}: shoelace area matches the claimed answer`);
        assert.ok(problem.checkAnswer(String(problem.answer)), `[${difficulty}] seed ${seed}: checkAnswer accepts its own answer`);
        assert.ok(problem.meta.cutWidth < problem.meta.bigWidth, `[${difficulty}] seed ${seed}: the cut piece is narrower than the big rectangle`);
        assert.ok(problem.meta.cutHeight < problem.meta.bigHeight, `[${difficulty}] seed ${seed}: the cut piece is shorter than the big rectangle`);
      }
    }
  });

  QUnit.test('plotMultiplePoints: scales point count with difficulty, points are distinct, and checkAnswer only accepts the exact labeled set in order', (assert) => {
    const gen = byId['grade6.coordinatePlane.plotMultiplePoints'];
    const expectedCount = { easy: 2, medium: 3, hard: 4 };
    for (const difficulty of gen.difficulties) {
      for (let seed = 0; seed < 60; seed++) {
        const rng = createRng(seed);
        const problem = gen.generate({ difficulty, rng });
        const { points } = problem.meta;
        assert.equal(points.length, expectedCount[difficulty], `[${difficulty}] seed ${seed}: point count`);
        const keys = new Set(points.map((p) => `${p.x},${p.y}`));
        assert.equal(keys.size, points.length, `[${difficulty}] seed ${seed}: points are at distinct locations`);
        assert.deepEqual(
          problem.visual.pointLabels,
          points.map((p) => p.label),
          `[${difficulty}] seed ${seed}: pointLabels matches point order`
        );
        assert.deepEqual(problem.visual.answerVisual.points, points, `[${difficulty}] seed ${seed}: answerVisual carries every labeled point`);

        assert.ok(problem.checkAnswer(formatLabeledPoints(points)), `[${difficulty}] seed ${seed}: checkAnswer accepts the correctly-formatted answer`);
        assert.notOk(problem.checkAnswer(''), `[${difficulty}] seed ${seed}: checkAnswer rejects an empty answer`);
        if (points.length > 1) {
          const swapped = formatLabeledPoints([points[1], points[0], ...points.slice(2)]);
          assert.notOk(problem.checkAnswer(swapped), `[${difficulty}] seed ${seed}: checkAnswer rejects points in the wrong order`);
        }
      }
    }
  });

  QUnit.test('plotPoint: is interactive, carries an answerVisual with the correct point, and checkAnswer accepts the formatted click', (assert) => {
    const gen = byId['grade6.coordinatePlane.plotPoint'];
    for (let seed = 0; seed < 60; seed++) {
      const rng = createRng(seed);
      const problem = gen.generate({ difficulty: 'medium', rng });
      const { x, y } = problem.meta;
      assert.ok(problem.visual.interactive, `seed ${seed}: visual.interactive is true`);
      assert.deepEqual(problem.visual.answerVisual.points, [{ x, y, label: 'Answer' }], `seed ${seed}: answerVisual marks the correct point`);
      assert.ok(problem.checkAnswer(`(${x}, ${y})`), `seed ${seed}: checkAnswer accepts a formatted click`);
      assert.notOk(problem.checkAnswer(`(${x + 1}, ${y})`), `seed ${seed}: checkAnswer rejects an off-by-one click`);
    }
  });
});
