// The Coordinate Plane: identifying/plotting points, reflections, distance
// between points sharing a coordinate, quadrants, and polygon side
// lengths/areas (6.NS.C.6, 6.NS.C.8, 6.G.A.3). 6.G.A.3 is explicit that
// coordinate-plane distance is only found between points sharing an x- or
// y-coordinate (a horizontal or vertical segment) — finding a diagonal
// distance needs the Pythagorean theorem, which isn't introduced until
// grade 8, so rectangleArea/rightTriangleArea below only ever use shapes
// with sides parallel to the axes, same as polygonSideLength already does.
// Unlike every other grade-6 topic, these
// problems carry a `visual` field describing a coordinate grid to render
// (see js/charts/coordinatePlane.js) — quizView.js and worksheetView.js both
// know how to mount one. `compositeArea` graphs an L-shaped region built
// from two differently-sized rectangles (one big, one cut from a corner),
// the harder decompose-and-subtract step up from rectangleArea, drawn as one
// 6-vertex `polygon` — no renderer changes needed. `plotPoint` and
// `plotMultiplePoints` are the interactive problem types: the student clicks
// the grid instead of typing. `plotPoint`'s single click is formatted the
// same way as a typed answer so checkAnswer stays a plain string-in,
// boolean-out function like every other generator's; `plotMultiplePoints`
// asks for several labeled points in sequence, so its checkAnswer instead
// compares `formatLabeledPoints()`'s canonical serialization (never
// freely-typed text, so there's nothing to parse loosely).
import { randomInt, randomChoice } from '../../core/rng.js';
import { numericCheckAnswer, roundTo, formatLabeledPoints, labeledPointsCheckAnswer } from '../../core/problemGenerator.js';

const GRADE = '6';
const TOPIC = 'coordinatePlane';

function randomNonZeroInt(rng, min, max) {
  let value = 0;
  while (value === 0) value = randomInt(rng, min, max);
  return value;
}

/** Accepts "(3, -2)", "3,-2", "3, -2", etc. */
function coordinateCheckAnswer(x, y) {
  return (userInput) => {
    if (typeof userInput !== 'string') return false;
    const match = /^\(?\s*(-?\d+)\s*,\s*(-?\d+)\s*\)?$/.exec(userInput.trim());
    if (!match) return false;
    return Number(match[1]) === x && Number(match[2]) === y;
  };
}

const ROMAN_TO_NUMBER = { I: '1', II: '2', III: '3', IV: '4' };

function quadrantCheckAnswer(quadrant) {
  const number = ROMAN_TO_NUMBER[quadrant];
  return (userInput) => {
    if (typeof userInput !== 'string') return false;
    const cleaned = userInput.trim().toLowerCase().replace(/^quadrant\s*/, '');
    return cleaned === quadrant.toLowerCase() || cleaned === number;
  };
}

function quadrantOf(x, y) {
  if (x > 0 && y > 0) return 'I';
  if (x < 0 && y > 0) return 'II';
  if (x < 0 && y < 0) return 'III';
  return 'IV';
}

// --- Identifying coordinates -------------------------------------------------

