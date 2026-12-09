import * as d3 from 'd3';
import { useEffect, useId, useState } from 'react';

import { FLAVOR_RANKING, FLAVOR_SERIES, FLAVOR_WEEKS } from '@/chart-data';
import { DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { cssToken } from '@/lib/color';
import { d3Ease, D3_PRESETS } from '@/d3/presets';
import { ensure, ensureShadow, ensureStripes, isEntrance } from '@/d3/svg';
import { cn } from '@/lib/utils';
import { entranceTiming, motion, svgId, useSvgNode } from '@/viz-ui';

const SIZE = 400;
const RING = 14;
const GAP = 7;
const SWEEP = Math.PI * 1.5;
const SHARE_MAX = 50;

const FLAVORS = FLAVOR_SERIES.map((series, index) => ({
  ...series,
  ...FLAVOR_RANKING[index]!,
  weekly: FLAVOR_WEEKS.map((week) => week[series.key]),
}));
type Flavor = (typeof FLAVORS)[number];

const ringRadius = (index: number) => SIZE / 2 - 12 - index * (RING + GAP) - RING / 2;
const ringArc = (index: number) =>
  d3
    .arc<number>()
    .innerRadius(ringRadius(index) - RING / 2)
    .outerRadius(ringRadius(index) + RING / 2)
    .cornerRadius(RING / 2)
    .startAngle(0)
    .endAngle((angle) => angle);
const shareAngle = (share: number) => (share / SHARE_MAX) * SWEEP;

type ArcNode = SVGPathElement & { __angle?: number };

export function FlavorRadialCard() {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const [preset, animations] = useAnimationPreset(D3_PRESETS);
  const [focus, setFocus] = useState<number | null>(null);
  const active = focus ?? 0;

  useEffect(() => {
    if (!svgNode) return;
    const svg = d3.select(svgNode);
    const shadow = svgId(reactId, 'shadow');
    ensureShadow(svg, shadow, { blur: 2, dy: 1, opacity: 0.35 });
    const isFirst = isEntrance(svg);
    const timing = entranceTiming(preset);
    const root = ensure(svg, 'g', 'root').attr('transform', `translate(${SIZE / 2},${SIZE / 2})`);

    const rings = root
      .selectAll<SVGGElement, Flavor>('g.ring')
      .data(FLAVORS, (d) => d.key)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'ring').style('cursor', 'pointer');
        g.append('path').attr('class', 'track');
        g.append('path').attr('class', 'value').attr('filter', `url(#${shadow})`);
        g.append('circle').attr('class', 'head').attr('r', 3.2).style('fill', 'var(--card)');
        g.append('text').attr('class', 'label').attr('x', -10).attr('dy', '0.35em').attr('text-anchor', 'end').style('font-size', '12px');
        return g;
      });

    rings.each(function (d, i) {
      const g = d3.select(this);
      const arc = ringArc(i);
      const radius = ringRadius(i);
      let fill = d.color as string;
      if ('dashed' in d && d.dashed) {
        const id = svgId(reactId, `stripe-${d.key}`);
        ensureStripes(svg, id, cssToken('--series-other'), cssToken('--chart-track'), 5);
        fill = `url(#${id})`;
      }
      g.select('.track').attr('d', arc(SWEEP)).style('fill', 'var(--chart-track)').style('opacity', 0.45);
      g.select('.label')
        .attr('y', -radius)
        .text(`${d.label}  ${d.share.toFixed(1)}%`)
        .style('fill', i === active ? 'var(--ink)' : 'var(--ink-muted)')
        .style('font-weight', i === active ? 700 : 400);
      const value = g.select<ArcNode>('.value').style('fill', fill);
      const head = g.select('.head').style('stroke', d.color).attr('stroke-width', 2);
      if (isFirst) value.property('__angle', 0);
      const from = value.property('__angle') as number;
      const to = shareAngle(d.share);
      if (from !== to) {
        g.transition('sweep')
          .delay(timing.delay(i * 110))
          .duration(timing.duration(1300))
          .ease(d3Ease(preset, d3.easeCubicOut))
          .tween('arc', () => {
            const angle = d3.interpolateNumber(from, to);
            return (t) => {
              const a = angle(t);
              value.attr('d', arc(a)).property('__angle', a);
              head.attr('cx', Math.sin(a) * radius).attr('cy', -Math.cos(a) * radius);
            };
          });
      }
      g.transition('focus')
        .duration(motion(220))
        .style('opacity', focus === null || focus === i ? 1 : 0.22);
    });

    rings.on('mouseenter', (_, d) => setFocus(FLAVORS.indexOf(d))).on('mouseleave', () => setFocus(null));

    const center = ensure(root, 'g', 'center');
    const big = ensure(center, 'text', 'big').attr('text-anchor', 'middle').attr('y', 6).style('font-size', '30px').style('font-weight', 700).style('font-variant-numeric', 'tabular-nums').style('fill', 'var(--ink)');
    ensure(center, 'text', 'caption').attr('text-anchor', 'middle').attr('y', 28).style('font-size', '12px').style('fill', 'var(--ink-muted)').text(FLAVORS[active]!.label);
    const current = FLAVORS[active]!;
    const previous = Number(big.attr('data-value') ?? 0);
    big
      .attr('data-value', current.share)
      .transition('count')
      .duration(isFirst ? timing.duration(1300) : motion(450))
      .ease(d3.easeCubicOut)
      .textTween(() => (t) => `${d3.interpolateNumber(previous, current.share)(t).toFixed(1)}%`);
  }, [focus, active, reactId, svgNode, preset]);

  return (
    <DemoCard
      animations={animations}
      title="香味銷售佔比分佈"
      source="2026/07/01–09/30"
    >
      <div className="grid items-center gap-8 lg:grid-cols-[400px_minmax(0,1fr)]">
        <svg
          ref={svgRef}
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`香味銷售佔比：${FLAVORS.map((f) => `${f.label} ${f.share}%`).join('、')}`}
          className="mx-auto block max-w-full"
        />
        <FlavorSparkList
          focus={active}
          onFocus={setFocus}
        />
      </div>
    </DemoCard>
  );
}

