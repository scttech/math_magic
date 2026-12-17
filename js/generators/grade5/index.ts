// Registers all grade-5 generator modules with the central registry.
// Adding a new topic later means: write the module, import it here, spread it in.
import { register } from '../../core/registry.ts';
import { generators as placeValueDecimalsGenerators } from './placeValueDecimals.ts';
import { generators as multiDigitArithmeticGenerators } from './multiDigitArithmetic.ts';
import { generators as orderOfOperationsGenerators } from './orderOfOperations.ts';
import { generators as fractionsOperationsGenerators } from './fractionsOperations.ts';
import { generators as measurementVolumeGenerators } from './measurementVolume.ts';
import { generators as coordinatePlaneGenerators } from './coordinatePlane.ts';
import { generators as classifyShapesGenerators } from './classifyShapes.ts';
import { generators as wordProblemsGenerators } from './wordProblems.ts';

const allGrade5Generators = [
  ...placeValueDecimalsGenerators,
  ...multiDigitArithmeticGenerators,
  ...orderOfOperationsGenerators,
  ...fractionsOperationsGenerators,
  ...measurementVolumeGenerators,
  ...coordinatePlaneGenerators,
  ...classifyShapesGenerators,
  ...wordProblemsGenerators,
];

for (const mod of allGrade5Generators) {
  register(mod);
}
