import type { Lesson, LessonBlock, LessonSimulation } from '../core/discreteLessons.ts';
import type { Problem } from '../core/problemGenerator.ts';
import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { getLessonById } from '../core/lessons.ts';
import { getById } from '../core/registry.ts';
import { createRng, randomSeed } from '../core/rng.ts';
import { linkifyGlossaryTerms, escapeHtml } from '../app/glossary.ts';
import { topicLabel } from '../app/topicLabels.ts';
import { requireActiveProfileId } from '../core/profileStore.ts';
import { recordCheckpointCorrect } from '../core/lessonProgress.ts';
import { renderVisual } from '../charts/renderVisual.ts';
import { mountGraphSandbox } from '../simulations/graphSandbox.ts';
import { mountAutomatonStepper } from '../simulations/automatonStepper.ts';
import { mountModularExplorer } from '../simulations/modularExplorer.ts';
import { mountCircuitExplorer } from '../simulations/circuitExplorer.ts';
import { mountFlowExplorer } from '../simulations/flowExplorer.ts';
import { playCorrectSound, playIncorrectSound, animateFeedback } from '../app/feedbackFx.ts';
import { pickGoodCelebration, showCelebration } from '../app/celebrations.ts';

const CHECKPOINT_GRID_SIZE = 300;

interface ViewEls {
  backLink: HTMLAnchorElement;
  blocksContainer: HTMLElement;
  notFound: HTMLElement;
  printBtn: HTMLButtonElement;
  summary: HTMLElement;
  title: HTMLElement;
}

const els = {} as ViewEls;

function cacheElements() {
  els.backLink = document.getElementById('lesson-back-link') as HTMLAnchorElement;
  els.title = document.getElementById('lesson-title') as HTMLElement;
  els.summary = document.getElementById('lesson-summary') as HTMLElement;
  els.blocksContainer = document.getElementById('lesson-blocks') as HTMLElement;
  els.notFound = document.getElementById('lesson-not-found') as HTMLElement;
  els.printBtn = document.getElementById('print-lesson-btn') as HTMLButtonElement;
}

// A body entry is normally one paragraph. If it has several lines, the lines
// that start with "- " become a bullet list, and any other lines are
// paragraphs: "Lead-in:\n- first\n- second" is a lead-in plus two bullets.
function renderBodyEntry(entry: string) {
  const parts: string[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) {
      const lis = items.map((item: string) => '<li>' + linkifyGlossaryTerms(item) + '</li>').join('');
      parts.push('<ul>' + lis + '</ul>');
    }
    items = [];
  };
  for (const line of entry.split('\n')) {
    if (line.startsWith('- ')) items.push(line.slice(2));
    else {
      flush();
      if (line) parts.push(`<p>${linkifyGlossaryTerms(line)}</p>`);
    }
  }
  flush();
  return parts.join('');
}

function renderTextBlock(block: Extract<LessonBlock, { type: 'text' }>) {
  const section = document.createElement('section');
  section.className = 'lesson-block lesson-text';
  section.innerHTML = `<h2>${escapeHtml(block.heading)}</h2>${block.body.map(renderBodyEntry).join('')}`;
  return section;
}

function renderExampleBlock(block: Extract<LessonBlock, { type: 'example' }>) {
  const section = document.createElement('section');
  section.className = 'lesson-block lesson-example';
  section.innerHTML = `
    <h3>${escapeHtml(block.heading)}</h3>
    <p class="lesson-example-prompt">${escapeHtml(block.prompt)}</p>
    <ol>${block.steps.map((step: string) => `<li>${linkifyGlossaryTerms(step)}</li>`).join('')}</ol>
    <p class="lesson-example-answer">Answer: ${escapeHtml(block.answerDisplay)}</p>`;
  return section;
}

