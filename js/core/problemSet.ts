// Builds a reproducible list of problems from the registry — shared by the
// Quiz and Worksheet Builder. Each problem gets its own rng derived from
// `seed + index`, so the same (topics, difficulty, count, seed) tuple always
// regenerates an identical set of problems.
import { getByTopic } from './registry.ts';
import { createRng, randomInt } from './rng.ts';
import type { Problem } from './problemGenerator.ts';
import { createWordCycle } from './wordListStore.ts';

export function buildProblemSet({ grade, topics, difficulty, count, seed }: { grade: string | number; topics: string[]; difficulty: string; count: number; seed: number }) {
  const pool = topics.flatMap((topic: string) => getByTopic(grade, topic));
  const wordCycle = createWordCycle(createRng(seed));
  const problems: Array<Problem & { topic: string; seed: number }> = [];
  for (let i = 0; i < count; i++) {
    const problemSeed = seed + i;
    const rng = createRng(problemSeed);
    const generatorModule = pool[randomInt(rng, 0, pool.length - 1)];
    const problem = generatorModule.generate({ difficulty, rng, wordCycle });
    problems.push({ ...problem, topic: generatorModule.topic, seed: problemSeed });
  }
  return problems;
}
