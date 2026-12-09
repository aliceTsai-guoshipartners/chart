import * as d3 from 'd3';
import { useEffect, useId, useRef, useState } from 'react';

import {
  FLAVOR_SERIES,
  HEATMAP_DATA,
  HEATMAP_FULL_RANGE,
  HEATMAP_FUNCTIONS,
  HEATMAP_MAX,
  HEATMAP_MIN_STRENGTH,
  HEATMAP_RANKING,
  heatmapCellLabel,
  heatmapStrength,
  isInHeatmapRange,
} from '@/chart-data';
import type { HeatmapCell, HeatmapRange } from '@/chart-data';
import { CROWN_COLOR, CROWN_PATH, DemoCard, HeatmapScopeNote, HeatmapSidePanel } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { cssToken, mixColor } from '@/lib/color';
import { d3Ease, D3_PRESETS } from '@/d3/presets';
import { ensure, ensureShadow, isEntrance } from '@/d3/svg';
import { ChartTooltip, entranceTiming, motion, svgId, useElementWidth, useSvgNode } from '@/viz-ui';
import type { TooltipState } from '@/viz-ui';

const LEFT = 84;
const TOP = 34;
const MAX_CELL = 76;
const OFF_RADIUS = 3;
const TOP_CELL = HEATMAP_RANKING[0]!;
const LEGEND_W = 280;
const LEGEND_H = 12;

const fillFor = (share: number) => mixColor(cssToken('--heatmap-high'), cssToken('--heatmap-low'), heatmapStrength(share) / 100);
const onDark = (share: number) => heatmapStrength(share) > 55;

