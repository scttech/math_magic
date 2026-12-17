// Registers the Discrete Mathematics course with the central registry.
// Adding a topic means writing its module, importing it here, and spreading it in.
import { register } from '../../core/registry.ts';
import { generators as propositionalLogicGenerators } from './propositionalLogic.ts';
import { generators as quantifierGenerators } from './quantifiers.ts';
import { generators as inferenceGenerators } from './inference.ts';
import { generators as setGenerators } from './sets.ts';
import { generators as functionGenerators } from './functions.ts';
import { generators as numberTheoryGenerators } from './numberTheory.ts';
import { generators as inductionGenerators } from './induction.ts';
import { generators as countingGenerators } from './counting.ts';
import { generators as probabilityGenerators } from './probability.ts';
import { generators as recurrenceGenerators } from './recurrences.ts';
import { generators as relationGenerators } from './relations.ts';
import { generators as graphGenerators } from './graphs.ts';
import { generators as treeGenerators } from './trees.ts';
import { generators as algorithmGenerators } from './algorithms.ts';
import { generators as booleanGenerators } from './booleanAlgebra.ts';
import { generators as automataGenerators } from './automata.ts';
import { generators as proofGenerators } from './proofs.ts';
import { generators as sequenceGenerators } from './sequences.ts';
import { generators as matrixGenerators } from './matrices.ts';
import { generators as cardinalityGenerators } from './cardinality.ts';
import { generators as setIdentityGenerators } from './setIdentities.ts';
import { generators as functionInverseGenerators } from './functionInverses.ts';
import { generators as numberTheoryAdvancedGenerators } from './numberTheoryAdvanced.ts';
import { generators as proofsMoreGenerators } from './proofsMore.ts';
import { generators as cardinalityMoreGenerators } from './cardinalityMore.ts';
import { generators as algorithmsMoreGenerators } from './algorithmsMore.ts';
import { generators as automataMoreGenerators } from './automataMore.ts';
import { generators as booleanMoreGenerators } from './booleanMore.ts';
import { generators as numericMoreGenerators } from './numericMore.ts';
import { generators as structuresMoreGenerators } from './structuresMore.ts';
import { generators as numberTheoryMoreGenerators } from './numberTheoryMore.ts';

const allDiscreteGenerators = [...propositionalLogicGenerators, ...quantifierGenerators, ...inferenceGenerators, ...setGenerators, ...functionGenerators, ...numberTheoryGenerators, ...inductionGenerators, ...countingGenerators, ...probabilityGenerators, ...recurrenceGenerators, ...relationGenerators, ...graphGenerators, ...treeGenerators, ...algorithmGenerators, ...booleanGenerators, ...automataGenerators, ...proofGenerators, ...sequenceGenerators, ...matrixGenerators, ...cardinalityGenerators, ...setIdentityGenerators, ...functionInverseGenerators, ...numberTheoryAdvancedGenerators, ...proofsMoreGenerators, ...cardinalityMoreGenerators, ...algorithmsMoreGenerators, ...automataMoreGenerators, ...booleanMoreGenerators, ...numericMoreGenerators, ...structuresMoreGenerators, ...numberTheoryMoreGenerators];

for (const mod of allDiscreteGenerators) {
  register(mod);
}
