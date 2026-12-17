import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { getById } from '../core/registry.ts';
import { linkifyGlossaryTerms } from '../app/glossary.ts';

interface ViewEls {
  closeTabBtn: HTMLButtonElement;
  content: HTMLElement;
  context: HTMLElement;
  description: HTMLElement;
  label: HTMLElement;
  notFound: HTMLElement;
  showWorkedBtn: HTMLButtonElement;
  strategySteps: HTMLElement;
  workedAnswer: HTMLElement;
  workedSolution: HTMLElement;
  workedSteps: HTMLElement;
}

const els = {} as ViewEls;

function cacheElements() {
  els.content = document.getElementById('help-content') as HTMLElement;
  els.notFound = document.getElementById('help-not-found') as HTMLElement;
  els.context = document.getElementById('help-context') as HTMLElement;
  els.label = document.getElementById('help-label') as HTMLElement;
  els.description = document.getElementById('help-description') as HTMLElement;
  els.strategySteps = document.getElementById('help-strategy-steps') as HTMLElement;
  els.showWorkedBtn = document.getElementById('show-worked-solution-btn') as HTMLButtonElement;
  els.workedSolution = document.getElementById('worked-solution') as HTMLElement;
  els.workedSteps = document.getElementById('worked-solution-steps') as HTMLElement;
  els.workedAnswer = document.getElementById('worked-solution-answer') as HTMLElement;
  els.closeTabBtn = document.getElementById('close-tab-btn') as HTMLButtonElement;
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

interface HelpParams {
  generatorId: string | null;
  meta: string | null;
  prompt: string | null;
  answer: string | null;
}

function renderHelp(params: HelpParams) {
  const generatorModule = getById(params.generatorId!);
  if (!generatorModule || typeof generatorModule.explain !== 'function') {
    showNotFound();
    return;
  }

  let meta;
  try {
    meta = JSON.parse(params.meta!);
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
