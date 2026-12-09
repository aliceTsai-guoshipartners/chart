import * as d3 from 'd3';
import { useEffect, useId, useState } from 'react';

import { buyerConfig, CHANNEL_CATEGORIES } from '@/chart-data';
import { ChannelCategoryPanel, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { d3Ease, D3_PRESETS } from '@/d3/presets';
import { ensure, ensureShadow, isEntrance } from '@/d3/svg';
import { ChartTooltip, entranceTiming, motion, Segmented, SeriesKey, svgId, useElementWidth, useSvgNode } from '@/viz-ui';
import type { TooltipState } from '@/viz-ui';

type Row = (typeof CHANNEL_CATEGORIES)[number];

const METRICS = {
  share: {
    brand: (d: Row) => d.brand,
    bench: (d: Row) => d.bench,
    ticks: [0, 20, 40, 60],
    format: (v: number) => `${v.toFixed(1)}%`,
    tick: (v: number) => `${v}%`,
  },
  aov: {
    brand: (d: Row) => d.brandAov,
    bench: (d: Row) => d.benchAov,
    ticks: [0, 300, 600, 900],
    format: (v: number) => `NT$${Math.round(v)}`,
    tick: (v: number) => `NT$${v}`,
  },
} as const;
type MetricKey = keyof typeof METRICS;
const METRIC_OPTIONS = [
  { key: 'share', label: '買家佔比' },
  { key: 'aov', label: '客單價' },
] as const;

const ROW_H = 56;
const TOP = 30;
const LABEL_W = 92;
const BADGE_W = 64;
const INDEX_CAP = 200;

/** Index ring: a full turn is INDEX_CAP, so 100 (parity with the category) sits at half. */
const badgeArc = d3.arc<number>().innerRadius(13).outerRadius(17).cornerRadius(2).startAngle(0).endAngle((a) => a);
const indexAngle = (index: number) => (Math.min(index, INDEX_CAP) / INDEX_CAP) * Math.PI * 2;

type DotNode = SVGCircleElement & { __value?: number };
type ArcNode = SVGPathElement & { __angle?: number };

export function ChannelDumbbellCard() {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const [preset, animations] = useAnimationPreset(D3_PRESETS);
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [selected, setSelected] = useState(0);
  const [metricKey, setMetricKey] = useState<MetricKey>('share');
  const [tip, setTip] = useState<TooltipState>(null);

  useEffect(() => {
    if (!svgNode || !width) return;
    const svg = d3.select(svgNode);
    const metric = METRICS[metricKey];
    const max = metric.ticks[metric.ticks.length - 1]!;
    const height = TOP + ROW_H * CHANNEL_CATEGORIES.length;
    svg.attr('width', width).attr('height', height).attr('viewBox', `0 0 ${width} ${height}`);

    const shadow = svgId(reactId, 'shadow');
    ensureShadow(svg, shadow, { blur: 2.5, dy: 1.5, opacity: 0.3 });
    const defs = ensure(svg, 'defs', 'defs');
    const gradientIds = { up: svgId(reactId, 'up'), down: svgId(reactId, 'down') };
    for (const [key, from, to] of [
      ['up', 'var(--series-bench)', 'var(--series-brand)'],
      ['down', 'var(--series-brand)', 'var(--series-bench)'],
    ] as const) {
      if (!defs.select(`#${gradientIds[key]}`).empty()) continue;
      const gradient = defs.append('linearGradient').attr('id', gradientIds[key]);
      gradient.append('stop').attr('offset', '0%').style('stop-color', from);
      gradient.append('stop').attr('offset', '100%').style('stop-color', to);
    }

    const isFirst = isEntrance(svg);
    const timing = entranceTiming(preset);
    const x = d3.scaleLinear([0, max], [LABEL_W + 60, width - BADGE_W - 28]);

    // Ticks keep their index as key: the scale's quarter points never move, only their labels change.
    const axis = ensure(svg, 'g', 'axis');
    axis
      .selectAll<SVGGElement, number>('g.tick')
      .data(metric.ticks, (_, i) => i)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'tick');
        g.append('line').attr('y1', TOP - 6).style('stroke', 'var(--grid)').attr('stroke-dasharray', '2 4');
        g.append('text').attr('y', 14).attr('text-anchor', 'middle').style('fill', 'var(--ink-muted)').style('font-size', '11px');
        return g;
      })
      .attr('transform', (v) => `translate(${x(v)},0)`)
      .call((g) => g.select('line').attr('y2', height))
      .select('text')
      .text(metric.tick);
    ensure(svg, 'text', 'badge-head')
      .attr('x', width - BADGE_W / 2 - 8)
      .attr('y', 14)
      .attr('text-anchor', 'middle')
      .style('fill', 'var(--ink-muted)')
      .style('font-size', '11px')
      .text('Index');

    const rows = ensure(svg, 'g', 'rows')
      .selectAll<SVGGElement, Row>('g.row')
      .data(CHANNEL_CATEGORIES, (d) => d.label)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'row').attr('tabindex', 0).attr('role', 'button').style('cursor', 'pointer').style('outline', 'none');
        g.append('rect').attr('class', 'bg').attr('rx', 12).attr('x', 4).attr('y', 4).attr('height', ROW_H - 8);
        g.append('text').attr('class', 'label').attr('x', 18).attr('y', ROW_H / 2).attr('dy', '0.35em').style('font-size', '14px');
        g.append('line').attr('class', 'track').attr('y1', ROW_H / 2).attr('y2', ROW_H / 2).attr('stroke-linecap', 'round').style('stroke', 'var(--chart-track)').attr('stroke-width', 2);
        g.append('rect').attr('class', 'link').attr('y', ROW_H / 2 - 3).attr('height', 6).attr('rx', 3).style('opacity', 0.5);
        g.append('circle').attr('class', 'dot bench').attr('cy', ROW_H / 2).attr('r', 7).style('fill', 'var(--series-bench)');
        g.append('circle').attr('class', 'dot brand').attr('cy', ROW_H / 2).attr('r', 8).style('fill', 'var(--series-brand)');
        g.selectAll('.dot').style('stroke', 'var(--card)').attr('stroke-width', 2.5).attr('filter', `url(#${shadow})`);
        for (const key of ['bench', 'brand']) {
          g.append('text').attr('class', `value ${key}`).attr('y', ROW_H / 2).attr('dy', '0.35em').style('font-size', '12px').style('font-weight', 600).style('font-variant-numeric', 'tabular-nums').style('fill', `var(--series-${key})`);
        }
        const badge = g.append('g').attr('class', 'badge');
        badge.append('circle').attr('r', 15).style('fill', 'none').style('stroke', 'var(--chart-track)').attr('stroke-width', 4);
        badge.append('path').attr('class', 'arc');
        badge.append('text').attr('dy', '0.35em').attr('text-anchor', 'middle').style('font-size', '11px').style('font-weight', 600).style('fill', 'var(--ink)');
        return g;
      });

    rows
      .attr('transform', (_, i) => `translate(0,${TOP + i * ROW_H})`)
      .attr('aria-pressed', (_, i) => String(i === selected))
      .attr('aria-label', (d) => `${d.label}：橘子工坊 ${metric.format(metric.brand(d))}、同品類 ${metric.format(metric.bench(d))}、Index ${d.index}`);
    rows
      .select('.bg')
      .attr('width', width - 8)
      .style('fill', (_, i) => (i === selected ? 'var(--chart-selected)' : 'transparent'))
      .style('stroke', (_, i) => (i === selected ? 'var(--chart-selected-border)' : 'transparent'));
    rows.select('.label').text((d) => d.label).style('font-weight', (_, i) => (i === selected ? 700 : 500)).style('fill', 'var(--ink)');
    rows.select('.track').attr('x1', x(0)).attr('x2', x(max));
    rows.select('.badge').attr('transform', `translate(${width - BADGE_W / 2 - 8},${ROW_H / 2})`);
    rows.select('.badge text').text((d) => d.index);

    rows.each(function (d, i) {
      const g = d3.select(this);
      const brandDot = g.select<DotNode>('.dot.brand');
      const benchDot = g.select<DotNode>('.dot.bench');
      const link = g.select('.link');
      const brandText = g.select('.value.brand');
      const benchText = g.select('.value.bench');
      const arc = g.select<ArcNode>('.arc');
      if (isFirst) {
        brandDot.attr('cx', x(0)).property('__value', 0);
        benchDot.attr('cx', x(0)).property('__value', 0);
        arc.property('__angle', 0);
      }
      const targets = { brand: metric.brand(d), bench: metric.bench(d) };
      const from = {
        brandX: Number(brandDot.attr('cx')),
        benchX: Number(benchDot.attr('cx')),
        brand: brandDot.property('__value') as number,
        bench: benchDot.property('__value') as number,
        angle: arc.property('__angle') as number,
      };
      const toAngle = indexAngle(d.index);
      const place = (text: typeof brandText, at: number, outward: 'left' | 'right', value: number) =>
        text
          .attr('x', outward === 'right' ? at + 14 : at - 14)
          .attr('text-anchor', outward === 'right' ? 'start' : 'end')
          .text(metric.format(value));

      g.transition('move')
        .delay(isFirst ? timing.delay(i * 90) : 0)
        .duration(isFirst ? timing.duration(1100) : motion(750))
        .ease(isFirst ? d3Ease(preset, d3.easeBackOut.overshoot(1.3)) : d3.easeCubicInOut)
        .tween('dumbbell', () => {
          const brandX = d3.interpolateNumber(from.brandX, x(targets.brand));
          const benchX = d3.interpolateNumber(from.benchX, x(targets.bench));
          const brandValue = d3.interpolateNumber(from.brand, targets.brand);
          const benchValue = d3.interpolateNumber(from.bench, targets.bench);
          const angle = d3.interpolateNumber(from.angle, toAngle);
          return (t) => {
            const p = brandX(t);
            const q = benchX(t);
            const settled = Math.min(t, 1);
            brandDot.attr('cx', p).property('__value', brandValue(settled));
            benchDot.attr('cx', q).property('__value', benchValue(settled));
            link.attr('x', Math.min(p, q)).attr('width', Math.abs(p - q)).attr('fill', `url(#${p >= q ? gradientIds.up : gradientIds.down})`);
            place(brandText, p, p >= q ? 'right' : 'left', brandValue(settled));
            place(benchText, q, p >= q ? 'left' : 'right', benchValue(settled));
            arc.attr('d', badgeArc(angle(settled))).property('__angle', angle(settled));
          };
        });
      arc.style('fill', d.index >= 100 ? 'var(--series-brand)' : 'var(--ink-muted)');
    });

    rows
      .on('mouseenter', function (_, d) {
        const i = CHANNEL_CATEGORIES.indexOf(d);
        const g = d3.select(this);
        if (i !== selected) g.select('.bg').style('fill', 'var(--chart-hover)');
        g.selectAll<SVGCircleElement, unknown>('.dot').transition('hover').duration(motion(160)).attr('r', function () {
          return this.classList.contains('brand') ? 10 : 9;
        });
        const mid = (x(METRICS[metricKey].brand(d)) + x(METRICS[metricKey].bench(d))) / 2;
        setTip({
          x: mid,
          y: TOP + i * ROW_H + 10,
          title: `${d.label}・買家數`,
          rows: [
            { color: buyerConfig.brand.color, label: buyerConfig.brand.label, value: d.buyerCount.brand.toLocaleString() },
            { color: buyerConfig.bench.color, label: buyerConfig.bench.label, value: d.buyerCount.bench.toLocaleString() },
          ],
        });
      })
      .on('mouseleave', function (_, d) {
        const i = CHANNEL_CATEGORIES.indexOf(d);
        const g = d3.select(this);
        if (i !== selected) g.select('.bg').style('fill', 'transparent');
        g.selectAll<SVGCircleElement, unknown>('.dot').transition('hover').duration(motion(200)).attr('r', function () {
          return this.classList.contains('brand') ? 8 : 7;
        });
        setTip(null);
      })
      .on('click', (_, d) => setSelected(CHANNEL_CATEGORIES.indexOf(d)))
      .on('keydown', (event: KeyboardEvent, d) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        setSelected(CHANNEL_CATEGORIES.indexOf(d));
      });
  }, [width, metricKey, selected, reactId, svgNode, preset]);

  return (
    <DemoCard
      animations={animations}
      title="通路分類分析"
      source="AgentIQ 02 通路行為分析"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <SeriesKey items={[buyerConfig.brand, buyerConfig.bench]} />
        <Segmented
          label="比較指標"
          options={METRIC_OPTIONS}
          value={metricKey}
          onChange={setMetricKey}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div
          ref={wrapRef}
          className="relative"
        >
          <svg
            ref={svgRef}
            role="group"
            aria-label="各通路分類的橘子工坊與同品類買家比較"
            className="block overflow-visible"
          />
          <ChartTooltip tip={tip} />
        </div>
        <ChannelCategoryPanel current={CHANNEL_CATEGORIES[selected]!} />
      </div>
    </DemoCard>
  );
}
