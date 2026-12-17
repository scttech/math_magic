// Dispatches a problem's `visual` field to the right chart renderer. Views
// (quizView, worksheetView) call this instead of talking to individual chart
// modules directly, so adding a new visual type later means one new case
// here, not a change everywhere a chart gets mounted.
import type { Visual } from '../core/problemGenerator.ts';
import { renderCoordinatePlane } from './coordinatePlane.ts';
import { renderDotPlot, renderHistogram, renderBoxPlot } from './dataPlots.ts';
import { renderNumberLine } from './numberLine.ts';

// Each renderer takes its own config shape; `visual.type` picks which one gets the (matching) visual.
const RENDERERS: Record<string, (containerEl: HTMLElement, config: never) => unknown> = {
  coordinatePlane: renderCoordinatePlane,
  dotPlot: renderDotPlot,
  histogram: renderHistogram,
  boxPlot: renderBoxPlot,
  numberLine: renderNumberLine,
};

export function renderVisual(containerEl: HTMLElement, visual: Visual) {
  const renderer = RENDERERS[visual.type] || renderCoordinatePlane;
  return renderer(containerEl, visual as never);
}
