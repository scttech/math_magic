import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { getWordLists, addWord, removeWord, setWordList, resetCategoryToDefaults, WORD_LIST_CATEGORIES } from '../core/wordListStore.ts';
import type { PatternRole } from '../core/wordProblemPatterns.ts';
import { WORD_PROBLEM_PATTERNS, getPatternById } from '../core/wordProblemPatterns.ts';
import { listUserTemplatesForPattern, addUserTemplate, deleteUserTemplate } from '../core/wordProblemTemplateStore.ts';
import { validateTemplateText, renderTemplate } from '../core/wordProblemTemplateEngine.ts';
import { createRng, randomSeed } from '../core/rng.ts';
import { isSoundEnabled, setSoundEnabled } from '../app/feedbackFx.ts';
import { getBubbleCount, setBubbleCount } from '../app/blasterSettings.ts';
import { getDialogueLines, addDialogueLine, removeDialogueLine, resetCategoryToDefaults as resetDialogueCategory, TREASURE_DIALOGUE_CATEGORIES } from '../core/treasureDialogueStore.ts';

const CATEGORY_LABELS: Record<string, string> = { person: 'People', food: 'Foods', object: 'Objects' };
const TREASURE_CATEGORY_LABELS: Record<string, string> = { ship: 'Pirate Ship (Slide 1)', map: 'Treasure Map (Slide 2)' };
const CATEGORY_SINGULAR: Record<string, string> = { person: 'person', food: 'food', object: 'object' };
const PASTE_PLACEHOLDER: Record<string, string> = {
  person: 'e.g. Ava, Liam, Noah, Mia, Diego, ...',
  food: 'e.g. apples, carrots, pretzels, ...',
  object: 'e.g. sticker, pencil, eraser, ...',
};
const PASTE_HINT: Record<string, string> = {
  person: 'Separate names with commas or one per line — great for pasting in a class roster of first names.',
  food: 'Separate entries with commas or one per line.',
  object: 'Separate entries with commas or one per line.',
};

/** Splits pasted text into individual words on commas and/or newlines. */
function parsePastedList(text: string) {
  return (text || '')
    .split(/[,\n]+/)
    .map((w: string) => w.trim())
    .filter(Boolean);
}

interface ViewEls {
  blasterBubbleCountSelect: HTMLSelectElement;
  patternReference: HTMLElement;
  patternSelect: HTMLSelectElement;
  previewBox: HTMLElement;
  previewBtn: HTMLButtonElement;
  saveBtn: HTMLButtonElement;
  soundEnabledToggle: HTMLInputElement;
  templateError: HTMLElement;
  templateList: HTMLElement;
  templateText: HTMLTextAreaElement;
  treasureDialogueGroups: HTMLElement;
  wordListGroups: HTMLElement;
}

const els = {} as ViewEls;