function renderCheckpointBlock(lesson: Lesson, block: Extract<LessonBlock, { type: 'checkpoint' }>, blockIndex: number, onCorrect: () => void) {
  const section = document.createElement('section');
  section.className = 'lesson-block lesson-checkpoint card';
  section.innerHTML = `
    <p class="lesson-checkpoint-intro">${escapeHtml(block.intro)}</p>
    <p class="checkpoint-prompt" style="font-size: 1.1rem"></p>
    <div class="checkpoint-grid-container coordinate-plane-grid" hidden></div>
    <form class="checkpoint-form">
      <div class="field-row checkpoint-answer-row">
        <label>Your Answer</label>
        <input type="text" class="checkpoint-input" autocomplete="off" />
      </div>
      <button type="submit" class="btn">Check Answer</button>
    </form>
    <div class="feedback checkpoint-feedback" hidden></div>
    <button type="button" class="btn secondary checkpoint-explain-btn" hidden>Show Me How</button>
    <div class="checkpoint-explanation" hidden></div>
    <button type="button" class="btn secondary checkpoint-retry-btn" hidden>Try Another</button>`;

  const generatorModule = getById(lesson.generatorId);
  const promptEl = section.querySelector<HTMLElement>('.checkpoint-prompt')!;
  const gridContainer = section.querySelector<HTMLElement>('.checkpoint-grid-container')!;
  const form = section.querySelector<HTMLFormElement>('.checkpoint-form')!;
  const answerRow = section.querySelector<HTMLElement>('.checkpoint-answer-row')!;
  const input = section.querySelector<HTMLInputElement>('.checkpoint-input')!;
  const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const feedbackEl = section.querySelector<HTMLElement>('.checkpoint-feedback')!;
  const explainBtn = section.querySelector<HTMLButtonElement>('.checkpoint-explain-btn')!;
  const explanationEl = section.querySelector<HTMLElement>('.checkpoint-explanation')!;
  const retryBtn = section.querySelector<HTMLButtonElement>('.checkpoint-retry-btn')!;

  let currentProblem!: Problem;
  let placedMarker: { x: number; y: number } | null = null;

  function renderInteractiveGrid() {
    renderVisual(gridContainer, {
      size: CHECKPOINT_GRID_SIZE,
      ...currentProblem.visual!,
      interactive: true,
      marker: placedMarker,
      onPlace: (x: number, y: number) => {
        placedMarker = { x, y };
        submitBtn.disabled = false;
        renderInteractiveGrid();
      },
    });
  }

  function newProblem() {
    currentProblem = generatorModule!.generate({ difficulty: block.difficulty, rng: createRng(randomSeed()) });
    placedMarker = null;
    promptEl.innerHTML = linkifyGlossaryTerms(currentProblem.promptText);

    if (currentProblem.visual) {
      gridContainer.hidden = false;
      if (currentProblem.visual.interactive) {
        answerRow.hidden = true;
        submitBtn.disabled = true;
        renderInteractiveGrid();
      } else {
        answerRow.hidden = false;
        submitBtn.disabled = false;
        renderVisual(gridContainer, { size: CHECKPOINT_GRID_SIZE, ...currentProblem.visual });
      }
    } else {
      gridContainer.hidden = true;
      answerRow.hidden = false;
      submitBtn.disabled = false;
    }

    input.value = '';
    input.disabled = false;
    submitBtn.hidden = false;
    feedbackEl.hidden = true;
    feedbackEl.className = 'feedback checkpoint-feedback';
    explainBtn.hidden = true;
    explanationEl.hidden = true;
    explanationEl.innerHTML = '';
    retryBtn.hidden = true;
    if (!currentProblem.visual || !currentProblem.visual.interactive) input.focus({ preventScroll: true });
  }

  form.addEventListener('submit', (event: Event) => {
    event.preventDefault();
    const isInteractive = currentProblem.visual && currentProblem.visual.interactive;
    const userInput = isInteractive ? (placedMarker ? `(${placedMarker.x}, ${placedMarker.y})` : '') : input.value.trim();
    if (!userInput) return;
    const isCorrect = currentProblem.checkAnswer(userInput);
    if (isCorrect) {
      recordCheckpointCorrect(requireActiveProfileId(), lesson.id, blockIndex);
      onCorrect();
    }

    if (isInteractive) {
      renderVisual(gridContainer, {
        size: CHECKPOINT_GRID_SIZE,
        ...currentProblem.visual!,
        interactive: false,
        marker: placedMarker,
        points: isCorrect ? [] : [{ x: currentProblem.meta.x, y: currentProblem.meta.y, label: 'Correct' }],
      });
    }

    feedbackEl.hidden = false;
    feedbackEl.classList.add(isCorrect ? 'correct' : 'incorrect');
    feedbackEl.textContent = isCorrect ? 'Correct! Nice work.' : `Not quite. The correct answer was: ${currentProblem.answerDisplay}`;
    if (isCorrect) playCorrectSound();
    else playIncorrectSound();
    animateFeedback(feedbackEl, isCorrect);
    input.disabled = true;
    submitBtn.hidden = true;
    explainBtn.hidden = false;
    retryBtn.hidden = false;
  });

  explainBtn.addEventListener('click', () => {
    if (typeof generatorModule!.explain !== 'function') return;
    const { strategy, workedSteps, finalAnswerDisplay } = generatorModule!.explain!(currentProblem.meta)!;
    explanationEl.innerHTML = `
      <p><strong>Steps to solve:</strong></p>
      <ol>${strategy.map((s) => `<li>${linkifyGlossaryTerms(s)}</li>`).join('')}</ol>
      <p><strong>Worked solution:</strong></p>
      <ol>${workedSteps.map((s) => `<li>${linkifyGlossaryTerms(s)}</li>`).join('')}</ol>
      <p class="feedback correct">Final answer: ${escapeHtml(finalAnswerDisplay)}</p>`;
    explanationEl.hidden = false;
    explainBtn.hidden = true;
  });

  retryBtn.addEventListener('click', newProblem);

  newProblem();
  return section;
}

