import * as d3 from 'd3';
import { useEffect, useId, useState } from 'react';

import { BRAND_SPLIT_COLORS, BRAND_SPLIT_LABELS, CHANNEL_SHARE } from '@/chart-data';
import { ChannelBrandSplitSummary, DemoCard } from '@/chart-ui';
import { d3Ease, D3_PRESETS } from '@/d3/presets';
import { ensure, ensureShadow, isEntrance } from '@/d3/svg';
import { useAnimationPreset } from '@/echarts-animation';
import { ChartTooltip, entranceTiming, motion, Segmented, SeriesKey, svgId, useElementWidth, useSvgNode } from '@/viz-ui';
import type { TooltipState } from '@/viz-ui';

type Channel = (typeof CHANNEL_SHARE)[number];
type Spot = { x: number; y: number; r: number; label: 'below' | 'right' | 'left' };

const HEIGHT = 380;
const PAD = { left: 64, right: 28, top: 30, bottom: 40 };
const SLOT_MIN = 68;
const SLOT_GAP = 10;
const LABEL_H = 34;
const VIEWS = [
  { key: 'scale', label: '通路規模' },
  { key: 'reach', label: '橘子工坊滲透' },
] as const;
type View = (typeof VIEWS)[number]['key'];

const brandShare = (d: Channel) => d.brands[0]!;
/** Largest first, with 其他通路分類 last: it is a remainder, not a peer of the named channels. */
const LINEUP = [...CHANNEL_SHARE].sort((a, b) => (a.key === 'other' ? 1 : b.key === 'other' ? -1 : b.share - a.share));

/**
 * Scale view: a size lineup, bubbles bottom-aligned with their labels underneath, area ∝ share.
 * Each slot is at least SLOT_MIN wide, so even 0.2% keeps a readable label.
 */
function lineup(width: number) {
  const baseline = HEIGHT - LABEL_H - 8;
  const fit = (maxR: number) => {
    const radius = d3.scaleSqrt([0, 50], [0, maxR]);
    const slots = LINEUP.map((d) => Math.max(radius(d.share) * 2, SLOT_MIN));
    return { radius, slots, total: d3.sum(slots) + SLOT_GAP * (slots.length - 1) };
  };
  let maxR = Math.min(baseline - 10, 120);
  let result = fit(maxR);
  while (result.total > width && maxR > 20) {
    maxR -= 2;
    result = fit(maxR);
  }
  const spots = new Map<string, Spot>();
  let x = (width - result.total) / 2;
  LINEUP.forEach((d, i) => {
    const r = Math.max(result.radius(d.share), 12);
    const slot = result.slots[i]!;
    spots.set(d.key, { x: x + slot / 2, y: baseline - r, r, label: 'below' });
    x += slot + SLOT_GAP;
  });
  return spots;
}

/** Reach view: exact positions, log channel share on x against 橘子工坊's share inside the channel on y. */
function reach(width: number) {
  const x = d3.scaleLog([0.15, 60], [PAD.left, width - PAD.right]);
  const y = d3.scaleLinear([0, 14], [HEIGHT - PAD.bottom, PAD.top]);
  const radius = d3.scaleSqrt([0, 50], [0, 30]);
  const spots = new Map<string, Spot>();
  for (const d of CHANNEL_SHARE) {
    const px = x(d.share);
    spots.set(d.key, { x: px, y: y(brandShare(d)), r: Math.max(radius(d.share), 8), label: px > width - 150 ? 'left' : 'right' });
  }
  return { spots, x, y };
}

type BubbleNode = SVGGElement & { __spot?: Spot; __angles?: Array<{ start: number; end: number }> };