function escapeHtml(str: string) {
  return str.replace(/[&<>"']/g, (c: string) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }) as Record<string, string>)[c]);
}

function cacheElements() {
  els.soundEnabledToggle = document.getElementById('sound-enabled-toggle') as HTMLInputElement;
  els.blasterBubbleCountSelect = document.getElementById('blaster-bubble-count-select') as HTMLSelectElement;
  els.treasureDialogueGroups = document.getElementById('treasure-dialogue-groups') as HTMLElement;
  els.wordListGroups = document.getElementById('word-list-groups') as HTMLElement;
  els.templateList = document.getElementById('template-list') as HTMLElement;
  els.patternSelect = document.getElementById('template-pattern-select') as HTMLSelectElement;
  els.patternReference = document.getElementById('pattern-reference') as HTMLElement;
  els.templateText = document.getElementById('template-text-input') as HTMLTextAreaElement;
  els.templateError = document.getElementById('template-error') as HTMLElement;
  els.previewBtn = document.getElementById('template-preview-btn') as HTMLButtonElement;
  els.saveBtn = document.getElementById('template-save-btn') as HTMLButtonElement;
  els.previewBox = document.getElementById('template-preview') as HTMLElement;
}

// --- Word lists -------------------------------------------------------

function renderWordLists() {
  const lists = getWordLists();
  els.wordListGroups.innerHTML = WORD_LIST_CATEGORIES.map((category) => {
    const chips = lists[category]
      .map(
        (word) => `
        <span class="chip">
          ${escapeHtml(word)}
          <button type="button" class="chip-remove" data-category="${category}" data-word="${escapeHtml(word)}" aria-label="Remove ${escapeHtml(word)}">&times;</button>
        </span>`
      )
      .join('');
    return `
      <fieldset class="word-list-group">
        <legend>${CATEGORY_LABELS[category]}</legend>
        <div class="chip-list">${chips}</div>
        <form class="add-word-form" data-category="${category}">
          <input type="text" class="add-word-input" autocomplete="off" placeholder="Add a ${CATEGORY_SINGULAR[category]}" />
          <button type="submit" class="btn secondary">Add</button>
          <button type="button" class="btn secondary reset-category-btn" data-category="${category}">Reset to Defaults</button>
        </form>
        <details class="paste-list-details">
          <summary>Paste a list to replace this one</summary>
          <form class="paste-list-form" data-category="${category}">
            <p class="progress-text">${PASTE_HINT[category]}</p>
            <textarea class="paste-list-input" rows="3" placeholder="${PASTE_PLACEHOLDER[category]}"></textarea>
            <button type="submit" class="btn secondary">Replace List</button>
          </form>
        </details>
      </fieldset>`;
  }).join('');
}

function handleWordListGroupsClick(event: Event) {
  const removeBtn = (event.target as HTMLElement).closest('.chip-remove');
  if (removeBtn) {
    removeWord((removeBtn as HTMLElement).dataset.category!, (removeBtn as HTMLElement).dataset.word!);
    renderWordLists();
    return;
  }
  const resetBtn = (event.target as HTMLElement).closest('.reset-category-btn');
  if (resetBtn) {
    const label = CATEGORY_LABELS[(resetBtn as HTMLElement).dataset.category!];
    if (window.confirm(`Reset "${label}" to the default list? Any words you added or removed in this category will be lost.`)) {
      resetCategoryToDefaults((resetBtn as HTMLElement).dataset.category!);
      renderWordLists();
    }
  }
}

function handleWordListGroupsSubmit(event: Event) {
  const addForm = (event.target as HTMLElement).closest('.add-word-form');
  if (addForm) {
    event.preventDefault();
    const input = addForm.querySelector<HTMLInputElement>('.add-word-input')!;
    if (!input.value.trim()) return;
    addWord((addForm as HTMLElement).dataset.category!, input.value);
    renderWordLists();
    return;
  }

  const pasteForm = (event.target as HTMLElement).closest('.paste-list-form');
  if (pasteForm) {
    event.preventDefault();
    const textarea = pasteForm.querySelector<HTMLInputElement>('.paste-list-input')!;
    const words = parsePastedList(textarea.value);
    if (words.length === 0) return;
    const category = (pasteForm as HTMLElement).dataset.category!;
    const label = CATEGORY_LABELS[category];
    if (window.confirm(`Replace the entire "${label}" list with what you just pasted? This removes everything currently in the list.`)) {
      setWordList(category, words);
      renderWordLists();
    }
  }
}

// --- Treasure Hunt intro dialogue ---------------------------------------

function renderTreasureDialogue() {
  const lines = getDialogueLines();
  els.treasureDialogueGroups.innerHTML = TREASURE_DIALOGUE_CATEGORIES.map((category) => {
    const items = lines[category]
      .map(
        (line) => `
        <li class="dialogue-line-item">
          <span>${escapeHtml(line)}</span>
          <button type="button" class="btn secondary dialogue-line-remove" data-category="${category}" data-line="${escapeHtml(line)}">Remove</button>
        </li>`
      )
      .join('');
    return `
      <fieldset class="dialogue-line-group">
        <legend>${TREASURE_CATEGORY_LABELS[category]}</legend>
        <ul class="dialogue-line-list">${items}</ul>
        <form class="add-dialogue-form" data-category="${category}">
          <textarea class="add-dialogue-input" rows="2" placeholder="Add a new line of pirate dialogue..."></textarea>
          <div class="toolbar">
            <button type="submit" class="btn secondary">Add Line</button>
            <button type="button" class="btn secondary reset-dialogue-btn" data-category="${category}">Reset to Defaults</button>
          </div>
        </form>
      </fieldset>`;
  }).join('');
}

function handleTreasureDialogueClick(event: Event) {
  const removeBtn = (event.target as HTMLElement).closest('.dialogue-line-remove');
  if (removeBtn) {
    removeDialogueLine((removeBtn as HTMLElement).dataset.category!, (removeBtn as HTMLElement).dataset.line!);
    renderTreasureDialogue();
    return;
  }
  const resetBtn = (event.target as HTMLElement).closest('.reset-dialogue-btn');
  if (resetBtn) {
    const label = TREASURE_CATEGORY_LABELS[(resetBtn as HTMLElement).dataset.category!];
    if (window.confirm(`Reset "${label}" dialogue to the default lines? Any lines you added or removed in this category will be lost.`)) {
      resetDialogueCategory((resetBtn as HTMLElement).dataset.category!);
      renderTreasureDialogue();
    }
  }
}

function handleTreasureDialogueSubmit(event: Event) {
  const addForm = (event.target as HTMLElement).closest('.add-dialogue-form');
  if (!addForm) return;
  event.preventDefault();
  const textarea = addForm.querySelector<HTMLInputElement>('.add-dialogue-input')!;
  if (!textarea.value.trim()) return;
  addDialogueLine((addForm as HTMLElement).dataset.category!, textarea.value);
  renderTreasureDialogue();
}

// --- Templates ----------------------------------------------------------

function renderTemplateList() {
  els.templateList.innerHTML = WORD_PROBLEM_PATTERNS.map((pattern) => {
    const builtIns = pattern.defaultTemplates!
      .map((text) => `<li class="template-item"><span class="badge">Built-in</span> ${escapeHtml(text)}</li>`)
      .join('');
    const userOnes = listUserTemplatesForPattern(pattern.id)
      .map(
        (t) => `
        <li class="template-item">
          ${escapeHtml(t.text)}
          <button type="button" class="btn secondary delete-template-btn" data-id="${t.templateId}">Delete</button>
        </li>`
      )
      .join('');
    return `
      <div class="template-group">
        <h3>${escapeHtml(pattern.label)}</h3>
        <ul class="template-list">${builtIns}${userOnes}</ul>
      </div>`;
  }).join('');
}

function handleTemplateListClick(event: Event) {
  const deleteBtn = (event.target as HTMLElement).closest('.delete-template-btn');
  if (!deleteBtn) return;
  deleteUserTemplate((deleteBtn as HTMLElement).dataset.id!);
  renderTemplateList();
}

function roleTagExample(role: PatternRole) {
  if (role.type === 'random_number') {
    const [min, max] = role.exampleRange || [1, 10];
    return `&lt;random_number_${min}_to_${max}:${role.name}&gt;`;
  }
  return `&lt;${role.type}:${role.name}&gt;`;
}

function renderPatternReference() {
  const pattern = getPatternById(els.patternSelect.value);
  if (!pattern) {
    els.patternReference.innerHTML = '';
    return;
  }
  const roleItems = pattern.requiredRoles.map((role) => `<li><code>${roleTagExample(role)}</code> — ${escapeHtml(role.hint || role.name)}</li>`).join('');
  els.patternReference.innerHTML = `
    <p>${escapeHtml(pattern.description)}</p>
    <p>Required tags for this problem type (you can also use <code>&lt;person&gt;</code>, <code>&lt;food&gt;</code>, or <code>&lt;object&gt;</code> anywhere for flavor):</p>
    <ul>${roleItems}</ul>
    <p class="progress-text">Example: ${escapeHtml(pattern.defaultTemplates![0]!)}</p>`;
}

function populatePatternSelect() {
  els.patternSelect.innerHTML = WORD_PROBLEM_PATTERNS.map((p) => `<option value="${p.id}">${escapeHtml(p.label)}</option>`).join('');
  renderPatternReference();
}

function showTemplateError(message: string) {
  els.templateError.textContent = message;
  els.templateError.hidden = false;
}

function hideTemplateError() {
  els.templateError.hidden = true;
}

function handlePreview() {
  const pattern = getPatternById(els.patternSelect.value);
  const text = els.templateText.value;
  const { valid, errors } = validateTemplateText(text, pattern);
  if (!valid) {
    showTemplateError(errors.join(' '));
    els.previewBox.hidden = true;
    return;
  }
  hideTemplateError();

  const rng = createRng(randomSeed());
  const wordLists = getWordLists();
  const { promptText, answerDisplay } = renderTemplate({ text: text.trim(), pattern: pattern!, rng, difficulty: 'medium', wordLists });
  els.previewBox.hidden = false;
  els.previewBox.innerHTML = `<p><strong>Preview:</strong> ${escapeHtml(promptText)}</p><p class="progress-text">Answer: ${escapeHtml(answerDisplay)}</p>`;
}

function handleSave() {
  const patternId = els.patternSelect.value;
  const text = els.templateText.value;
  try {
    addUserTemplate({ patternId, text });
    els.templateText.value = '';
    els.previewBox.hidden = true;
    hideTemplateError();
    renderTemplateList();
  } catch (err) {
    showTemplateError(err instanceof Error ? err.message : String(err));
  }
}

export function init() {
  cacheElements();
  renderNav('settings.html');
  els.soundEnabledToggle.checked = isSoundEnabled();
  els.blasterBubbleCountSelect.value = String(getBubbleCount());
  renderWordLists();
  renderTreasureDialogue();
  populatePatternSelect();
  renderTemplateList();

  els.soundEnabledToggle.addEventListener('change', () => setSoundEnabled(els.soundEnabledToggle.checked));
  els.blasterBubbleCountSelect.addEventListener('change', () => setBubbleCount(Number(els.blasterBubbleCountSelect.value)));
  els.wordListGroups.addEventListener('click', handleWordListGroupsClick);
  els.wordListGroups.addEventListener('submit', handleWordListGroupsSubmit);
  els.treasureDialogueGroups.addEventListener('click', handleTreasureDialogueClick);
  els.treasureDialogueGroups.addEventListener('submit', handleTreasureDialogueSubmit);
  els.templateList.addEventListener('click', handleTemplateListClick);
  els.patternSelect.addEventListener('change', renderPatternReference);
  els.previewBtn.addEventListener('click', handlePreview);
  els.saveBtn.addEventListener('click', handleSave);
}
