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
//
// At hard difficulty, the "reading real coordinates" generators
// (identifyCoordinates, reflectPoint, distanceBetweenPoints,
// polygonSideLength, rectangleArea, rightTriangleArea, compositeArea) also
// vary the grid's *scale* — one grid square can be worth 0.1, 0.25, 0.5, 1,
// 2, or 5 units instead of always 1 — via pickScale()/scaleValue()/
// scaleArea() below. Every one of those generators still does its random
// picking in plain integer *grid-square* units exactly as before, then
// scales the result once at the end; the renderer (js/charts/
// coordinatePlane.js) takes the same number of grid squares as always and
// just labels/positions them using the real (scaled) values. identifyQuadrant
// and the two interactive plot-by-clicking generators intentionally stay
// integer-only: quadrant identification doesn't depend on scale, and
// decimal click-to-plot would need its own answer-matching work.
import { randomInt, randomChoice } from '../../core/rng.ts';
import type { Rng } from '../../core/rng.ts';
import type { GradeMeta, LabeledPoint, ProblemGeneratorModule } from '../../core/problemGenerator.ts';
import { numericCheckAnswer, roundTo, formatLabeledPoints, labeledPointsCheckAnswer } from '../../core/problemGenerator.ts';

const GRADE = '6';
const TOPIC = 'coordinatePlane';

const SCALES = [0.1, 0.25, 0.5, 1, 2, 5];

/** Hard difficulty draws a non-default grid scale; easy/medium always stay at plain integer units. */
function pickScale(rng: Rng, difficulty: string) {
  return difficulty === 'hard' ? randomChoice(rng, SCALES) : 1;
}

/** A grid-square count (or difference of two) converted to a real value at the given scale, rounded clean of binary-float noise. */
function scaleValue(cellValue: number, scale: number) {
  return roundTo(cellValue * scale, 4);
}

/** A grid-square area (width*height in squares) converted to real square units at the given scale. */
function scaleArea(cellArea: number, scale: number) {
  return roundTo(cellArea * scale * scale, 4);
}

/** Maps a vertex list's x/y from grid-square units to real (scaled) units; labels pass through unchanged. */
function scaleVertices(vertices: LabeledPoint[], scale: number) {
  return vertices.map((v) => ({ ...v, x: scaleValue(v.x, scale), y: scaleValue(v.y, scale) }));
}

function randomNonZeroInt(rng: Rng, min: number, max: number) {
  let value = 0;
  while (value === 0) value = randomInt(rng, min, max);
  return value;
}

/** Accepts "(3, -2)", "3,-2", "3, -2", "(1.5, -0.25)", etc. */
function coordinateCheckAnswer(x: number, y: number) {
  return (userInput: unknown) => {
    if (typeof userInput !== 'string') return false;
    const match = /^\(?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)?$/.exec(userInput.trim());
    if (!match) return false;
    return Math.abs(Number(match[1]) - x) < 1e-9 && Math.abs(Number(match[2]) - y) < 1e-9;
  };
}

const ROMAN_TO_NUMBER: Record<string, string> = { I: '1', II: '2', III: '3', IV: '4' };

function quadrantCheckAnswer(quadrant: string) {
  const number = ROMAN_TO_NUMBER[quadrant];
  return (userInput: unknown) => {
    if (typeof userInput !== 'string') return false;
    const cleaned = userInput.trim().toLowerCase().replace(/^quadrant\s*/, '');
    return cleaned === quadrant.toLowerCase() || cleaned === number;
  };
}

function quadrantOf(x: number, y: number) {
  if (x > 0 && y > 0) return 'I';
  if (x < 0 && y > 0) return 'II';
  if (x < 0 && y < 0) return 'III';
  return 'IV';
}

// --- Identifying coordinates -------------------------------------------------

