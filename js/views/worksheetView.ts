import '../app/init.ts';
import type { Problem, Visual } from '../core/problemGenerator.ts';
import { renderNav } from '../app/nav.ts';
import { topicLabel, gradeLabel } from '../app/topicLabels.ts';
import { populateGradeSelect, populateTopicCheckboxes, getSelectedTopics, syncSelectAllCheckbox, wireSelectAllToggle } from '../app/topicPicker.ts';
import { buildProblemSet } from '../core/problemSet.ts';
import { randomSeed } from '../core/rng.ts';
import { requireActiveProfileId } from '../core/profileStore.ts';
import { recordWorksheetGenerated } from '../core/progressStore.ts';
import { findWorksheetBySeed } from '../core/worksheetLookup.ts';
import { renderVisual } from '../charts/renderVisual.ts';
import { linkifyGlossaryTerms } from '../app/glossary.ts';

interface ViewEls {
  answerKeyOutput: HTMLElement;
  answerKeyTitle: HTMLElement;
  countSelect: HTMLSelectElement;
  difficultySelect: HTMLSelectElement;
  editSettingsBtn: HTMLButtonElement;
  generateBtn: HTMLButtonElement;
  gradeSelect: HTMLSelectElement;
  lookupBackLink: HTMLAnchorElement;
  lookupCountSelect: HTMLSelectElement;
  lookupDifficultySelect: HTMLSelectElement;
  lookupFindBtn: HTMLButtonElement;
  lookupGenerateBtn: HTMLButtonElement;
  lookupGradeSelect: HTMLSelectElement;
  lookupManualFields: HTMLElement;
  lookupSection: HTMLElement;
  lookupSeedInput: HTMLInputElement;
  lookupSelectAllTopics: HTMLInputElement;
  lookupStatus: HTMLElement;
  lookupTopicList: HTMLElement;
  outputSection: HTMLElement;
  printBtn: HTMLButtonElement;
  selectAllTopics: HTMLInputElement;
  setupSection: HTMLElement;
  showLookupLink: HTMLAnchorElement;
  toggleAnswerKeyBtn: HTMLButtonElement;
  topicList: HTMLElement;
  worksheetAnswers: HTMLElement;
  worksheetMeta: HTMLElement;
  worksheetProblems: HTMLElement;
}

const els = {} as ViewEls;
let currentSeed: number | null = null;

function cacheElements() {
  els.setupSection = document.getElementById('worksheet-setup') as HTMLElement;
  els.lookupSection = document.getElementById('worksheet-lookup') as HTMLElement;
  els.outputSection = document.getElementById('worksheet-output') as HTMLElement;
  els.gradeSelect = document.getElementById('grade-select') as HTMLSelectElement;
  els.selectAllTopics = document.getElementById('select-all-topics') as HTMLInputElement;
  els.topicList = document.getElementById('topic-checkboxes') as HTMLElement;
  els.difficultySelect = document.getElementById('difficulty-select') as HTMLSelectElement;
  els.countSelect = document.getElementById('count-select') as HTMLSelectElement;
  els.generateBtn = document.getElementById('generate-worksheet-btn') as HTMLButtonElement;
  els.worksheetMeta = document.getElementById('worksheet-meta') as HTMLElement;
  els.worksheetProblems = document.getElementById('worksheet-problems') as HTMLElement;
  els.answerKeyTitle = document.getElementById('answer-key-title') as HTMLElement;
  els.worksheetAnswers = document.getElementById('worksheet-answers') as HTMLElement;
  els.answerKeyOutput = document.getElementById('answer-key-output') as HTMLElement;
  els.printBtn = document.getElementById('print-btn') as HTMLButtonElement;
  els.toggleAnswerKeyBtn = document.getElementById('toggle-answer-key-btn') as HTMLButtonElement;
  els.editSettingsBtn = document.getElementById('edit-settings-btn') as HTMLButtonElement;

  els.showLookupLink = document.getElementById('show-lookup-link') as HTMLAnchorElement;
  els.lookupBackLink = document.getElementById('lookup-back-link') as HTMLAnchorElement;
  els.lookupSeedInput = document.getElementById('lookup-seed-input') as HTMLInputElement;
  els.lookupFindBtn = document.getElementById('lookup-find-btn') as HTMLButtonElement;
  els.lookupStatus = document.getElementById('lookup-status') as HTMLElement;
  els.lookupManualFields = document.getElementById('lookup-manual-fields') as HTMLElement;
  els.lookupGradeSelect = document.getElementById('lookup-grade-select') as HTMLSelectElement;
  els.lookupSelectAllTopics = document.getElementById('lookup-select-all-topics') as HTMLInputElement;
  els.lookupTopicList = document.getElementById('lookup-topic-checkboxes') as HTMLElement;
  els.lookupDifficultySelect = document.getElementById('lookup-difficulty-select') as HTMLSelectElement;
  els.lookupCountSelect = document.getElementById('lookup-count-select') as HTMLSelectElement;
  els.lookupGenerateBtn = document.getElementById('lookup-generate-btn') as HTMLButtonElement;
}