const identifyCoordinates = {
  id: 'grade6.coordinatePlane.identifyCoordinates',
  grade: GRADE,
  topic: TOPIC,
  label: 'Identifying Coordinates',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const x = randomNonZeroInt(rng, -range, range);
    const y = randomNonZeroInt(rng, -range, range);
    const answerDisplay = `(${x}, ${y})`;
    return {
      promptText: 'What are the coordinates of point A on the grid?',
      answer: [x, y],
      answerDisplay,
      checkAnswer: coordinateCheckAnswer(x, y),
      meta: { generatorId: identifyCoordinates.id, difficulty, x, y, answerDisplay },
      visual: { type: 'coordinatePlane', range, points: [{ x, y, label: 'A' }] },
    };
  },
  explain(meta) {
    const { x, y, answerDisplay } = meta;
    return {
      strategy: [
        'Read the x-coordinate: how far left or right of the origin the point is.',
        'Read the y-coordinate: how far up or down from the origin the point is.',
      ],
      workedSteps: [
        `Point A is ${Math.abs(x)} unit(s) ${x >= 0 ? 'right' : 'left'} of the origin, so x = ${x}.`,
        `Point A is ${Math.abs(y)} unit(s) ${y >= 0 ? 'up' : 'down'} from the origin, so y = ${y}.`,
        `The coordinates are ${answerDisplay}.`,
      ],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Reflecting a point --------------------------------------------------------

const reflectPoint = {
  id: 'grade6.coordinatePlane.reflectPoint',
  grade: GRADE,
  topic: TOPIC,
  label: 'Reflecting Points',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const x = randomNonZeroInt(rng, -range, range);
    const y = randomNonZeroInt(rng, -range, range);
    const axis = randomChoice(rng, ['x-axis', 'y-axis']);
    const rx = axis === 'x-axis' ? x : -x;
    const ry = axis === 'x-axis' ? -y : y;
    const answerDisplay = `(${rx}, ${ry})`;
    return {
      promptText: `Point A is at (${x}, ${y}). What are its coordinates after reflecting across the ${axis}?`,
      answer: [rx, ry],
      answerDisplay,
      checkAnswer: coordinateCheckAnswer(rx, ry),
      meta: { generatorId: reflectPoint.id, difficulty, x, y, axis, answerDisplay },
      visual: { type: 'coordinatePlane', range, points: [{ x, y, label: 'A' }] },
    };
  },
  explain(meta) {
    const { x, y, axis, answerDisplay } = meta;
    if (axis === 'x-axis') {
      return {
        strategy: ['Reflecting across the x-axis keeps x the same and flips the sign of y.'],
        workedSteps: [`x stays ${x}.`, `y flips sign: ${y} becomes ${-y}.`, `The reflected point is ${answerDisplay}.`],
        finalAnswerDisplay: answerDisplay,
      };
    }
    return {
      strategy: ['Reflecting across the y-axis keeps y the same and flips the sign of x.'],
      workedSteps: [`y stays ${y}.`, `x flips sign: ${x} becomes ${-x}.`, `The reflected point is ${answerDisplay}.`],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Distance between two points sharing a coordinate --------------------------

const distanceBetweenPoints = {
  id: 'grade6.coordinatePlane.distanceBetweenPoints',
  grade: GRADE,
  topic: TOPIC,
  label: 'Distance Between Points',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const sameAxis = randomChoice(rng, ['x', 'y']);

    let ax;
    let ay;
    let bx;
    let by;
    if (sameAxis === 'x') {
      ax = randomNonZeroInt(rng, -range, range);
      bx = ax;
      ay = randomNonZeroInt(rng, -range, range);
      by = ay;
      while (by === ay) by = randomNonZeroInt(rng, -range, range);
    } else {
      ay = randomNonZeroInt(rng, -range, range);
      by = ay;
      ax = randomNonZeroInt(rng, -range, range);
      bx = ax;
      while (bx === ax) bx = randomNonZeroInt(rng, -range, range);
    }
    const distance = sameAxis === 'x' ? Math.abs(by - ay) : Math.abs(bx - ax);
    const answerDisplay = `${distance}`;
    return {
      promptText: 'What is the distance between point A and point B?',
      answer: distance,
      answerDisplay,
      checkAnswer: numericCheckAnswer(distance, 1e-9),
      meta: { generatorId: distanceBetweenPoints.id, difficulty, ax, ay, bx, by, sameAxis, answerDisplay },
      visual: {
        type: 'coordinatePlane',
        range,
        points: [
          { x: ax, y: ay, label: 'A' },
          { x: bx, y: by, label: 'B' },
        ],
        segment: [
          { x: ax, y: ay },
          { x: bx, y: by },
        ],
      },
    };
  },
  explain(meta) {
    const { ax, ay, bx, by, sameAxis, answerDisplay } = meta;
    if (sameAxis === 'x') {
      return {
        strategy: ['When two points share the same x-coordinate, the distance between them is the difference of their y-coordinates.'],
        workedSteps: [`Both points have x = ${ax}.`, `Distance = |${by} − ${ay}| = ${answerDisplay}.`],
        finalAnswerDisplay: answerDisplay,
      };
    }
    return {
      strategy: ['When two points share the same y-coordinate, the distance between them is the difference of their x-coordinates.'],
      workedSteps: [`Both points have y = ${ay}.`, `Distance = |${bx} − ${ax}| = ${answerDisplay}.`],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Identifying a quadrant -----------------------------------------------------

const identifyQuadrant = {
  id: 'grade6.coordinatePlane.identifyQuadrant',
  grade: GRADE,
  topic: TOPIC,
  label: 'Identifying Quadrants',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const x = randomNonZeroInt(rng, -range, range);
    const y = randomNonZeroInt(rng, -range, range);
    const quadrant = quadrantOf(x, y);
    const answerDisplay = `Quadrant ${quadrant}`;
    return {
      promptText: `In which quadrant is the point (${x}, ${y}) located?`,
      answer: quadrant,
      answerDisplay,
      checkAnswer: quadrantCheckAnswer(quadrant),
      meta: { generatorId: identifyQuadrant.id, difficulty, x, y, quadrant, answerDisplay },
      visual: { type: 'coordinatePlane', range, points: [{ x, y }] },
    };
  },
  explain(meta) {
    const { x, y, answerDisplay } = meta;
    return {
      strategy: [
        'Quadrant I: x positive, y positive.',
        'Quadrant II: x negative, y positive.',
        'Quadrant III: x negative, y negative.',
        'Quadrant IV: x positive, y negative.',
      ],
      workedSteps: [`(${x}, ${y}): x is ${x > 0 ? 'positive' : 'negative'} and y is ${y > 0 ? 'positive' : 'negative'}.`, `That's ${answerDisplay}.`],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Polygon side length ---------------------------------------------------------

const polygonSideLength = {
  id: 'grade6.coordinatePlane.polygonSideLength',
  grade: GRADE,
  topic: TOPIC,
  label: 'Polygon Side Lengths on the Coordinate Plane',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 11;
    const maxSide = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 5 : 7;
    const width = randomInt(rng, 2, maxSide);
    const height = randomInt(rng, 2, maxSide);
    const x0 = randomInt(rng, -range, range - width);
    const y0 = randomInt(rng, -range, range - height);
    const vertices = [
      { x: x0, y: y0, label: 'A' },
      { x: x0 + width, y: y0, label: 'B' },
      { x: x0 + width, y: y0 + height, label: 'C' },
      { x: x0, y: y0 + height, label: 'D' },
    ];
    const sideChoice = randomChoice(rng, ['AB', 'BC']);
    const answer = sideChoice === 'AB' ? width : height;
    const answerDisplay = `${answer}`;
    return {
      promptText: `Rectangle ABCD is graphed on the coordinate plane. What is the length of side ${sideChoice}?`,
      answer,
      answerDisplay,
      checkAnswer: numericCheckAnswer(answer, 1e-9),
      meta: { generatorId: polygonSideLength.id, difficulty, vertices, sideChoice, answerDisplay },
      visual: { type: 'coordinatePlane', range, polygon: vertices },
    };
  },
  explain(meta) {
    const { vertices, sideChoice, answerDisplay } = meta;
    const byLabel = Object.fromEntries(vertices.map((v) => [v.label, v]));
    const [label1, label2] = sideChoice.split('');
    const p1 = byLabel[label1];
    const p2 = byLabel[label2];
    const sharedAxis = p1.y === p2.y ? 'y' : 'x';
    return {
      strategy: ['Find the coordinates of the two endpoints of the side.', 'Since the side is horizontal or vertical, subtract the coordinates that differ.'],
      workedSteps: [
        `${label1} is at (${p1.x}, ${p1.y}) and ${label2} is at (${p2.x}, ${p2.y}).`,
        sharedAxis === 'y'
          ? `They share the same y-coordinate, so length = |${p2.x} − ${p1.x}| = ${answerDisplay}.`
          : `They share the same x-coordinate, so length = |${p2.y} − ${p1.y}| = ${answerDisplay}.`,
      ],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Rectangle area ---------------------------------------------------------------

const rectangleArea = {
  id: 'grade6.coordinatePlane.rectangleArea',
  grade: GRADE,
  topic: TOPIC,
  label: 'Rectangle Area on the Coordinate Plane',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 11;
    const maxSide = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 9;
    const width = randomInt(rng, 2, maxSide);
    const height = randomInt(rng, 2, maxSide);
    const x0 = randomInt(rng, -range, range - width);
    const y0 = randomInt(rng, -range, range - height);
    const vertices = [
      { x: x0, y: y0, label: 'A' },
      { x: x0 + width, y: y0, label: 'B' },
      { x: x0 + width, y: y0 + height, label: 'C' },
      { x: x0, y: y0 + height, label: 'D' },
    ];
    const answer = width * height;
    const answerDisplay = `${answer} square units`;
    return {
      promptText: 'Rectangle ABCD is graphed on the coordinate plane. What is its area?',
      answer,
      answerDisplay,
      checkAnswer: numericCheckAnswer(answer, 1e-9),
      meta: { generatorId: rectangleArea.id, difficulty, vertices, width, height, answerDisplay },
      visual: { type: 'coordinatePlane', range, polygon: vertices },
    };
  },
  explain(meta) {
    const { vertices, width, height, answerDisplay } = meta;
    const [a, b, , d] = vertices;
    return {
      strategy: ['Find the width and height by subtracting coordinates that share an axis, the same way as finding a side length.', 'Multiply the width and height to find the area.'],
      workedSteps: [
        `Side AB is horizontal: width = |${b.x} − ${a.x}| = ${width}.`,
        `Side AD is vertical: height = |${d.y} − ${a.y}| = ${height}.`,
        `Area = width × height = ${width} × ${height} = ${answerDisplay}.`,
      ],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Right triangle area ------------------------------------------------------------

const rightTriangleArea = {
  id: 'grade6.coordinatePlane.rightTriangleArea',
  grade: GRADE,
  topic: TOPIC,
  label: 'Right Triangle Area on the Coordinate Plane',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 11;
    const maxLeg = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 9;
    const allowHalf = difficulty === 'hard';
    const base = randomInt(rng, 2, maxLeg);
    let height = randomInt(rng, 2, maxLeg);
    // At easy/medium, keep the area a whole number — a half-unit answer is
    // introduced gradually, same reasoning areaSurfaceVolume.js's own
    // triangle-area generator already uses.
    if (!allowHalf && (base * height) % 2 !== 0) height += 1;
    const x0 = randomInt(rng, -range, range - base);
    const y0 = randomInt(rng, -range, range - height);
    const vertices = [
      { x: x0, y: y0, label: 'A' },
      { x: x0 + base, y: y0, label: 'B' },
      { x: x0 + base, y: y0 + height, label: 'C' },
    ];
    const answer = roundTo((base * height) / 2, 2);
    const answerDisplay = `${answer} square units`;
    return {
      promptText: 'Right triangle ABC is graphed on the coordinate plane, with the right angle at B. What is its area?',
      answer,
      answerDisplay,
      checkAnswer: numericCheckAnswer(answer, 0.01),
      meta: { generatorId: rightTriangleArea.id, difficulty, vertices, base, height, answerDisplay },
      visual: { type: 'coordinatePlane', range, polygon: vertices },
    };
  },
  explain(meta) {
    const { vertices, base, height, answerDisplay } = meta;
    const [a, b, c] = vertices;
    return {
      strategy: [
        'Two sides of this right triangle lie along grid lines — find their lengths the same way as finding a side length.',
        'The area of a right triangle is one-half times the two sides that meet at the right angle.',
      ],
      workedSteps: [
        `Side AB is horizontal: length = |${b.x} − ${a.x}| = ${base}.`,
        `Side BC is vertical: length = |${c.y} − ${b.y}| = ${height}.`,
        `Area = ½ × ${base} × ${height} = ${answerDisplay}.`,
      ],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Composite area (two differently-sized rectangles) ------------------------------

const CORNERS = ['topRight', 'topLeft', 'bottomRight', 'bottomLeft'];

/** The 6 vertices (A-F, in order) of a big bigWidth×bigHeight rectangle with a cutWidth×cutHeight notch removed from one corner. */
function buildLShapeVertices(x0, y0, bigWidth, bigHeight, corner, cutWidth, cutHeight) {
  if (corner === 'topRight') {
    return [
      { x: x0, y: y0, label: 'A' },
      { x: x0 + bigWidth, y: y0, label: 'B' },
      { x: x0 + bigWidth, y: y0 + bigHeight - cutHeight, label: 'C' },
      { x: x0 + bigWidth - cutWidth, y: y0 + bigHeight - cutHeight, label: 'D' },
      { x: x0 + bigWidth - cutWidth, y: y0 + bigHeight, label: 'E' },
      { x: x0, y: y0 + bigHeight, label: 'F' },
    ];
  }
  if (corner === 'topLeft') {
    return [
      { x: x0, y: y0, label: 'A' },
      { x: x0 + bigWidth, y: y0, label: 'B' },
      { x: x0 + bigWidth, y: y0 + bigHeight, label: 'C' },
      { x: x0 + cutWidth, y: y0 + bigHeight, label: 'D' },
      { x: x0 + cutWidth, y: y0 + bigHeight - cutHeight, label: 'E' },
      { x: x0, y: y0 + bigHeight - cutHeight, label: 'F' },
    ];
  }
  if (corner === 'bottomRight') {
    return [
      { x: x0, y: y0, label: 'A' },
      { x: x0 + bigWidth - cutWidth, y: y0, label: 'B' },
      { x: x0 + bigWidth - cutWidth, y: y0 + cutHeight, label: 'C' },
      { x: x0 + bigWidth, y: y0 + cutHeight, label: 'D' },
      { x: x0 + bigWidth, y: y0 + bigHeight, label: 'E' },
      { x: x0, y: y0 + bigHeight, label: 'F' },
    ];
  }
  // bottomLeft
  return [
    { x: x0, y: y0 + cutHeight, label: 'A' },
    { x: x0 + cutWidth, y: y0 + cutHeight, label: 'B' },
    { x: x0 + cutWidth, y: y0, label: 'C' },
    { x: x0 + bigWidth, y: y0, label: 'D' },
    { x: x0 + bigWidth, y: y0 + bigHeight, label: 'E' },
    { x: x0, y: y0 + bigHeight, label: 'F' },
  ];
}

const compositeArea = {
  id: 'grade6.coordinatePlane.compositeArea',
  grade: GRADE,
  topic: TOPIC,
  label: 'Composite Area on the Coordinate Plane',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 7 : difficulty === 'medium' ? 9 : 12;
    const maxSide = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
    const bigWidth = randomInt(rng, 4, maxSide);
    const bigHeight = randomInt(rng, 4, maxSide);
    const cutWidth = randomInt(rng, 1, Math.max(1, Math.floor(bigWidth / 2)));
    const cutHeight = randomInt(rng, 1, Math.max(1, Math.floor(bigHeight / 2)));
    const corner = randomChoice(rng, CORNERS);
    const x0 = randomInt(rng, -range, range - bigWidth);
    const y0 = randomInt(rng, -range, range - bigHeight);
    const vertices = buildLShapeVertices(x0, y0, bigWidth, bigHeight, corner, cutWidth, cutHeight);
    const bigArea = bigWidth * bigHeight;
    const cutArea = cutWidth * cutHeight;
    const answer = bigArea - cutArea;
    const answerDisplay = `${answer} square units`;
    return {
      promptText: 'This L-shaped region is graphed on the coordinate plane — picture it as one rectangle with a smaller rectangle cut from a corner. What is its total area?',
      answer,
      answerDisplay,
      checkAnswer: numericCheckAnswer(answer, 1e-9),
      meta: { generatorId: compositeArea.id, difficulty, vertices, bigWidth, bigHeight, cutWidth, cutHeight, corner, answerDisplay },
      visual: { type: 'coordinatePlane', range, polygon: vertices },
    };
  },
  explain(meta) {
    const { bigWidth, bigHeight, cutWidth, cutHeight, answerDisplay } = meta;
    const bigArea = bigWidth * bigHeight;
    const cutArea = cutWidth * cutHeight;
    return {
      strategy: [
        'Picture the whole shape as one big rectangle with a smaller rectangle cut out of a corner.',
        'Find the area of the big rectangle, then subtract the area of the cut-out piece.',
      ],
      workedSteps: [
        `Read the vertices to find the big rectangle's full size: ${bigWidth} × ${bigHeight} = ${bigArea} square units.`,
        `The cut-out corner measures ${cutWidth} × ${cutHeight} = ${cutArea} square units.`,
        `Subtract the cut-out piece: ${bigArea} − ${cutArea} = ${answerDisplay}.`,
      ],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Plotting a point (interactive) -----------------------------------------------

const plotPoint = {
  id: 'grade6.coordinatePlane.plotPoint',
  grade: GRADE,
  topic: TOPIC,
  label: 'Plotting Points',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const x = randomNonZeroInt(rng, -range, range);
    const y = randomNonZeroInt(rng, -range, range);
    const answerDisplay = `(${x}, ${y})`;
    return {
      promptText: `Plot the point ${answerDisplay} on the grid.`,
      answer: [x, y],
      answerDisplay,
      checkAnswer: coordinateCheckAnswer(x, y),
      meta: { generatorId: plotPoint.id, difficulty, x, y, answerDisplay },
      visual: {
        type: 'coordinatePlane',
        range,
        interactive: true,
        answerVisual: { type: 'coordinatePlane', range, points: [{ x, y, label: 'Answer' }] },
      },
    };
  },
  explain(meta) {
    const { x, y, answerDisplay } = meta;
    return {
      strategy: ['Start at the origin (0, 0).', 'Move right or left for the x-coordinate.', 'Then move up or down for the y-coordinate.'],
      workedSteps: [
        `From the origin, move ${Math.abs(x)} unit(s) ${x >= 0 ? 'right' : 'left'}.`,
        `Then move ${Math.abs(y)} unit(s) ${y >= 0 ? 'up' : 'down'}.`,
        `That's the point ${answerDisplay}.`,
      ],
      finalAnswerDisplay: answerDisplay,
    };
  },
};

// --- Plotting and labeling several points (interactive) ------------------------------

const PLOT_LABELS = ['P', 'Q', 'R', 'S', 'T'];

const plotMultiplePoints = {
  id: 'grade6.coordinatePlane.plotMultiplePoints',
  grade: GRADE,
  topic: TOPIC,
  label: 'Plotting Multiple Labeled Points',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const count = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 4;
    const labels = PLOT_LABELS.slice(0, count);

    const seen = new Set();
    const points = labels.map((label) => {
      let x;
      let y;
      let key;
      do {
        x = randomNonZeroInt(rng, -range, range);
        y = randomNonZeroInt(rng, -range, range);
        key = `${x},${y}`;
      } while (seen.has(key));
      seen.add(key);
      return { label, x, y };
    });

    const answerDisplay = points.map((p) => `${p.label}(${p.x}, ${p.y})`).join(', ');
    return {
      promptText: `Plot and label these points on the grid: ${answerDisplay}.`,
      answer: points,
      answerDisplay,
      checkAnswer: labeledPointsCheckAnswer(points),
      meta: { generatorId: plotMultiplePoints.id, difficulty, points, answerDisplay },
      visual: {
        type: 'coordinatePlane',
        range,
        interactive: true,
        pointLabels: labels,
        answerVisual: { type: 'coordinatePlane', range, points },
      },
    };
  },
  explain(meta) {
    const { points, answerDisplay } = meta;
    return {
      strategy: [
        'Plot each point one at a time, starting back at the origin (0, 0) for each one.',
        'Move right or left for the x-coordinate, then up or down for the y-coordinate, and write that point\'s label next to it.',
      ],
      workedSteps: points.map(
        (p) => `${p.label}: from the origin, move ${Math.abs(p.x)} unit(s) ${p.x >= 0 ? 'right' : 'left'}, then ${Math.abs(p.y)} unit(s) ${p.y >= 0 ? 'up' : 'down'} → (${p.x}, ${p.y}).`
      ),
      finalAnswerDisplay: answerDisplay,
    };
  },
};

export const generators = [
  identifyCoordinates,
  reflectPoint,
  distanceBetweenPoints,
  identifyQuadrant,
  polygonSideLength,
  rectangleArea,
  rightTriangleArea,
  compositeArea,
  plotPoint,
  plotMultiplePoints,
];