export function ChannelBubblesCard() {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const [preset, animations] = useAnimationPreset(D3_PRESETS);
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [selected, setSelected] = useState(0);
  const [view, setView] = useState<View>('scale');
  const [tip, setTip] = useState<TooltipState>(null);

  useEffect(() => {
    if (!svgNode || !width) return;
    const svg = d3.select(svgNode).attr('width', width).attr('height', HEIGHT);
    const isFirst = isEntrance(svg);
    const timing = entranceTiming(preset);
    const shadow = svgId(reactId, 'shadow');
    ensureShadow(svg, shadow, { blur: 5, dy: 3, opacity: 0.16 });
    const reachLayout = reach(width);
    const spots = view === 'scale' ? lineup(width) : reachLayout.spots;

    // Axes exist only in the reach view; they fade rather than pop.
    const axes = ensure(svg, 'g', 'axes').style('pointer-events', 'none');
    ensure(axes, 'g', 'x-axis')
      .attr('transform', `translate(0,${HEIGHT - PAD.bottom + 16})`)
      .call(d3.axisBottom(reachLayout.x).tickValues([0.2, 0.5, 1, 2, 5, 10, 20, 50]).tickFormat((v) => `${v}%`).tickSize(0).tickPadding(8))
      .call((g) => g.select('.domain').style('stroke', 'var(--grid)'))
      .call((g) => g.selectAll('text').style('fill', 'var(--ink-muted)').style('font-size', '11px'));
    ensure(axes, 'g', 'y-axis')
      .attr('transform', `translate(${PAD.left - 20},0)`)
      .call(d3.axisLeft(reachLayout.y).ticks(4).tickFormat((v) => `${v}%`).tickSize(-(width - PAD.left - PAD.right + 20)).tickPadding(8))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('line').style('stroke', 'var(--grid)').attr('stroke-dasharray', '2 4'))
      .call((g) => g.selectAll('text').style('fill', 'var(--ink-muted)').style('font-size', '11px'));
    ensure(axes, 'text', 'x-title').attr('x', width - PAD.right).attr('y', HEIGHT - 2).attr('text-anchor', 'end').style('font-size', '11px').style('fill', 'var(--ink-muted)').text('通路佔比（對數）→');
    ensure(axes, 'text', 'y-title').attr('x', PAD.left - 20).attr('y', 12).style('font-size', '11px').style('fill', 'var(--ink-muted)').text('↑ 橘子工坊在該通路的佔比');
    axes.transition('axes').duration(motion(500)).style('opacity', view === 'reach' ? 1 : 0);

    const pie = d3.pie<number>().sort(null).value((v) => v);
    const bubbles = ensure(svg, 'g', 'bubbles')
      .selectAll<BubbleNode, Channel>('g.bubble')
      .data(CHANNEL_SHARE, (d) => d.key)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'bubble').attr('tabindex', 0).attr('role', 'button').style('cursor', 'pointer').style('outline', 'none');
        const body = g.append('g').attr('class', 'body');
        body.append('circle').attr('class', 'face').style('fill', 'var(--card)').attr('filter', `url(#${shadow})`);
        body.selectAll('path.arc').data(BRAND_SPLIT_LABELS).join('path').attr('class', 'arc').style('fill', (_, i) => BRAND_SPLIT_COLORS[i]!);
        body.append('circle').attr('class', 'ring').style('fill', 'none').style('stroke', 'var(--ink)').attr('stroke-width', 2);
        body.append('circle').attr('class', 'dot').style('stroke', 'var(--card)').attr('stroke-width', 1.5);
        g.append('text').attr('class', 'name').style('font-size', '12px').style('font-weight', 600).style('fill', 'var(--ink)').style('pointer-events', 'none');
        g.append('text').attr('class', 'share').style('font-size', '11px').style('fill', 'var(--ink-muted)').style('font-variant-numeric', 'tabular-nums').style('pointer-events', 'none');
        g.selectAll<SVGTextElement, unknown>('text').style('paint-order', 'stroke').style('stroke', 'var(--card)').attr('stroke-width', 3).attr('stroke-linejoin', 'round');
        g.each(function (d) {
          const node = this as BubbleNode;
          node.__spot = { ...spots.get(d.key)! };
          node.__angles = d.brands.map(() => ({ start: 0, end: 0 }));
        });
        return g;
      });

    bubbles
      .attr('aria-pressed', (_, i) => String(i === selected))
      .attr('aria-label', (d) => `${d.label} ${d.share}%：${d.brands.map((v, j) => `${BRAND_SPLIT_LABELS[j]} ${v}%`).join('、')}`);

    // One redraw reads the node's current spot and ring angles, so the move and the sweep can tween independently.
    const draw = (node: BubbleNode, d: Channel, index: number) => {
      const spot = node.__spot!;
      const angles = node.__angles!;
      const g = d3.select(node);
      const inner = spot.r * 0.62;
      const arc = d3.arc<{ start: number; end: number }>().innerRadius(inner).outerRadius(spot.r).startAngle((a) => a.start).endAngle((a) => a.end).padAngle(0.025).cornerRadius(2);
      g.attr('transform', `translate(${spot.x},${spot.y})`);
      g.select('.face').attr('r', spot.r);
      g.selectAll<SVGPathElement, string>('path.arc').attr('d', (_, j) => arc(angles[j]!) ?? '');
      g.select('.ring').attr('r', spot.r + 4).style('opacity', index === selected ? 1 : 0);
      g.select('.dot').attr('r', Math.max(2.5, Math.min(5, inner * 0.35))).style('fill', d.fill);
      const placeText = (selector: string, dy: number) => {
        const text = g.select(selector);
        if (spot.label === 'below') text.attr('x', 0).attr('y', spot.r + 14 + dy).attr('text-anchor', 'middle');
        else text.attr('x', spot.label === 'right' ? spot.r + 6 : -spot.r - 6).attr('y', dy - 1).attr('text-anchor', spot.label === 'right' ? 'start' : 'end');
      };
      placeText('.name', 0);
      placeText('.share', 14);
    };

    const rank = (d: Channel) => LINEUP.indexOf(d);
    bubbles.each(function (d, i) {
      const node = this as BubbleNode;
      const g = d3.select(node);
      const target = spots.get(d.key)!;
      const slices = pie(d.brands).map((s) => ({ start: s.startAngle, end: s.endAngle }));
      g.select('.name').text(d.label);
      g.select('.share').text(view === 'scale' ? `${d.share.toFixed(1)}%` : `橘子工坊 ${brandShare(d).toFixed(1)}%`);

      if (isFirst) {
        node.__spot = { ...target };
        node.__angles = d.brands.map(() => ({ start: 0, end: 0 }));
        draw(node, d, i);
        g.select('.body')
          .attr('transform', 'scale(0)')
          .transition('enter')
          .delay(timing.delay(rank(d) * 110))
          .duration(timing.duration(700))
          .ease(d3Ease(preset, d3.easeBackOut.overshoot(1.6)))
          .attr('transform', 'scale(1)');
        g.transition('sweep')
          .delay(timing.delay(rank(d) * 110) + timing.duration(250))
          .duration(timing.duration(900))
          .ease(d3Ease(preset, d3.easeCubicOut))
          .tween('sweep', () => {
            const interpolate = d3.interpolate(node.__angles!, slices);
            return (t) => {
              node.__angles = interpolate(t);
              draw(node, d, i);
            };
          });
        return;
      }

      // View switch: the same bubble glides and resizes; channels move largest first.
      const from = { ...node.__spot! };
      g.transition('move')
        .delay(motion(rank(d) * 40))
        .duration(motion(900))
        .ease(d3.easeCubicInOut)
        .tween('move', () => {
          const xy = d3.interpolate([from.x, from.y, from.r], [target.x, target.y, target.r]);
          return (t) => {
            const [x, y, r] = xy(t);
            node.__spot = { x: x!, y: y!, r: r!, label: target.label };
            draw(node, d, i);
          };
        });
      if (from.x === target.x && from.y === target.y && from.r === target.r) draw(node, d, i);
    });

    bubbles
      .on('mouseenter', function (_, d) {
        const spot = (this as BubbleNode).__spot!;
        d3.select(this).raise().select('.body').transition('hover').duration(motion(180)).attr('transform', 'scale(1.08)');
        setTip({
          x: spot.x,
          y: spot.y - spot.r - 6,
          title: `${d.label}・通路佔比 ${d.share.toFixed(1)}%`,
          rows: d.brands.map((v, j) => ({ color: BRAND_SPLIT_COLORS[j], label: BRAND_SPLIT_LABELS[j]!, value: `${v.toFixed(1)}%` })),
        });
      })
      .on('mouseleave', function () {
        d3.select(this).select('.body').transition('hover').duration(motion(220)).attr('transform', 'scale(1)');
        setTip(null);
      })
      .on('click', (_, d) => setSelected(CHANNEL_SHARE.indexOf(d)))
      .on('keydown', (event: KeyboardEvent, d) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        setSelected(CHANNEL_SHARE.indexOf(d));
      });
  }, [svgNode, width, view, selected, preset, reactId]);

  return (
    <DemoCard
      animations={animations}
      title="全品類通路分類銷售分析"
      source="AgentIQ 04 通路分類分析"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-xs text-muted-foreground">
          {view === 'scale'
            ? '泡泡面積是通路佔比，外圈是該通路的品牌拆分。切到「橘子工坊滲透」，看同一批通路依滲透率重新排列。'
            : '橫軸是通路佔比（對數），縱軸是橘子工坊在該通路的佔比：越往上，橘子工坊在這個通路越強。'}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <SeriesKey items={BRAND_SPLIT_LABELS.map((label, i) => ({ label, color: BRAND_SPLIT_COLORS[i]! }))} />
          <Segmented
            label="檢視"
            options={VIEWS}
            value={view}
            onChange={setView}
          />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div
          ref={wrapRef}
          className="relative"
        >
          <svg
            ref={svgRef}
            role="group"
            aria-label="各通路分類的銷售佔比與品牌拆分"
            className="block overflow-visible"
          />
          <ChartTooltip tip={tip} />
        </div>
        <div className="self-center">
          <ChannelBrandSplitSummary current={CHANNEL_SHARE[selected]!} />
        </div>
      </div>
    </DemoCard>
  );
}
