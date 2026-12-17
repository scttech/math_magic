// Small helpers shared by the Discrete Mathematics generators.
import type { Rng } from '../../core/rng.ts';

/** The registry's "grade" key for the Discrete Mathematics course. */
export const COURSE = 'discrete';

export const DIFFICULTIES = ['easy', 'medium', 'hard'];

export const tf = (value: boolean): string => (value ? 'T' : 'F');
export const trueFalseWord = (value: boolean): string => (value ? 'True' : 'False');

const VARIABLES = ['p', 'q', 'r', 's', 't'];

/** The first `count` propositional variables: p, q, r, ... */
export function pickVariables(_rng: Rng, count: number): string[] {
  return VARIABLES.slice(0, count);
}

/** Replaces {p}, {q}, ... in a template with the mapped names. */
export function fillTemplate(template: string, mapping: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => mapping[key] ?? whole);
}

/** Maps the template variables (p, q, r, ...) to the course's usual variable names. */
export function randomVariableMapping(_rng: Rng, templateVariables: readonly string[]): Record<string, string> {
  return Object.fromEntries(templateVariables.map((name, i) => [name, VARIABLES[i]]));
}
