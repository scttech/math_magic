// Decides whether a problem has help, and where its help page is.
//
// The default path needs no registration at all: any generator already in
// the grade/topic registry (registry.ts) that defines an `explain(meta)`
// method automatically gets help — its URL just carries the generator id and
// its own meta. registerHelpProvider() is only an escape hatch for content
// that lives outside that registry (e.g. a future grade-agnostic skill).
import { getById } from './registry.ts';
import type { Problem } from './problemGenerator.ts';

/** What a help-URL builder or the default one gets: a generated problem. */
type HelpProblem = Pick<Problem, 'promptText' | 'answerDisplay' | 'meta'>;
type UrlBuilder = (problem: HelpProblem) => string;

const manualUrlBuildersById = new Map<string, UrlBuilder>();

export function registerHelpProvider(generatorId: string, buildUrl: UrlBuilder) {
  manualUrlBuildersById.set(generatorId, buildUrl);
}

function defaultBuildUrl(problem: HelpProblem) {
  const params = new URLSearchParams({
    generatorId: problem.meta.generatorId,
    meta: JSON.stringify(problem.meta),
    prompt: problem.promptText,
    answer: problem.answerDisplay,
  });
  return `help.html?${params.toString()}`;
}

export function hasHelp(generatorId: string) {
  if (manualUrlBuildersById.has(generatorId)) return true;
  const mod = getById(generatorId);
  return !!(mod && typeof mod.explain === 'function');
}

export function buildHelpUrl(problem: HelpProblem) {
  const manual = manualUrlBuildersById.get(problem.meta.generatorId);
  if (manual) return manual(problem);
  return hasHelp(problem.meta.generatorId) ? defaultBuildUrl(problem) : null;
}
