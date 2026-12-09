import * as d3 from 'd3';
import { useEffect, useId, useState } from 'react';

import { FLAVOR_SERIES, FLAVOR_WEEKS } from '@/chart-data';
import { DemoCard, LegendToggle, useHiddenSet } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { resolveColor } from '@/lib/color';
import { d3Ease, D3_PRESETS } from '@/d3/presets';
import { ensure, ensureFade, isEntrance } from '@/d3/svg';
import { entranceTiming, motion, svgId, useElementWidth, useSvgNode } from '@/viz-ui';

type Series = (typeof FLAVOR_SERIES)[number];
type PathNode = SVGPathElement & { __values?: number[] };

const LEFT = 96;
const RIGHT = 92;
const ROW_GAP = 46;
const AMPLITUDE = 120;
/** The first ridge can reach the full amplitude, so the top padding has to hold all of it. */
const TOP = AMPLITUDE + 22;
const BOTTOM = 34;
const SHARE_MAX = 50;
const WEEKS = FLAVOR_WEEKS.length;

const valuesOf = (key: Series['key']) => FLAVOR_WEEKS.map((week) => week[key]);

export function FlavorRidgelineCard() {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const [preset, animations] = useAnimationPreset(D3_PRESETS);
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [hidden, toggle] = useHiddenSet();

  useEffect(() => {
    if (!svgNode || !width) return;
    const visible = FLAVOR_SERIES.filter((s) => !hidden.has(s.key));
    const rowsCount = Math.max(visible.length, 1);
    const height = TOP + (rowsCount - 1) * ROW_GAP + BOTTOM;
    const svg = d3.select(svgNode).attr('width', width).attr('height', height);
    const isFirst = isEntrance(svg);
    const timing = entranceTiming(preset);
    const x = d3.scaleLinear([0, WEEKS - 1], [LEFT, width - RIGHT]);
    const lift = d3.scaleLinear([0, SHARE_MAX], [0, AMPLITUDE]);
    const baseline = (key: Series['key']) => {
      const index = visible.findIndex((s) => s.key === key);
      return TOP + Math.max(index, 0) * ROW_GAP;
    };
    const area = (values: number[]) =>
      d3
        .area<number>()
        .x((_, i) => x(i))
        .y0(0)
        .y1((v) => -lift(v))
        .curve(d3.curveCatmullRom.alpha(0.5))(values) ?? '';
    const line = (values: number[]) =>
      d3
        .line<number>()
        .x((_, i) => x(i))
        .y((v) => -lift(v))
        .curve(d3.curveCatmullRom.alpha(0.5))(values) ?? '';
    const flat = new Array<number>(WEEKS).fill(0);

    const axis = ensure(svg, 'g', 'axis');
    axis
      .selectAll<SVGTextElement, (typeof FLAVOR_WEEKS)[number]>('text')
      .data(FLAVOR_WEEKS)
      .join('text')
      .attr('x', (_, i) => x(i))
      .attr('text-anchor', 'middle')
      .style('font-size', '11px')
      .style('fill', 'var(--ink-muted)')
      .text((d, i) => (i % 2 === 0 ? d.week : ''))
      .transition('axis')
      .duration(motion(isFirst ? 0 : 500))
      .attr('y', height - 10);

    const ridges = ensure(svg, 'g', 'ridges')
      .selectAll<SVGGElement, Series>('g.ridge')
      .data(visible, (s) => s.key)
      .join(
        (enter) => {
          const g = enter.append('g').attr('class', 'ridge').attr('transform', (s) => `translate(0,${baseline(s.key)})`).style('opacity', isFirst ? 1 : 0);
          g.append('path').attr('class', 'area');
          g.append('path').attr('class', 'line').style('fill', 'none').attr('stroke-width', 2).attr('stroke-linejoin', 'round');
          g.append('line').attr('class', 'base').style('stroke', 'var(--grid)');
          g.append('text').attr('class', 'label').attr('x', 0).attr('dy', '-0.3em').style('font-size', '13px').style('font-weight', 600);
          g.append('text').attr('class', 'last').attr('text-anchor', 'end').attr('dy', '-0.3em').style('font-size', '12px').style('font-variant-numeric', 'tabular-nums').style('fill', 'var(--ink)');
          g.append('text').attr('class', 'delta').attr('text-anchor', 'end').attr('dy', '1.1em').style('font-size', '10px').style('font-variant-numeric', 'tabular-nums');
          g.selectAll<SVGPathElement, unknown>('path').property('__values', flat);
          return g;
        },
        (update) => update,
        (exit) =>
          exit.call((g) =>
            g
              .transition('rows')
              .duration(motion(400))
              .style('opacity', 0)
              .tween('flatten', function () {
                const node = d3.select(this);
                const areaPath = node.select<PathNode>('.area');
                const linePath = node.select<PathNode>('.line');
                const from = areaPath.property('__values') as number[];
                const interpolate = d3.interpolateArray(from, flat);
                return (t) => {
                  const v = interpolate(t);
                  areaPath.attr('d', area(v));
                  linePath.attr('d', line(v));
                };
              })
              .remove(),
          ),
      );

    // Rows are drawn back to front, so the lower ridge overlaps the one above like a range of hills.
    ridges.order();
    ridges.each(function (s, rowIndex) {
      const g = d3.select(this);
      const values = valuesOf(s.key);
      const gradient = svgId(reactId, `fade-${s.key}`);
      ensureFade(svg, gradient, resolveColor(s.color), 0.55, 0.04);
      const dashed = 'dashed' in s && s.dashed;
      g.select('.area').style('fill', `url(#${gradient})`);
      g.select('.line').style('stroke', s.color).attr('stroke-dasharray', dashed ? '5 4' : null);
      g.select('.base').attr('x1', LEFT).attr('x2', width - RIGHT);
      g.select('.label').text(s.label).style('fill', s.color);
      const last = values[WEEKS - 1]!;
      const delta = last - values[0]!;
      g.select('.last').attr('x', width).text(`${last.toFixed(1)}%`);
      g.select('.delta')
        .attr('x', width)
        .text(`${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)}`)
        .style('fill', delta >= 0 ? 'var(--series-brand)' : 'var(--ink-muted)');

      g.transition('rows')
        .duration(motion(isFirst ? 0 : 550))
        .ease(d3.easeCubicInOut)
        .attr('transform', `translate(0,${baseline(s.key)})`)
        .style('opacity', 1);

      const areaPath = g.select<PathNode>('.area');
      const linePath = g.select<PathNode>('.line');
      const from = areaPath.property('__values') as number[];
      if (from.every((v, i) => v === values[i])) return;
      // Entrance: each ridge rises out of its baseline, back rows first, like a skyline lighting up.
      g.transition('rise')
        .delay(isFirst ? timing.delay(rowIndex * 110) : motion(120))
        .duration(isFirst ? timing.duration(1100) : motion(1100))
        .ease(isFirst ? d3Ease(preset, d3.easeCubicOut) : d3.easeCubicOut)
        .tween('rise', () => {
          const interpolate = d3.interpolateArray(from, values);
          return (t) => {
            const v = interpolate(t);
            areaPath.attr('d', area(v)).property('__values', v);
            linePath.attr('d', line(v)).property('__values', v);
          };
        });
    });

    // Scanner: a vertical rule snaps to the nearest week and reads every visible ridge at once.
    const scan = ensure(svg, 'g', 'scan').style('pointer-events', 'none');
    const rule = ensure(scan, 'line', 'rule').attr('y1', 18).attr('y2', height - BOTTOM + 6).style('stroke', 'var(--ink)').style('opacity', 0).attr('stroke-dasharray', '2 3');
    const weekLabel = ensure(scan, 'text', 'week').attr('y', 12).attr('text-anchor', 'middle').style('font-size', '11px').style('font-weight', 600).style('fill', 'var(--ink)').style('opacity', 0);
    rule.attr('y2', height - BOTTOM + 6);
    const marks = scan
      .selectAll<SVGGElement, Series>('g.mark')
      .data(visible, (s) => s.key)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'mark').style('opacity', 0);
        g.append('circle').attr('r', 4).style('stroke', 'var(--card)').attr('stroke-width', 2);
        g.append('text').attr('x', 7).attr('dy', '-0.5em').style('font-size', '11px').style('font-weight', 600).style('font-variant-numeric', 'tabular-nums').style('paint-order', 'stroke').style('stroke', 'var(--card)').attr('stroke-width', 3);
        return g;
      });
    marks.select('circle').style('fill', (s) => s.color);
    marks.select('text').style('fill', (s) => s.color);

    const show = (week: number | null) => {
      const on = week === null ? 0 : 1;
      rule.style('opacity', on * 0.5);
      weekLabel.style('opacity', on);
      marks.style('opacity', on);
      if (week === null) return;
      const px = x(week);
      rule.attr('x1', px).attr('x2', px);
      weekLabel.attr('x', px).text(FLAVOR_WEEKS[week]!.range);
      marks.attr('transform', (s) => `translate(${px},${baseline(s.key) - lift(valuesOf(s.key)[week]!)})`);
      marks.select('text').text((s) => `${valuesOf(s.key)[week]!.toFixed(1)}%`);
    };
    ensure(svg, 'rect', 'capture')
      .attr('x', LEFT)
      .attr('y', 0)
      .attr('width', Math.max(0, width - LEFT - RIGHT))
      .attr('height', height)
      .style('fill', 'transparent')
      .on('mousemove', (event: MouseEvent) => show(Math.round(x.invert(d3.pointer(event)[0]))))
      .on('mouseleave', () => show(null));
  }, [width, hidden, reactId, svgNode, preset]);

  return (
    <DemoCard
      animations={animations}
      title="香味銷售趨勢分析"
      source="AgentIQ 05 進階分析"
    >
      <LegendToggle
        items={FLAVOR_SERIES}
        hidden={hidden}
        onToggle={toggle}
      />
      <div ref={wrapRef}>
        <svg
          ref={svgRef}
          role="img"
          aria-label="各香味 13 週銷售佔比走勢，共用同一個縱向尺度"
          className="block overflow-visible"
        />
      </div>
      <p className="mt-1 text-right text-xs text-muted-foreground">每條山脊共用 0–50% 的高度尺度，可直接比較高低</p>
    </DemoCard>
  );
}
