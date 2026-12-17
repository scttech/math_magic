import type { ElementCache } from '../core/types.ts';
import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { getById } from '../core/registry.ts';
import { linkifyGlossaryTerms } from '../app/glossary.ts';

const els: ElementCache = {};

function cacheElements() {
  els.content = document.getElementById('help-content') as any;
  els.notFound = document.getElementById('help-not-found') as any;
  els.context = document.getElementById('help-context') as any;
  els.label = document.getElementById('help-label') as any;
  els.description = document.getElementById('help-description') as any;
  els.strategySteps = document.getElementById('help-strategy-steps') as any;
  els.showWorkedBtn = document.getElementById('show-worked-solution-btn') as any;
  els.workedSolution = document.getElementById('worked-solution') as any;
  els.workedSteps = document.getElementById('worked-solution-steps') as any;
  els.workedAnswer = document.getElementById('worked-solution-answer') as any;
  els.closeTabBtn = document.getElementById('close-tab-btn') as any;
}

function parseParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    generatorId: params.get('generatorId'),
    meta: params.get('meta'),
    prompt: params.get('prompt'),
    answer: params.get('answer'),
  };
}

function showNotFound() {
  els.content.hidden = true;
  els.notFound.hidden = false;
}

function renderHelp(params: any) {
  const generatorModule = getById(params.generatorId);
  if (!generatorModule || typeof generatorModule.explain !== 'function') {
    showNotFound();
    return;
  }

  let meta;
  try {
    meta = JSON.parse(params.meta);
  } catch {
    showNotFound();
    return;
  }

  const { strategy, workedSteps, finalAnswerDisplay } = generatorModule.explain(meta);

  els.context.innerHTML = params.prompt ? `You were working on: "${linkifyGlossaryTerms(params.prompt)}"` : '';
  els.label.textContent = generatorModule.label;
  if (generatorModule.description) {
    els.description.innerHTML = linkifyGlossaryTerms(generatorModule.description);
    els.description.hidden = false;
  } else {
    els.description.hidden = true;
  }
  els.strategySteps.innerHTML = strategy.map((step) => `<li>${linkifyGlossaryTerms(step)}</li>`).join('');

  els.showWorkedBtn.addEventListener('click', () => {
    els.workedSteps.innerHTML = workedSteps.map((step) => `<li>${linkifyGlossaryTerms(step)}</li>`).join('');
    els.workedAnswer.textContent = `Final answer: ${params.answer || finalAnswerDisplay}`;
    els.workedSolution.hidden = false;
    els.showWorkedBtn.hidden = true;
  });
}

export function init() {
  cacheElements();
  renderNav(null!);

  const params = parseParams();
  if (params.generatorId) {
    renderHelp(params);
  } else {
    showNotFound();
  }

  els.closeTabBtn.addEventListener('click', () => window.close());
}