function populateTopics() {
  populateTopicCheckboxes(els.topicList, els.gradeSelect.value);
  syncSelectAllCheckbox(els.selectAllTopics, els.topicList);
  updateGenerateEnabled();
}

function updateGenerateEnabled() {
  els.generateBtn.disabled = getSelectedTopics(els.topicList).length === 0;
}

function difficultyLabel(difficulty: string) {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

function generateWorksheet() {
  const grade = els.gradeSelect.value;
  const topics = getSelectedTopics(els.topicList);
  const difficulty = els.difficultySelect.value;
  const count = Number(els.countSelect.value);
  currentSeed = randomSeed();

  const problems = buildProblemSet({ grade, topics, difficulty, count, seed: currentSeed });
  renderWorksheet({ grade, topics, difficulty, problems });
  recordWorksheetGenerated(requireActiveProfileId(), { grade, topics, difficulty, problemCount: count, seed: currentSeed });

  showOutput({ answerKeyVisible: false });
}

function renderWorksheet({ grade, topics, difficulty, problems }: { grade: string; topics: string[]; difficulty: string; problems: Problem[] }) {
  const topicNames = topics.map(topicLabel).join(', ');
  els.worksheetMeta.textContent = `${gradeLabel(grade)} · ${topicNames} · ${difficultyLabel(difficulty)} · Worksheet #${currentSeed}`;
  els.answerKeyTitle.textContent = `Answer Key — Worksheet #${currentSeed}`;

  els.worksheetProblems.innerHTML = problems
    .map((p: Problem, i: number) => {
      const gridHtml = p.visual ? `<div class="coordinate-plane-grid" id="worksheet-grid-${i}"></div>` : '';
      return `<li><span class="problem-text">${linkifyGlossaryTerms(p.promptText)}</span>${gridHtml}<span class="answer-blank"></span></li>`;
    })
    .join('');

  els.worksheetAnswers.innerHTML = problems
    .map((p: Problem, i: number) => {
      const answerGridHtml = p.visual && p.visual.answerVisual ? `<div class="coordinate-plane-grid" id="worksheet-answer-grid-${i}"></div>` : '';
      return `<li>${p.answerDisplay}${answerGridHtml}</li>`;
    })
    .join('');

  problems.forEach((p: Problem, i: number) => {
    if (!p.visual) return;
    // Interactive problems (e.g. plotting a point) print as a blank grid to fill in by hand; every other
    // visual problem shows the same populated grid on paper as it does on screen, since it's read-only there too.
    const problemVisual = p.visual.interactive ? { type: p.visual.type, range: p.visual.range, quadrant1: p.visual.quadrant1 } : p.visual;
    renderVisual(document.getElementById(`worksheet-grid-${i}`) as HTMLElement, problemVisual);
    if (p.visual.answerVisual) {
      renderVisual(document.getElementById(`worksheet-answer-grid-${i}`) as HTMLElement, p.visual.answerVisual as Visual);
    }
  });
}

function showOutput({ answerKeyVisible }: { answerKeyVisible: boolean }) {
  els.setupSection.hidden = true;
  els.lookupSection.hidden = true;
  els.outputSection.hidden = false;
  els.answerKeyOutput.classList.toggle('show-on-screen', answerKeyVisible);
  els.toggleAnswerKeyBtn.textContent = answerKeyVisible ? 'Hide Answer Key' : 'Show Answer Key';
}

function toggleAnswerKey() {
  const showing = els.answerKeyOutput.classList.toggle('show-on-screen');
  els.toggleAnswerKeyBtn.textContent = showing ? 'Hide Answer Key' : 'Show Answer Key';
}

function editSettings() {
  els.outputSection.hidden = true;
  els.setupSection.hidden = false;
}

// --- Looking up a past worksheet's answer key --------------------------------

/** Parses a worksheet-number input into the non-negative integer seed it represents, or null if invalid. */
function parseSeedInput(raw: string | null | undefined) {
  const trimmed = (raw || '').trim().replace(/^#/, '');
  if (!/^\d+$/.test(trimmed)) return null;
  const seed = Number(trimmed);
  return Number.isSafeInteger(seed) ? seed : null;
}

function showLookupStatus(message: string, kind: string) {
  els.lookupStatus.hidden = false;
  els.lookupStatus.className = `feedback ${kind}`;
  els.lookupStatus.textContent = message;
}

function showLookup() {
  els.setupSection.hidden = true;
  els.lookupSection.hidden = false;
  els.lookupSeedInput.value = '';
  els.lookupStatus.hidden = true;
  els.lookupManualFields.hidden = true;
  els.lookupSeedInput.focus();
}

function backToSetupFromLookup() {
  els.lookupSection.hidden = true;
  els.setupSection.hidden = false;
}

function populateLookupTopics() {
  populateTopicCheckboxes(els.lookupTopicList, els.lookupGradeSelect.value);
  syncSelectAllCheckbox(els.lookupSelectAllTopics, els.lookupTopicList);
}

function handleFindAnswerKey() {
  const seed = parseSeedInput(els.lookupSeedInput.value);
  if (seed === null) {
    showLookupStatus('That doesn’t look like a worksheet number — it should be a number, like 408378565.', 'incorrect');
    els.lookupManualFields.hidden = true;
    return;
  }

  const found = findWorksheetBySeed(seed);
  if (!found) {
    showLookupStatus(
      'Not found in this browser’s history. Enter the worksheet’s original settings below — they’re printed right on the worksheet itself, next to the worksheet number.',
      'incorrect'
    );
    els.lookupManualFields.hidden = false;
    return;
  }

  currentSeed = seed;
  const problems = buildProblemSet({ grade: found.grade, topics: found.topics, difficulty: found.difficulty, count: found.problemCount, seed });
  renderWorksheet({ grade: String(found.grade), topics: found.topics, difficulty: found.difficulty, problems });
  showOutput({ answerKeyVisible: true });
}

function handleManualGenerate() {
  const seed = parseSeedInput(els.lookupSeedInput.value);
  if (seed === null) {
    showLookupStatus('That doesn’t look like a worksheet number — it should be a number, like 408378565.', 'incorrect');
    return;
  }
  const topics = getSelectedTopics(els.lookupTopicList);
  if (topics.length === 0) {
    showLookupStatus('Select at least one topic.', 'incorrect');
    return;
  }

  const grade = els.lookupGradeSelect.value;
  const difficulty = els.lookupDifficultySelect.value;
  const count = Number(els.lookupCountSelect.value);

  currentSeed = seed;
  const problems = buildProblemSet({ grade, topics, difficulty, count, seed });
  renderWorksheet({ grade, topics, difficulty, problems });
  showOutput({ answerKeyVisible: true });
}

export function init() {
  cacheElements();
  renderNav('worksheet.html');
  populateGradeSelect(els.gradeSelect);
  populateTopics();
  populateGradeSelect(els.lookupGradeSelect);
  populateLookupTopics();

  wireSelectAllToggle(els.selectAllTopics, els.topicList);
  els.gradeSelect.addEventListener('change', populateTopics);
  els.topicList.addEventListener('change', updateGenerateEnabled);
  els.generateBtn.addEventListener('click', generateWorksheet);
  els.printBtn.addEventListener('click', () => window.print());
  els.toggleAnswerKeyBtn.addEventListener('click', toggleAnswerKey);
  els.editSettingsBtn.addEventListener('click', editSettings);

  wireSelectAllToggle(els.lookupSelectAllTopics, els.lookupTopicList);
  els.lookupGradeSelect.addEventListener('change', populateLookupTopics);
  els.showLookupLink.addEventListener('click', (event: Event) => {
    event.preventDefault();
    showLookup();
  });
  els.lookupBackLink.addEventListener('click', (event: Event) => {
    event.preventDefault();
    backToSetupFromLookup();
  });
  els.lookupFindBtn.addEventListener('click', handleFindAnswerKey);
  els.lookupGenerateBtn.addEventListener('click', handleManualGenerate);
}