function renderSimulationBlock(simulation: LessonSimulation) {
  const section = document.createElement('section');
  section.className = 'lesson-block lesson-simulation card screen-only';
  section.innerHTML = `<h2>Try It: ${escapeHtml(simulation.heading)}</h2><p>${escapeHtml(simulation.caption)}</p><div class="gs-mount"></div>`;
  const mount = section.querySelector<HTMLElement>('.gs-mount')!;
  if (simulation.kind === 'graph') mountGraphSandbox(mount, simulation.config);
  else if (simulation.kind === 'automaton') mountAutomatonStepper(mount, simulation.config);
  else if (simulation.kind === 'modular') mountModularExplorer(mount, simulation.config);
  else if (simulation.kind === 'circuit') mountCircuitExplorer(mount, simulation.config);
  else if (simulation.kind === 'flow') mountFlowExplorer(mount, simulation.config);
  return section;
}

function renderLesson(lesson: Lesson) {
  els.backLink.href = `learn-topic.html?grade=${encodeURIComponent(lesson.grade)}&topic=${encodeURIComponent(lesson.topic)}`;
  els.title.textContent = lesson.title;
  els.summary.textContent = lesson.summary;
  document.title = `Math Magic — ${lesson.title}`;

  // A lesson has no single "finished" moment the way a quiz does (checkpoints
  // are interspersed with text/examples, and can be retried until correct),
  // so the celebration image appears in the closing CTA once every checkpoint
  // in the lesson has been answered correctly at least once this session.
  const checkpointCount = lesson.blocks.filter((b) => b.type === 'checkpoint').length;
  const correctlyAnswered = new Set();

  const cta = document.createElement('section');
  cta.className = 'lesson-block lesson-cta';
  cta.innerHTML = `
    <img class="celebration-image" alt="" hidden />
    <h2>Ready to practice more?</h2>
    <p class="progress-text">Keep going with a full ${escapeHtml(topicLabel(lesson.topic))} quiz.</p>
    <a class="btn" href="quiz.html?grade=${encodeURIComponent(lesson.grade)}&topic=${encodeURIComponent(lesson.topic)}">Practice This Topic</a>`;
  const ctaCelebrationImage = cta.querySelector<HTMLImageElement>('.celebration-image')!;

  function maybeCelebrate(blockIndex: number) {
    correctlyAnswered.add(blockIndex);
    if (ctaCelebrationImage.hidden && correctlyAnswered.size >= checkpointCount) {
      showCelebration(ctaCelebrationImage, pickGoodCelebration());
    }
  }

  lesson.blocks.forEach((block, blockIndex) => {
    let el;
    if (block.type === 'text') el = renderTextBlock(block);
    else if (block.type === 'example') el = renderExampleBlock(block);
    else if (block.type === 'checkpoint') el = renderCheckpointBlock(lesson, block, blockIndex, () => maybeCelebrate(blockIndex));
    else return;
    els.blocksContainer.appendChild(el);
    if (lesson.simulation && blockIndex === (lesson.simulation.after ?? 0)) els.blocksContainer.appendChild(renderSimulationBlock(lesson.simulation));
  });

  els.blocksContainer.appendChild(cta);
}

function showNotFound() {
  els.blocksContainer.hidden = true;
  els.summary.hidden = true;
  els.notFound.hidden = false;
  els.printBtn.hidden = true;
}

export function init() {
  cacheElements();
  renderNav('learn.html');
  els.printBtn.addEventListener('click', () => window.print());

  const params = new URLSearchParams(window.location.search);
  const lesson = getLessonById(params.get('id')!);
  if (!lesson) {
    showNotFound();
    return;
  }
  renderLesson(lesson);
}