const identifyCoordinates: ProblemGeneratorModule = {
  id: 'grade6.coordinatePlane.identifyCoordinates',
  grade: GRADE,
  topic: TOPIC,
  label: 'Identifying Coordinates',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const scale = pickScale(rng, difficulty);
    const x = scaleValue(randomNonZeroInt(rng, -range, range), scale);
    const y = scaleValue(randomNonZeroInt(rng, -range, range), scale);
    const answerDisplay = `(${x}, ${y})`;
    return {
      promptText: 'What are the coordinates of point A on the grid?',
      answer: [x, y],
      answerDisplay,
      checkAnswer: coordinateCheckAnswer(x, y),
      meta: { generatorId: identifyCoordinates.id, difficulty, x, y, answerDisplay },
      visual: { type: 'coordinatePlane', range, scale, points: [{ x, y, label: 'A' }] },
    };
  },
  explain(meta: GradeMeta) {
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

const reflectPoint: ProblemGeneratorModule = {
  id: 'grade6.coordinatePlane.reflectPoint',
  grade: GRADE,
  topic: TOPIC,
  label: 'Reflecting Points',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const scale = pickScale(rng, difficulty);
    const x = scaleValue(randomNonZeroInt(rng, -range, range), scale);
    const y = scaleValue(randomNonZeroInt(rng, -range, range), scale);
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
      visual: { type: 'coordinatePlane', range, scale, points: [{ x, y, label: 'A' }] },
    };
  },
  explain(meta: GradeMeta) {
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

const distanceBetweenPoints: ProblemGeneratorModule = {
  id: 'grade6.coordinatePlane.distanceBetweenPoints',
  grade: GRADE,
  topic: TOPIC,
  label: 'Distance Between Points',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
    const scale = pickScale(rng, difficulty);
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
    const distanceCells = sameAxis === 'x' ? Math.abs(by - ay) : Math.abs(bx - ax);
    const distance = scaleValue(distanceCells, scale);
    const scaledAx = scaleValue(ax, scale);
    const scaledAy = scaleValue(ay, scale);
    const scaledBx = scaleValue(bx, scale);
    const scaledBy = scaleValue(by, scale);
    const answerDisplay = `${distance}`;
    return {
      promptText: 'What is the distance between point A and point B?',
      answer: distance,
      answerDisplay,
      checkAnswer: numericCheckAnswer(distance, 1e-9),
      meta: { generatorId: distanceBetweenPoints.id, difficulty, ax: scaledAx, ay: scaledAy, bx: scaledBx, by: scaledBy, sameAxis, answerDisplay },
      visual: {
        type: 'coordinatePlane',
        range,
        scale,
        points: [
          { x: scaledAx, y: scaledAy, label: 'A' },
          { x: scaledBx, y: scaledBy, label: 'B' },
        ],
        segment: [
          { x: scaledAx, y: scaledAy },
          { x: scaledBx, y: scaledBy },
        ],
      },
    };
  },
  explain(meta: GradeMeta) {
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

const identifyQuadrant: ProblemGeneratorModule = {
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
  explain(meta: GradeMeta) {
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

const polygonSideLength: ProblemGeneratorModule = {
  id: 'grade6.coordinatePlane.polygonSideLength',
  grade: GRADE,
  topic: TOPIC,
  label: 'Polygon Side Lengths on the Coordinate Plane',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 11;
    const maxSide = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 5 : 7;
    const scale = pickScale(rng, difficulty);
    const width = randomInt(rng, 2, maxSide);
    const height = randomInt(rng, 2, maxSide);
    const x0 = randomInt(rng, -range, range - width);
    const y0 = randomInt(rng, -range, range - height);
    const vertices = scaleVertices(
      [
        { x: x0, y: y0, label: 'A' },
        { x: x0 + width, y: y0, label: 'B' },
        { x: x0 + width, y: y0 + height, label: 'C' },
        { x: x0, y: y0 + height, label: 'D' },
      ],
      scale
    );
    const sideChoice = randomChoice(rng, ['AB', 'BC']);
    const answer = scaleValue(sideChoice === 'AB' ? width : height, scale);
    const answerDisplay = `${answer}`;
    return {
      promptText: `Rectangle ABCD is graphed on the coordinate plane. What is the length of side ${sideChoice}?`,
      answer,
      answerDisplay,
      checkAnswer: numericCheckAnswer(answer, 1e-9),
      meta: { generatorId: polygonSideLength.id, difficulty, vertices, sideChoice, answerDisplay },
      visual: { type: 'coordinatePlane', range, scale, polygon: vertices },
    };
  },
  explain(meta: GradeMeta) {
    const { vertices, sideChoice, answerDisplay } = meta;
    const byLabel = Object.fromEntries(vertices.map((v: LabeledPoint) => [v.label, v]));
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

const rectangleArea: ProblemGeneratorModule = {
  id: 'grade6.coordinatePlane.rectangleArea',
  grade: GRADE,
  topic: TOPIC,
  label: 'Rectangle Area on the Coordinate Plane',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 11;
    const maxSide = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 9;
    const scale = pickScale(rng, difficulty);
    const width = randomInt(rng, 2, maxSide);
    const height = randomInt(rng, 2, maxSide);
    const x0 = randomInt(rng, -range, range - width);
    const y0 = randomInt(rng, -range, range - height);
    const vertices = scaleVertices(
      [
        { x: x0, y: y0, label: 'A' },
        { x: x0 + width, y: y0, label: 'B' },
        { x: x0 + width, y: y0 + height, label: 'C' },
        { x: x0, y: y0 + height, label: 'D' },
      ],
      scale
    );
    const scaledWidth = scaleValue(width, scale);
    const scaledHeight = scaleValue(height, scale);
    const answer = scaleArea(width * height, scale);
    const answerDisplay = `${answer} square units`;
    return {
      promptText: 'Rectangle ABCD is graphed on the coordinate plane. What is its area?',
      answer,
      answerDisplay,
      checkAnswer: numericCheckAnswer(answer, 1e-9),
      meta: { generatorId: rectangleArea.id, difficulty, vertices, width: scaledWidth, height: scaledHeight, answerDisplay },
      visual: { type: 'coordinatePlane', range, scale, polygon: vertices },
    };
  },
  explain(meta: GradeMeta) {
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

const rightTriangleArea: ProblemGeneratorModule = {
  id: 'grade6.coordinatePlane.rightTriangleArea',
  grade: GRADE,
  topic: TOPIC,
  label: 'Right Triangle Area on the Coordinate Plane',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 11;
    const maxLeg = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 9;
    const allowHalf = difficulty === 'hard';
    const scale = pickScale(rng, difficulty);
    const base = randomInt(rng, 2, maxLeg);
    let height = randomInt(rng, 2, maxLeg);
    // At easy/medium, keep the area a whole number — a half-unit answer is
    // introduced gradually, same reasoning areaSurfaceVolume.js's own
    // triangle-area generator already uses.
    if (!allowHalf && (base * height) % 2 !== 0) height += 1;
    const x0 = randomInt(rng, -range, range - base);
    const y0 = randomInt(rng, -range, range - height);
    const vertices = scaleVertices(
      [
        { x: x0, y: y0, label: 'A' },
        { x: x0 + base, y: y0, label: 'B' },
        { x: x0 + base, y: y0 + height, label: 'C' },
      ],
      scale
    );
    const scaledBase = scaleValue(base, scale);
    const scaledHeight = scaleValue(height, scale);
    // Rounded to the hundredth (not scaleArea's usual 4 decimals): halving an
    // odd cell product combined with a scale like 0.25 can need a 5th decimal
    // place (e.g. 0.78125), which is more precision than a "square units"
    // area answer should ask a 6th grader for — matches this generator's
    // existing 2-decimal rounding and 0.01 checkAnswer tolerance at scale 1.
    const answer = roundTo(((base * height) / 2) * scale * scale, 2);
    const answerDisplay = `${answer} square units`;
    return {
      promptText: 'Right triangle ABC is graphed on the coordinate plane, with the right angle at B. What is its area?',
      answer,
      answerDisplay,
      checkAnswer: numericCheckAnswer(answer, 0.01),
      meta: { generatorId: rightTriangleArea.id, difficulty, vertices, base: scaledBase, height: scaledHeight, answerDisplay },
      visual: { type: 'coordinatePlane', range, scale, polygon: vertices },
    };
  },
  explain(meta: GradeMeta) {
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
function buildLShapeVertices(x0: number, y0: number, bigWidth: number, bigHeight: number, corner: string, cutWidth: number, cutHeight: number) {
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

const compositeArea: ProblemGeneratorModule = {
  id: 'grade6.coordinatePlane.compositeArea',
  grade: GRADE,
  topic: TOPIC,
  label: 'Composite Area on the Coordinate Plane',
  difficulties: ['easy', 'medium', 'hard'],
  generate({ difficulty, rng }) {
    const range = difficulty === 'easy' ? 7 : difficulty === 'medium' ? 9 : 12;
    const maxSide = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
    const scale = pickScale(rng, difficulty);
    const bigWidth = randomInt(rng, 4, maxSide);
    const bigHeight = randomInt(rng, 4, maxSide);
    const cutWidth = randomInt(rng, 1, Math.max(1, Math.floor(bigWidth / 2)));
    const cutHeight = randomInt(rng, 1, Math.max(1, Math.floor(bigHeight / 2)));
    const corner = randomChoice(rng, CORNERS);
    const x0 = randomInt(rng, -range, range - bigWidth);
    const y0 = randomInt(rng, -range, range - bigHeight);
    const vertices = scaleVertices(buildLShapeVertices(x0, y0, bigWidth, bigHeight, corner, cutWidth, cutHeight), scale);
    const bigArea = scaleArea(bigWidth * bigHeight, scale);
    const cutArea = scaleArea(cutWidth * cutHeight, scale);
    const answer = roundTo(bigArea - cutArea, 4);
    const answerDisplay = `${answer} square units`;
    return {
      promptText: 'This L-shaped region is graphed on the coordinate plane — picture it as one rectangle with a smaller rectangle cut from a corner. What is its total area?',
      answer,
      answerDisplay,
      checkAnswer: numericCheckAnswer(answer, 1e-9),
      meta: {
        generatorId: compositeArea.id,
        difficulty,
        vertices,
        bigWidth: scaleValue(bigWidth, scale),
        bigHeight: scaleValue(bigHeight, scale),
        cutWidth: scaleValue(cutWidth, scale),
        cutHeight: scaleValue(cutHeight, scale),
        bigArea,
        cutArea,
        corner,
        answerDisplay,
      },
      visual: { type: 'coordinatePlane', range, scale, polygon: vertices },
    };
  },
  explain(meta: GradeMeta) {
    const { bigWidth, bigHeight, cutWidth, cutHeight, bigArea, cutArea, answerDisplay } = meta;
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

const plotPoint: ProblemGeneratorModule = {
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
  explain(meta: GradeMeta) {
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

const plotMultiplePoints: ProblemGeneratorModule = {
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
  explain(meta: GradeMeta) {
    const { points, answerDisplay } = meta;
    return {
      strategy: [
        'Plot each point one at a time, starting back at the origin (0, 0) for each one.',
        'Move right or left for the x-coordinate, then up or down for the y-coordinate, and write that point\'s label next to it.',
      ],
      workedSteps: points.map(
        (p: LabeledPoint) => `${p.label}: from the origin, move ${Math.abs(p.x)} unit(s) ${p.x >= 0 ? 'right' : 'left'}, then ${Math.abs(p.y)} unit(s) ${p.y >= 0 ? 'up' : 'down'} → (${p.x}, ${p.y}).`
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
