// A small coordinate-plane grid, rendered with d3. Used two ways: read-only (plot given points/a polygon/a
// distance segment for the student to read) and interactive (student clicks
// to place a point, snapped to the nearest grid line). The exact same
// function renders into the Quiz view, the Worksheet Builder's on-screen
// preview, and the printed worksheet — it just mounts an SVG into whatever
// container element it's given.
//
// `scale` lets one grid square represent something other than 1 unit (e.g.
// 0.25), used by grade 6's hard-difficulty distance/area problems. The grid
// keeps the same number of squares (still controlled by `range`); only the
// axis labels and the real-world x/y values change — `points`/`polygon`/
// `segment`/`marker` are always given in real (already-scaled) units, same
// as the plain integer case where scale defaults to 1.
import * as d3 from 'd3';
import { CHART_COLORS } from './chartTheme.ts';

const POINT_RADIUS = 6;

/** Rounds to 6 decimals to clear binary-float noise (e.g. 0.1*3), without losing any real precision our scale set ever needs. */
function cleanFloat(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

/**
 * @param {HTMLElement} containerEl
 * @param {object} config
 * @param {number} [config.range=10] - grid spans [-range, range] squares on both axes (or [0, range] if quadrant1 is set)
 * @param {number} [config.scale=1] - real-world value of one grid square
 * @param {boolean} [config.quadrant1=false] - restrict the grid to the first quadrant only, for grade 5
 * @param {number} [config.size=280] - pixel width/height (square)
 * @param {{x:number,y:number,label?:string}[]} [config.points] - in real (scaled) units
 * @param {{x:number,y:number,label?:string}[]} [config.polygon] - connected in order and closed; drawn instead of `points`
 * @param {[{x,y},{x,y}]} [config.segment] - dashed line between two points
 * @param {boolean} [config.interactive] - if true, clicking the grid calls onPlace(x, y)
 * @param {{x:number,y:number}|null} [config.marker] - the currently-placed point, in interactive mode
 * @param {(x:number, y:number) => void} [config.onPlace]
 */
export interface PlanePoint { x: number; y: number; label?: string }

export interface CoordinatePlaneConfig {
  range?: number;
  scale?: number;
  quadrant1?: boolean;
  size?: number;
  points?: PlanePoint[];
  polygon?: PlanePoint[] | null;
  segment?: [PlanePoint, PlanePoint] | null;
  interactive?: boolean;
  marker?: PlanePoint | null;
  onPlace?: ((x: number, y: number) => void) | null;
}

export function renderCoordinatePlane(containerEl: HTMLElement, config: CoordinatePlaneConfig) {
  containerEl.innerHTML = '';
  const { range = 10, scale = 1, quadrant1 = false, size = 280, points = [], polygon = null, segment = null, interactive = false, marker = null, onPlace = null } = config;
  const minVal = quadrant1 ? 0 : -range;

  const margin = 22;
  const plotSize = size - margin * 2;
  const scaleX = d3.scaleLinear().domain([minVal * scale, range * scale]).range([margin, margin + plotSize]);
  const scaleY = d3.scaleLinear().domain([minVal * scale, range * scale]).range([margin + plotSize, margin]);

  const svg = d3
    .create('svg')
    .attr('viewBox', `0 0 ${size} ${size}`)
    .attr('width', size)
    .attr('height', size)
    .attr('role', 'img')
    .attr('aria-label', 'Coordinate plane grid')
    .style('print-color-adjust', 'exact')
    .style('-webkit-print-color-adjust', 'exact');

  const ticks = d3.range(minVal, range + 1);

  svg
    .append('g')
    .selectAll('line')
    .data(ticks)
    .join('line')
    .attr('x1', (d) => scaleX(d * scale))
    .attr('x2', (d) => scaleX(d * scale))
    .attr('y1', margin)
    .attr('y2', margin + plotSize)
    .attr('stroke', CHART_COLORS.gridline)
    .attr('stroke-width', (d) => (d === 0 ? 0 : 1));

  svg
    .append('g')
    .selectAll('line')
    .data(ticks)
    .join('line')
    .attr('y1', (d) => scaleY(d * scale))
    .attr('y2', (d) => scaleY(d * scale))
    .attr('x1', margin)
    .attr('x2', margin + plotSize)
    .attr('stroke', CHART_COLORS.gridline)
    .attr('stroke-width', (d) => (d === 0 ? 0 : 1));

  // Axes through the origin.
  svg
    .append('line')
    .attr('x1', margin)
    .attr('x2', margin + plotSize)
    .attr('y1', scaleY(0))
    .attr('y2', scaleY(0))
    .attr('stroke', CHART_COLORS.textSecondary)
    .attr('stroke-width', 1.5);
  svg
    .append('line')
    .attr('y1', margin)
    .attr('y2', margin + plotSize)
    .attr('x1', scaleX(0))
    .attr('x2', scaleX(0))
    .attr('stroke', CHART_COLORS.textSecondary)
    .attr('stroke-width', 1.5);

  // Tick labels, spaced out for larger ranges so they don't collide.
  const labelStep = range <= 6 ? 1 : range <= 12 ? 2 : 5;
  const labelTicks = ticks.filter((d) => d !== 0 && d % labelStep === 0);
  const labelText = (d: number) => cleanFloat(d * scale);
  svg
    .append('g')
    .selectAll('text')
    .data(labelTicks)
    .join('text')
    .attr('x', (d) => scaleX(d * scale))
    .attr('y', scaleY(0) + 12)
    .attr('text-anchor', 'middle')
    .attr('font-size', 9)
    .attr('fill', CHART_COLORS.textMuted)
    .text(labelText);
  svg
    .append('g')
    .selectAll('text')
    .data(labelTicks)
    .join('text')
    .attr('y', (d) => scaleY(d * scale) + 3)
    .attr('x', scaleX(0) - 6)
    .attr('text-anchor', 'end')
    .attr('font-size', 9)
    .attr('fill', CHART_COLORS.textMuted)
    .text(labelText);

  if (polygon && polygon.length > 1) {
    const lineGen = d3
      .line<PlanePoint>()
      .x((p) => scaleX(p.x))
      .y((p) => scaleY(p.y));
    svg
      .append('path')
      .attr('d', lineGen([...polygon, polygon[0]]))
      .attr('fill', 'none')
      .attr('stroke', CHART_COLORS.line)
      .attr('stroke-width', 2);
  }

  if (segment) {
    const [a, b] = segment;
    svg
      .append('line')
      .attr('x1', scaleX(a.x))
      .attr('y1', scaleY(a.y))
      .attr('x2', scaleX(b.x))
      .attr('y2', scaleY(b.y))
      .attr('stroke', CHART_COLORS.line)
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '4,3');
  }

  const shownPoints = polygon || points;
  const pointsGroup = svg.append('g');
  pointsGroup
    .selectAll('circle')
    .data(shownPoints)
    .join('circle')
    .attr('cx', (p) => scaleX(p.x))
    .attr('cy', (p) => scaleY(p.y))
    .attr('r', POINT_RADIUS)
    .attr('fill', CHART_COLORS.line)
    .attr('stroke', '#fff')
    .attr('stroke-width', 1.5);
  // Flip the label to the other side of its point when it would otherwise run
  // past the grid's edge — labels like "Answer" are wide enough that this
  // matters near the right edge in particular.
  const LABEL_EDGE_BUFFER = 50;
  pointsGroup
    .selectAll('text')
    .data(shownPoints.filter((p) => p.label))
    .join('text')
    .attr('x', (p) => (scaleX(p.x) > margin + plotSize - LABEL_EDGE_BUFFER ? scaleX(p.x) - 8 : scaleX(p.x) + 8))
    .attr('y', (p) => (scaleY(p.y) < margin + 12 ? scaleY(p.y) + 16 : scaleY(p.y) - 8))
    .attr('text-anchor', (p) => (scaleX(p.x) > margin + plotSize - LABEL_EDGE_BUFFER ? 'end' : 'start'))
    .attr('font-size', 12)
    .attr('font-weight', 700)
    .attr('fill', CHART_COLORS.textPrimary)
    .text((p) => p.label ?? '');

  if (interactive) {
    svg
      .append('rect')
      .attr('x', margin)
      .attr('y', margin)
      .attr('width', plotSize)
      .attr('height', plotSize)
      .attr('fill', 'transparent')
      .attr('cursor', 'crosshair')
      .attr('role', 'application')
      .attr('tabindex', 0)
      .attr('aria-label', 'Click to plot a point on the grid')
      .on('click', (event) => {
        const [px, py] = d3.pointer(event);
        const snap = (v: number) => cleanFloat(Math.round(v / scale) * scale);
        const x = Math.max(minVal * scale, Math.min(range * scale, snap(scaleX.invert(px))));
        const y = Math.max(minVal * scale, Math.min(range * scale, snap(scaleY.invert(py))));
        if (onPlace) onPlace(x, y);
      });
  }

  if (marker) {
    svg
      .append('circle')
      .attr('cx', scaleX(marker.x))
      .attr('cy', scaleY(marker.y))
      .attr('r', POINT_RADIUS + 2)
      .attr('fill', 'none')
      .attr('stroke', CHART_COLORS.status.good)
      .attr('stroke-width', 2.5);
    svg.append('circle').attr('cx', scaleX(marker.x)).attr('cy', scaleY(marker.y)).attr('r', 2).attr('fill', CHART_COLORS.status.good);
  }

  containerEl.appendChild(svg.node()!);
  return svg.node()!;
}
