// Registers the Discrete Mathematics course with the central registry.
// Adding a topic means writing its module, importing it here, and spreading it in.
import { register } from '../../core/registry.ts';
import { generators as propositionalLogicGenerators } from './propositionalLogic.ts';
import { generators as quantifierGenerators } from './quantifiers.ts';
import { generators as inferenceGenerators } from './inference.ts';
import { generators as setGenerators } from './sets.ts';
import { generators as functionGenerators } from './functions.ts';

const allDiscreteGenerators = [...propositionalLogicGenerators, ...quantifierGenerators, ...inferenceGenerators, ...setGenerators, ...functionGenerators];

for (const mod of allDiscreteGenerators) {
  register(mod);
}
