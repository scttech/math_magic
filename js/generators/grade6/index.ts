// Registers all grade-6 generator modules with the central registry.
// Adding a new topic later means: write the module, import it here, spread it in.
import { register } from '../../core/registry.ts';
import { generators as fractionsDecimalsGenerators } from './fractionsDecimals.ts';
import { generators as ratiosProportionsGenerators } from './ratiosProportions.ts';
import { generators as negativeNumbersGenerators } from './negativeNumbers.ts';
import { generators as numberTheoryGenerators } from './numberTheory.ts';
import { generators as expressionsEquationsGenerators } from './expressionsEquations.ts';
import { generators as areaSurfaceVolumeGenerators } from './areaSurfaceVolume.ts';
import { generators as statisticsGenerators } from './statistics.ts';
import { generators as wordProblemsGenerators } from './wordProblems.ts';
import { generators as rationalIrrationalGenerators } from './rationalIrrational.ts';
import { generators as coordinatePlaneGenerators } from './coordinatePlane.ts';

const allGrade6Generators = [
  ...fractionsDecimalsGenerators,
  ...ratiosProportionsGenerators,
  ...negativeNumbersGenerators,
  ...numberTheoryGenerators,
  ...expressionsEquationsGenerators,
  ...areaSurfaceVolumeGenerators,
  ...statisticsGenerators,
  ...wordProblemsGenerators,
  ...rationalIrrationalGenerators,
  ...coordinatePlaneGenerators,
];

for (const mod of allGrade6Generators) {
  register(mod);
}
