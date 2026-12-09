import * as d3 from 'd3';

export type Svg = d3.Selection<SVGSVGElement, unknown, null, undefined>;

/** Returns the child matching `selector`, creating it on first render so later renders can transition it. */
export function ensure<P extends d3.BaseType, K extends keyof SVGElementTagNameMap>(
  parent: d3.Selection<P, unknown, null, undefined>,
  tag: K,
  className: string,
) {
  const existing = parent.select<SVGElementTagNameMap[K]>(`:scope > ${tag}.${className}`);
  if (!existing.empty()) return existing as unknown as d3.Selection<SVGElementTagNameMap[K], unknown, null, undefined>;
  return parent.append(tag).attr('class', className) as unknown as d3.Selection<SVGElementTagNameMap[K], unknown, null, undefined>;
}

/** Soft, colored drop shadow: lifts marks off the card without a hard grey edge. */
export function ensureShadow(svg: Svg, id: string, { blur = 3, dy = 2, opacity = 0.22 } = {}) {
  const defs = ensure(svg, 'defs', 'defs');
  if (!defs.select(`#${id}`).empty()) return;
  defs
    .append('filter')
    .attr('id', id)
    .attr('x', '-50%')
    .attr('y', '-50%')
    .attr('width', '200%')
    .attr('height', '200%')
    .append('feDropShadow')
    .attr('dx', 0)
    .attr('dy', dy)
    .attr('stdDeviation', blur)
    .attr('flood-color', '#17304f')
    .attr('flood-opacity', opacity);
}

/** Diagonal stripes in `color` over a lighter shade: the male segments, matching maleStripeCss. */
export function ensureStripes(svg: Svg, id: string, color: string, shade: string, size = 4) {
  const defs = ensure(svg, 'defs', 'defs');
  if (!defs.select(`#${id}`).empty()) return;
  const pattern = defs
    .append('pattern')
    .attr('id', id)
    .attr('width', size)
    .attr('height', size)
    .attr('patternUnits', 'userSpaceOnUse')
    .attr('patternTransform', 'rotate(45)');
  pattern.append('rect').attr('width', size).attr('height', size).style('fill', shade);
  pattern.append('rect').attr('width', size * 0.38).attr('height', size).style('fill', color);
}

/** Vertical fade from `color` at `top` opacity to transparent: area fills. */
export function ensureFade(svg: Svg, id: string, color: string, top = 0.5, bottom = 0.02) {
  const defs = ensure(svg, 'defs', 'defs');
  if (!defs.select(`#${id}`).empty()) return;
  const gradient = defs.append('linearGradient').attr('id', id).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
  gradient.append('stop').attr('offset', '0%').style('stop-color', color).style('stop-opacity', top);
  gradient.append('stop').attr('offset', '100%').style('stop-color', color).style('stop-opacity', bottom);
}

/**
 * True on the first draw of this svg, when marks should play their entrance instead of an update.
 * A redraw within ENTRANCE_WINDOW still counts, so StrictMode's double effect run keeps the entrance.
 */
const ENTRANCE_WINDOW = 100;
export function isEntrance(svg: Svg) {
  const now = performance.now();
  const stamp = Number(svg.attr('data-drawn-at'));
  if (!stamp) {
    svg.attr('data-drawn-at', now);
    return true;
  }
  return now - stamp < ENTRANCE_WINDOW;
}
