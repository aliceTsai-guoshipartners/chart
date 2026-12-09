import * as d3 from 'd3';
import { useEffect, useId, useState } from 'react';

import { BRAND_SALES_METRIC, BRAND_SALES_PERIOD, BRAND_SALES_SHARE } from '@/chart-data';
import { BrandShareLegend, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { d3Ease, D3_PRESETS } from '@/d3/presets';
import { ensure, isEntrance } from '@/d3/svg';
import { entranceTiming, motion, svgId, useSvgNode } from '@/viz-ui';

const GRID = 10;
const CELL = 21;
const GAP = 4;
const SIZE = GRID * (CELL + GAP) - GAP;

/** One square per percentage point; a square straddling two brands is split by their fractions. */
const BOUNDS = BRAND_SALES_SHARE.reduce<Array<{ start: number; end: number }>>((acc, brand) => {
  const start = acc.at(-1)?.end ?? 0;
  return [...acc, { start, end: start + brand.share }];
}, []);
type Piece = { brand: number; from: number; to: number };
const CELLS = d3.range(GRID * GRID).map((i) => ({
  i,
  // Fill column by column from the bottom-left, like stacking units.
  col: Math.floor(i / GRID),
  row: GRID - 1 - (i % GRID),
  pieces: BOUNDS.flatMap(({ start, end }, brand): Piece[] => {
    const from = Math.max(i, start);
    const to = Math.min(i + 1, end);
    return to > from ? [{ brand, from: from - i, to: to - i }] : [];
  }),
}));
type Cell = (typeof CELLS)[number];

export function BrandWaffleCard() {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const [preset, animations] = useAnimationPreset(D3_PRESETS);
  const [selected, setSelected] = useState(0);
  const brand = BRAND_SALES_SHARE[selected]!;

  useEffect(() => {
    if (!svgNode) return;
    const svg = d3.select(svgNode);
    const isFirst = isEntrance(svg);
    const timing = entranceTiming(preset);
    const clip = svgId(reactId, 'cell');
    const defs = ensure(svg, 'defs', 'defs');
    if (defs.select(`#${clip}`).empty()) {
      defs.append('clipPath').attr('id', clip).attr('clipPathUnits', 'objectBoundingBox').append('rect').attr('width', 1).attr('height', 1).attr('rx', 0.28);
    }

    const cells = ensure(svg, 'g', 'cells')
      .selectAll<SVGGElement, Cell>('g.cell')
      .data(CELLS, (d) => d.i)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'cell');
        // `pop` scales around the cell center; `body` shifts the square so that center is the origin.
        const body = g
          .append('g')
          .attr('class', 'pop')
          .append('g')
          .attr('class', 'body')
          .attr('transform', `translate(${-CELL / 2},${-CELL / 2})`)
          .attr('clip-path', `url(#${clip})`);
        body.append('rect').attr('class', 'base').attr('width', CELL).attr('height', CELL).style('fill', 'var(--chart-track)');
        body
          .selectAll('rect.piece')
          .data((d) => d.pieces)
          .join('rect')
          .attr('class', 'piece')
          .attr('x', (p) => p.from * CELL)
          .attr('width', (p) => (p.to - p.from) * CELL)
          .attr('height', CELL)
          .style('fill', (p) => BRAND_SALES_SHARE[p.brand]!.fill);
        body.append('rect').attr('class', 'shine').attr('width', CELL).attr('height', CELL / 2).style('fill', 'white').style('opacity', 0.14);
        return g;
      });
    cells.attr('transform', (d) => `translate(${d.col * (CELL + GAP) + CELL / 2},${d.row * (CELL + GAP) + CELL / 2})`);

    // Entrance: squares pop in along the fill order, so the eye reads the stacking.
    if (isFirst) {
      cells
        .attr('opacity', 0)
        .transition('enter')
        .delay((d) => timing.delay(d.i * 9))
        .duration(timing.duration(420))
        .attr('opacity', 1);
      cells
        .select('.pop')
        .attr('transform', 'scale(0.2)')
        .transition('enter')
        .delay((d) => timing.delay(d.i * 9))
        .duration(timing.duration(420))
        .ease(d3Ease(preset, d3.easeBackOut.overshoot(2)))
        .attr('transform', 'scale(1)');
    }

    // Selection: other brands recede, and the selected brand's squares pulse in order.
    const inSelected = (d: Cell) => d.pieces.some((p) => p.brand === selected);
    cells
      .selectAll<SVGRectElement, Piece>('rect.piece')
      .transition('select')
      .duration(motion(300))
      .style('opacity', (p) => (p.brand === selected ? 1 : 0.18));
    const order = CELLS.filter(inSelected);
    cells
      .filter(inSelected)
      .select('.pop')
      .transition('pulse')
      .delay((d) => (isFirst ? timing.delay(900) + timing.duration(420) : 0) + motion(order.indexOf(d) * 10))
      .duration(motion(180))
      .ease(d3.easeQuadOut)
      .attr('transform', 'scale(1.18)')
      .transition()
      .duration(motion(260))
      .ease(d3.easeQuadInOut)
      .attr('transform', 'scale(1)');
  }, [selected, reactId, svgNode, preset]);

  return (
    <DemoCard
      animations={animations}
      title="品牌銷售佔比分佈"
      source={BRAND_SALES_PERIOD}
    >
      <div className="flex flex-wrap items-center gap-8">
        <svg
          ref={svgRef}
          width={SIZE}
          height={SIZE}
          role="img"
          aria-label={`${BRAND_SALES_METRIC}：${BRAND_SALES_SHARE.map((b) => `${b.label} ${b.share}%`).join('、')}，每格代表 1%`}
          className="block overflow-visible"
        />
        <div className="min-w-48 flex-1">
          <p className="text-xs text-muted-foreground">{BRAND_SALES_METRIC}</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span
              className="text-4xl font-bold tabular-nums"
              style={{ color: brand.fill }}
            >
              {brand.share.toFixed(1)}%
            </span>
            <span className="text-sm font-medium">{brand.label}</span>
          </p>
          <p className="mt-1 mb-4 min-h-8 text-xs text-muted-foreground">{brand.note ?? '每一格代表 1% 的品類金額。'}</p>
          <BrandShareLegend
            selected={selected}
            onSelect={setSelected}
          />
        </div>
      </div>
    </DemoCard>
  );
}