export function HeatmapBubbleCard() {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const [preset, animations] = useAnimationPreset(D3_PRESETS);
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [selected, setSelected] = useState<HeatmapCell>(TOP_CELL);
  const [range, setRange] = useState<HeatmapRange>(HEATMAP_FULL_RANGE);
  const [tip, setTip] = useState<TooltipState>(null);

  useEffect(() => {
    if (!svgNode || !width) return;
    const cell = Math.min(MAX_CELL, (width - LEFT) / HEATMAP_FUNCTIONS.length);
    const maxR = cell * 0.46;
    const radius = d3.scaleSqrt([0, HEATMAP_MAX], [0, maxR]);
    const height = TOP + cell * FLAVOR_SERIES.length + 4;
    const svg = d3.select(svgNode).attr('width', width).attr('height', height);
    const shadow = svgId(reactId, 'shadow');
    ensureShadow(svg, shadow, { blur: 2.5, dy: 1.5, opacity: 0.25 });
    const isFirst = isEntrance(svg);
    const timing = entranceTiming(preset);
    const cx = (column: number) => LEFT + column * cell + cell / 2;
    const cy = (row: number) => TOP + row * cell + cell / 2;

    // Crosshair bands sit under the bubbles and light up the hovered row and column.
    const bands = ensure(svg, 'g', 'bands');
    const rowBand = ensure(bands, 'rect', 'row-band').attr('x', 0).attr('width', LEFT + cell * HEATMAP_FUNCTIONS.length).attr('height', cell).attr('rx', 10).style('fill', 'var(--chart-hover)').style('opacity', 0);
    const columnBand = ensure(bands, 'rect', 'column-band').attr('y', 0).attr('width', cell).attr('height', height).attr('rx', 10).style('fill', 'var(--chart-hover)').style('opacity', 0);

    const columnLabels = ensure(svg, 'g', 'columns')
      .selectAll<SVGTextElement, string>('text')
      .data(HEATMAP_FUNCTIONS)
      .join('text')
      .attr('x', (_, i) => cx(i))
      .attr('y', 14)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .text((d) => d);
    const rowLabels = ensure(svg, 'g', 'rows')
      .selectAll<SVGTextElement, (typeof FLAVOR_SERIES)[number]>('text')
      .data(FLAVOR_SERIES)
      .join('text')
      .attr('x', LEFT - 10)
      .attr('y', (_, i) => cy(i))
      .attr('dy', '0.35em')
      .attr('text-anchor', 'end')
      .style('font-size', '12px')
      .text((d) => d.label);
    const paintLabels = (row: number | null, column: number | null) => {
      columnLabels.style('fill', (_, i) => (i === column ? 'var(--ink)' : 'var(--ink-muted)')).style('font-weight', (_, i) => (i === column ? 700 : 400));
      rowLabels.style('fill', (_, i) => (i === row ? 'var(--ink)' : 'var(--ink-muted)')).style('font-weight', (_, i) => (i === row ? 700 : 400));
    };
    paintLabels(null, null);

    const bubbles = ensure(svg, 'g', 'bubbles')
      .selectAll<SVGGElement, HeatmapCell>('g.bubble')
      .data(HEATMAP_DATA, (d) => `${d.row}-${d.column}`)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'bubble').attr('tabindex', 0).attr('role', 'button').style('cursor', 'pointer').style('outline', 'none');
        g.append('circle').attr('class', 'ring').style('fill', 'none').style('stroke', 'var(--ink)').attr('stroke-width', 2);
        g.append('circle').attr('class', 'dot').attr('r', 0);
        g.append('text').attr('class', 'value').attr('text-anchor', 'middle').attr('dy', '0.35em').style('font-size', '11px').style('font-weight', 600).style('font-variant-numeric', 'tabular-nums').style('pointer-events', 'none');
        g.append('rect').attr('class', 'hit').style('fill', 'transparent');
        return g;
      });

    bubbles
      .attr('transform', (d) => `translate(${cx(d.column)},${cy(d.row)})`)
      .attr('aria-pressed', (d) => String(d === selected))
      .attr('aria-label', (d) => `${heatmapCellLabel(d)}：${d.share}%，第 ${d.rank} 名`);
    bubbles.select('.hit').attr('x', -cell / 2).attr('y', -cell / 2).attr('width', cell).attr('height', cell);

    bubbles.each(function (d) {
      const g = d3.select(this);
      const inRange = isInHeatmapRange(d.share, range);
      const r = inRange ? Math.max(radius(d.share), OFF_RADIUS + 1) : OFF_RADIUS;
      // Entrance: a ripple spreading out from the #1 combination.
      const distance = Math.hypot(d.row - TOP_CELL.row, d.column - TOP_CELL.column);
      g.select('.dot')
        .attr('filter', inRange ? `url(#${shadow})` : null)
        .transition('size')
        .delay(isFirst ? timing.delay(distance * 85) : 0)
        .duration(isFirst ? timing.duration(700) : motion(380))
        .ease(isFirst ? d3Ease(preset, d3.easeBackOut.overshoot(1.8)) : d3.easeCubicInOut)
        .attr('r', r)
        .style('fill', inRange ? fillFor(d.share) : 'var(--heatmap-off)')
        .style('stroke', inRange ? 'none' : 'var(--grid)');
      g.select('.value')
        .text(d.share.toFixed(1))
        .style('fill', onDark(d.share) ? 'var(--heatmap-ink-on-dark)' : 'var(--ink)')
        .transition('size')
        .delay(isFirst ? timing.delay(distance * 85) + timing.duration(350) : 0)
        .duration(motion(300))
        .style('opacity', inRange && r >= 13 ? 1 : 0);
      g.select('.ring')
        .transition('select')
        .duration(motion(250))
        .attr('r', r + 4)
        .style('opacity', d === selected ? 1 : 0);
    });

    // Crown above the overall #1, reusing the shared crown path.
    const crownScale = 14 / 24;
    ensure(svg, 'path', 'crown')
      .attr('d', CROWN_PATH)
      .style('fill', CROWN_COLOR)
      .style('stroke', 'var(--card)')
      .attr('stroke-width', 1.5)
      .attr('transform', `translate(${cx(TOP_CELL.column) + maxR * 0.55},${cy(TOP_CELL.row) - maxR - 6}) scale(${crownScale})`)
      .style('pointer-events', 'none')
      .raise();

    bubbles
      .on('mouseenter', (_, d) => {
        rowBand.attr('y', cy(d.row) - cell / 2).transition('band').duration(motion(160)).style('opacity', 1);
        columnBand.attr('x', cx(d.column) - cell / 2).transition('band').duration(motion(160)).style('opacity', 1);
        paintLabels(d.row, d.column);
        bubbles.transition('dim').duration(motion(160)).style('opacity', (other) => (other.row === d.row || other.column === d.column ? 1 : 0.35));
        setTip({ x: cx(d.column), y: cy(d.row) - cell / 2 + 4, title: heatmapCellLabel(d), rows: [{ label: '銷售佔比', value: `${d.share.toFixed(1)}%` }, { label: '整體排名', value: `第 ${d.rank} 名` }] });
      })
      .on('mouseleave', () => {
        rowBand.transition('band').duration(motion(200)).style('opacity', 0);
        columnBand.transition('band').duration(motion(200)).style('opacity', 0);
        paintLabels(null, null);
        bubbles.transition('dim').duration(motion(200)).style('opacity', 1);
        setTip(null);
      })
      .on('click', (_, d) => setSelected(d))
      .on('keydown', (event: KeyboardEvent, d) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        setSelected(d);
      });
  }, [width, range, selected, reactId, svgNode, preset]);

  return (
    <DemoCard
      animations={animations}
      title="香味 × 功能銷售組合熱力圖"
      source="2026/07/01–09/30"
    >
      <RangeBrush
        range={range}
        onChange={setRange}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div
          ref={wrapRef}
          className="relative"
        >
          <svg
            ref={svgRef}
            role="group"
            aria-label="香味與功能組合的銷售佔比，圓的面積代表佔比"
            className="block overflow-visible"
          />
          <ChartTooltip tip={tip} />
          <HeatmapScopeNote />
        </div>
        <HeatmapSidePanel
          selected={selected}
          onSelect={setSelected}
        />
      </div>
    </DemoCard>
  );
}