const SPARK_W = 120;
const SPARK_H = 28;

/** The ring's legend doubles as a 13-week trend per flavor; hovering either side focuses the same flavor. */
function FlavorSparkList({ focus, onFocus }: { focus: number; onFocus: (index: number | null) => void }) {
  return (
    <ol
      className="flex flex-col gap-1"
      onMouseLeave={() => onFocus(null)}
    >
      <li className="grid grid-cols-[24px_minmax(0,1fr)_64px_120px_56px] gap-3 px-3 pb-1 text-xs text-muted-foreground">
        <span>#</span>
        <span>香味</span>
        <span className="text-right">佔比</span>
        <span>13 週走勢</span>
        <span className="text-right">首末週</span>
      </li>
      {FLAVORS.map((flavor, index) => {
        const x = d3.scaleLinear([0, flavor.weekly.length - 1], [2, SPARK_W - 2]);
        const y = d3.scaleLinear(d3.extent(flavor.weekly) as [number, number], [SPARK_H - 3, 3]);
        const line = d3.line<number>((_, i) => x(i), y).curve(d3.curveMonotoneX)(flavor.weekly) ?? '';
        const first = flavor.weekly[0]!;
        const last = flavor.weekly[flavor.weekly.length - 1]!;
        const delta = last - first;
        return (
          <li key={flavor.key}>
            <button
              type="button"
              onMouseEnter={() => onFocus(index)}
              onFocus={() => onFocus(index)}
              onBlur={() => onFocus(null)}
              className={cn(
                'grid w-full grid-cols-[24px_minmax(0,1fr)_64px_120px_56px] items-center gap-3 rounded-lg border px-3 py-1.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring',
                index === focus ? 'border-chart-selected-border bg-chart-selected' : 'border-transparent hover:bg-chart-hover',
              )}
            >
              <span className="text-xs text-muted-foreground tabular-nums">{flavor.rank}</span>
              <span className="flex items-center gap-2 font-medium">
                <i
                  className="block size-2.5 rounded-full"
                  style={{ background: flavor.color }}
                />
                {flavor.label}
              </span>
              <span className="text-right font-semibold tabular-nums">{flavor.share.toFixed(1)}%</span>
              <svg
                width={SPARK_W}
                height={SPARK_H}
                aria-hidden
              >
                <path
                  d={line}
                  fill="none"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  style={{ stroke: flavor.color }}
                  strokeDasharray={'dashed' in flavor && flavor.dashed ? '3 3' : undefined}
                />
                <circle
                  cx={x(flavor.weekly.length - 1)}
                  cy={y(last)}
                  r={2.5}
                  style={{ fill: flavor.color }}
                />
              </svg>
              <span className={cn('text-right text-xs tabular-nums', delta >= 0 ? 'text-series-brand' : 'text-muted-foreground')}>
                {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
