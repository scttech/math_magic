// Central catalog of problem-generator modules. Quiz and Worksheet views read
// from this registry only — they never import generator modules directly —
// so adding a new grade/topic later means registering new modules here, with
// no changes to the views or this file.

import type { ProblemGeneratorModule } from './problemGenerator.ts';

const modulesById = new Map<string, ProblemGeneratorModule>();

export function register(mod: ProblemGeneratorModule): void {
  if (!mod || !mod.id) {
    throw new Error('registry.register: module must have an id');
  }
  if (modulesById.has(mod.id)) {
    throw new Error(`registry.register: duplicate generator id "${mod.id}"`);
  }
  modulesById.set(mod.id, mod);
}

export function getById(id: string): ProblemGeneratorModule | undefined {
  return modulesById.get(id);
}

export function getAll(): ProblemGeneratorModule[] {
  return Array.from(modulesById.values());
}

export function getByGrade(grade: string | number): ProblemGeneratorModule[] {
  return getAll().filter((mod) => mod.grade === String(grade));
}

export function getByTopic(grade: string | number, topic: string): ProblemGeneratorModule[] {
  return getByGrade(grade).filter((mod) => mod.topic === topic);
}

export function listGrades(): string[] {
  return Array.from(new Set(getAll().map((mod) => mod.grade))).sort();
}

export function listTopics(grade: string | number): string[] {
  return Array.from(new Set(getByGrade(grade).map((mod) => mod.topic)));
}