/**
 * The color legend is the filter: drag across the gradient to keep a share range. Bubbles outside
 * the range collapse to dots instead of only turning grey, so the remaining pattern stands out.
 * It starts with no selection (the full range), so the first drag draws a range instead of moving one.
 */
function RangeBrush({ range, onChange }: { range: HeatmapRange; onChange: (range: HeatmapRange) => void }) {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!svgNode) return;
    const svg = d3.select(svgNode);
    const x = d3.scaleLinear([0, HEATMAP_MAX], [8, LEGEND_W - 8]);
    const gradient = svgId(reactId, 'legend');
    const defs = ensure(svg, 'defs', 'defs');
    const stops = defs.append('linearGradient').attr('id', gradient);
    stops.append('stop').attr('offset', '0%').style('stop-color', mixColor(cssToken('--heatmap-high'), cssToken('--heatmap-low'), HEATMAP_MIN_STRENGTH / 100));
    stops.append('stop').attr('offset', '100%').style('stop-color', cssToken('--heatmap-high'));
    svg.append('rect').attr('x', x(0)).attr('y', 6).attr('width', x(HEATMAP_MAX) - x(0)).attr('height', LEGEND_H).attr('rx', LEGEND_H / 2).style('fill', `url(#${gradient})`);
    svg
      .append('g')
      .attr('transform', `translate(0,${LEGEND_H + 10})`)
      .call(d3.axisBottom(x).ticks(5).tickFormat((v) => `${v}%`).tickSize(3))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('text').style('fill', 'var(--ink-muted)').style('font-size', '10px'))
      .call((g) => g.selectAll('line').style('stroke', 'var(--grid)'));

    const brush = d3
      .brushX()
      .extent([
        [x(0), 2],
        [x(HEATMAP_MAX), LEGEND_H + 10],
      ])
      .on('brush end', (event: d3.D3BrushEvent<unknown>) => {
        if (!event.sourceEvent) return;
        const selection = event.selection as [number, number] | null;
        if (!selection) {
          onChangeRef.current(HEATMAP_FULL_RANGE);
          return;
        }
        const round = (v: number) => Math.round(x.invert(v) * 10) / 10;
        onChangeRef.current([round(selection[0]), round(selection[1])]);
      });
    const brushGroup = svg.append('g').attr('class', 'brush').call(brush);
    brushGroup.select('.selection').style('fill', 'none').style('stroke', 'var(--ink)').attr('stroke-width', 1.5).attr('rx', 6);
    brushGroup.selectAll('.handle').style('fill', 'var(--card)').style('stroke', 'var(--ink)').attr('stroke-width', 1.5).attr('rx', 3);
    return () => {
      svg.selectAll('*').remove();
    };
  }, [svgNode, reactId]);

  const [low, high] = range;
  return (
    <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-1">
      <div>
        <p className="text-sm">
          銷售佔比範圍{' '}
          <span className="font-semibold tabular-nums">
            {low.toFixed(1)}% – {high.toFixed(1)}%
          </span>
        </p>
        <p className="text-xs text-muted-foreground">在色階上拖曳框選，範圍外的組合會縮成小點；點一下色階取消</p>
      </div>
      <svg
        ref={svgRef}
        width={LEGEND_W}
        height={LEGEND_H + 28}
        role="img"
        aria-label={`色階與佔比範圍：${low.toFixed(1)}% 到 ${high.toFixed(1)}%`}
        className="block overflow-visible"
      />
    </div>
  );
}
