import * as d3 from 'd3';
import { useEffect, useId, useRef, useState } from 'react';

import { BUYER_INTEREST } from '@/chart-data';
import { BuyerInterestPanel, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { cssToken } from '@/lib/color';
import { d3Ease, D3_PRESETS } from '@/d3/presets';
import { ensure, ensureShadow, isEntrance } from '@/d3/svg';
import { entranceTiming, motion, svgId, useElementWidth, useSvgNode } from '@/viz-ui';

type Interest = (typeof BUYER_INTEREST)[number];
type Topic = readonly [string, number, number];
type Bubble = d3.SimulationNodeDatum & { name: string; r: number; targetX: number };

const HEIGHT = 420;
const AXIS_Y = HEIGHT - 28;
const ORBIT_GAP = 40;
const INDEX_DOMAIN: [number, number] = [0.8, 1.16];

const bubbleRadius = d3.scaleSqrt([0, 100], [0, 58]);
const topicRadius = d3.scaleSqrt([0, 60], [0, 19]);

/** Index above 1 leans brand-blue, below 1 leans slate: the bubble's hue says over- or under-index. */
function indexColor(index: number) {
  const t = Math.max(0, Math.min(1, (index - 0.7) / 0.5));
  return d3.interpolateRgb(cssToken('--series-slate'), cssToken('--series-brand'))(t);
}

/** Runs the force layout to rest synchronously, then the bubbles transition there, so motion stays deterministic. */
function settle(nodes: Bubble[], width: number, selected: string) {
  const simulation = d3
    .forceSimulation(nodes)
    .force('x', d3.forceX<Bubble>((d) => d.targetX).strength(0.9))
    .force('y', d3.forceY<Bubble>(AXIS_Y / 2).strength(0.06))
    .force(
      'collide',
      d3.forceCollide<Bubble>((d) => (d.name === selected ? d.r + ORBIT_GAP + 44 : d.r + 6)).strength(1).iterations(4),
    )
    .stop();
  for (let i = 0; i < 300; i++) simulation.tick();
  for (const node of nodes) {
    const pad = node.name === selected ? node.r + ORBIT_GAP + 20 : node.r + 6;
    node.x = Math.max(pad, Math.min(width - pad, node.x ?? 0));
    node.y = Math.max(pad, Math.min(AXIS_Y - pad, node.y ?? 0));
  }
}

export function InterestOrbitCard() {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const [preset, animations] = useAnimationPreset(D3_PRESETS);
  const nodesRef = useRef<Bubble[]>([]);
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [selected, setSelected] = useState(0);
  const current = BUYER_INTEREST[selected]!;

  useEffect(() => {
    if (!svgNode || !width) return;
    const svg = d3.select(svgNode).attr('width', width).attr('height', HEIGHT);
    const shadow = svgId(reactId, 'shadow');
    ensureShadow(svg, shadow, { blur: 6, dy: 4, opacity: 0.18 });
    const x = d3.scaleLinear(INDEX_DOMAIN, [60, width - 60]);
    const isFirst = isEntrance(svg);
    const timing = entranceTiming(preset);

    const nodes = BUYER_INTEREST.map((d) => {
      const previous = nodesRef.current.find((n) => n.name === d.name);
      return { name: d.name, r: bubbleRadius(d.share), targetX: x(d.index), x: previous?.x ?? x(d.index), y: previous?.y ?? AXIS_Y / 2 };
    });
    settle(nodes, width, current.name);
    nodesRef.current = nodes;
    const at = (name: string) => nodes.find((n) => n.name === name)!;

    // Index axis with the parity line: bubbles right of it over-index against the category.
    const axis = ensure(svg, 'g', 'axis').attr('transform', `translate(0,${AXIS_Y})`);
    axis
      .call(d3.axisBottom(x).ticks(6).tickFormat(d3.format('.2f')).tickSize(0).tickPadding(10))
      .call((g) => g.select('.domain').style('stroke', 'var(--grid)'))
      .call((g) => g.selectAll('text').style('fill', 'var(--ink-muted)').style('font-size', '11px'));
    ensure(svg, 'line', 'parity')
      .attr('x1', x(1))
      .attr('x2', x(1))
      .attr('y1', 8)
      .attr('y2', AXIS_Y)
      .style('stroke', 'var(--ink-muted)')
      .attr('stroke-dasharray', '3 5')
      .style('opacity', 0.5);
    ensure(svg, 'text', 'parity-label')
      .attr('x', x(1) + 8)
      .attr('y', 18)
      .style('font-size', '11px')
      .style('fill', 'var(--ink-muted)')
      .text('Index 1.0：與同品類買家相同');

    const bubbles = ensure(svg, 'g', 'bubbles')
      .selectAll<SVGGElement, Interest>('g.bubble')
      .data(BUYER_INTEREST, (d) => d.name)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'bubble').attr('tabindex', 0).attr('role', 'button').style('cursor', 'pointer').style('outline', 'none');
        g.append('circle').attr('class', 'halo').style('fill', 'none');
        g.append('circle').attr('class', 'body').attr('filter', `url(#${shadow})`);
        g.append('circle').attr('class', 'gloss').style('fill', 'white').style('opacity', 0.16).style('pointer-events', 'none');
        g.append('text').attr('class', 'name').attr('text-anchor', 'middle').attr('dy', '-0.2em').style('font-size', '13px').style('font-weight', 600).style('fill', 'white');
        g.append('text').attr('class', 'share').attr('text-anchor', 'middle').attr('dy', '1.15em').style('font-size', '12px').style('fill', 'white').style('opacity', 0.9);
        g.attr('transform', (d) => `translate(${x(d.index)},${AXIS_Y / 2}) scale(0)`);
        return g;
      });

    bubbles
      .attr('aria-pressed', (d) => String(d.name === current.name))
      .attr('aria-label', (d) => `${d.name}：佔比 ${d.share}%、Index ${d.index}`)
      .transition('layout')
      .delay((_, i) => (isFirst ? timing.delay(i * 120) : 0))
      .duration(isFirst ? timing.duration(1100) : motion(800))
      .ease(isFirst ? d3Ease(preset, d3.easeElasticOut.amplitude(1).period(0.55)) : d3.easeCubicInOut)
      .attr('transform', (d) => `translate(${at(d.name).x},${at(d.name).y}) scale(1)`);
    bubbles.each(function (d) {
      const g = d3.select(this);
      const r = bubbleRadius(d.share);
      const isSelected = d.name === current.name;
      g.select('.body').attr('r', r).style('fill', indexColor(d.index));
      g.select('.gloss').attr('r', r * 0.62).attr('cx', -r * 0.28).attr('cy', -r * 0.32);
      g.select('.halo')
        .attr('r', r + 5)
        .style('stroke', indexColor(d.index))
        .attr('stroke-width', 2)
        .transition('halo')
        .duration(motion(300))
        .style('opacity', isSelected ? 0.6 : 0);
      g.select('.name').text(d.name);
      g.select('.share').text(`${d.share}%・${d.index.toFixed(2)}`);
    });
    bubbles
      .on('click', (_, d) => setSelected(BUYER_INTEREST.indexOf(d)))
      .on('keydown', (event: KeyboardEvent, d) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        setSelected(BUYER_INTEREST.indexOf(d));
      });

    // Topics orbit the selected category: radius is the topic's share, hue its own index.
    const center = at(current.name);
    const orbit = bubbleRadius(current.share) + ORBIT_GAP;
    const angle = (i: number) => -Math.PI / 2 + (i / current.topics.length) * Math.PI * 2;
    const satellites = ensure(svg, 'g', 'satellites')
      .selectAll<SVGGElement, Topic>('g.topic')
      .data<Topic>(current.topics as readonly Topic[], (t) => `${current.name}-${t[0]}`)
      .join(
        (enter) => {
          const g = enter.append('g').attr('class', 'topic').style('pointer-events', 'none');
          g.append('line').attr('class', 'spoke').style('stroke', 'var(--chart-selected-border)').attr('stroke-dasharray', '2 3');
          g.append('circle').attr('class', 'dot').style('stroke', 'var(--card)').attr('stroke-width', 2);
          g.append('text').attr('class', 'topic-label').style('font-size', '11px').style('fill', 'var(--ink)').style('paint-order', 'stroke').style('stroke', 'var(--card)').attr('stroke-width', 4).attr('stroke-linejoin', 'round');
          g.attr('transform', `translate(${center.x},${center.y}) scale(0.2)`).style('opacity', 0);
          return g;
        },
        (update) => update,
        (exit) => exit.transition('orbit').duration(motion(250)).style('opacity', 0).attr('transform', function () {
          return `${d3.select(this).attr('transform')} scale(0.2)`;
        }).remove(),
      );
    // Satellite labels pick the side (right, left, above, below) that covers the fewest bubbles,
    // dots and earlier labels, and stays inside the chart: neighbours can sit right next to the orbit.
    const obstacles = nodes.filter((n) => n.name !== current.name).map((n) => ({ x: n.x ?? 0, y: n.y ?? 0, r: n.r }));
    obstacles.push({ x: center.x, y: center.y, r: bubbleRadius(current.share) });
    const dots = current.topics.map((topic, i) => ({ x: center.x + Math.cos(angle(i)) * orbit, y: center.y + Math.sin(angle(i)) * orbit, r: topicRadius(topic[1]) }));
    const placed: Array<{ left: number; right: number; top: number; bottom: number }> = [];
    const LABEL_H = 14;
    const overlapCost = (box: { left: number; right: number; top: number; bottom: number }) => {
      let cost = 0;
      for (const c of [...obstacles, ...dots]) {
        const nx = Math.max(box.left, Math.min(c.x, box.right));
        const ny = Math.max(box.top, Math.min(c.y, box.bottom));
        const d = Math.hypot(nx - c.x, ny - c.y);
        if (d < c.r + 2) cost += c.r + 2 - d;
      }
      for (const b of placed) {
        const w = Math.min(box.right, b.right) - Math.max(box.left, b.left);
        const h = Math.min(box.bottom, b.bottom) - Math.max(box.top, b.top);
        if (w > 0 && h > 0) cost += w * h;
      }
      cost += Math.max(0, -box.left) * 20 + Math.max(0, box.right - width) * 20 + Math.max(0, -box.top) * 20 + Math.max(0, box.bottom - AXIS_Y) * 20;
      return cost;
    };

    satellites.each(function (topic, i) {
      const g = d3.select(this);
      const a = angle(i);
      const r = topicRadius(topic[1]);
      const dx = Math.cos(a) * orbit;
      const dy = Math.sin(a) * orbit;
      const inner = bubbleRadius(current.share) + 3;
      g.select('.spoke').attr('x1', Math.cos(a) * inner - dx).attr('y1', Math.sin(a) * inner - dy).attr('x2', -Math.cos(a) * r).attr('y2', -Math.sin(a) * r);
      g.select('.dot').attr('r', r).style('fill', indexColor(topic[2]));
      const label = g.select<SVGTextElement>('.topic-label').text(`${topic[0]} ${topic[1]}%`);
      const textW = label.node()!.getComputedTextLength();
      const sx = center.x + dx;
      const sy = center.y + dy;
      const natural = Math.cos(a) >= -0.1 ? 'right' : 'left';
      const sides = [natural, natural === 'right' ? 'left' : 'right', Math.sin(a) < 0 ? 'top' : 'bottom', Math.sin(a) < 0 ? 'bottom' : 'top'] as const;
      const candidates = sides.map((side) => {
        const pos =
          side === 'right' ? { x: r + 5, y: 0, anchor: 'start' } :
          side === 'left' ? { x: -r - 5, y: 0, anchor: 'end' } :
          side === 'top' ? { x: 0, y: -r - 10, anchor: 'middle' } :
          { x: 0, y: r + 10, anchor: 'middle' };
        const left = sx + pos.x - (pos.anchor === 'start' ? 0 : pos.anchor === 'end' ? textW : textW / 2);
        const box = { left, right: left + textW, top: sy + pos.y - LABEL_H / 2, bottom: sy + pos.y + LABEL_H / 2 };
        return { pos, box, cost: overlapCost(box) };
      });
      const best = candidates.reduce((min, c) => (c.cost < min.cost - 0.5 ? c : min));
      placed.push(best.box);
      label.attr('x', best.pos.x).attr('y', best.pos.y).attr('dy', '0.35em').attr('text-anchor', best.pos.anchor);
      g.transition('orbit')
        .delay(isFirst ? timing.delay(700) + timing.delay(i * 70) : motion(300 + i * 70))
        .duration(isFirst ? timing.duration(650) : motion(650))
        .ease(isFirst ? d3Ease(preset, d3.easeBackOut.overshoot(1.6)) : d3.easeBackOut.overshoot(1.6))
        .style('opacity', 1)
        .attr('transform', `translate(${sx},${sy}) scale(1)`);
    });
  }, [width, current, reactId, svgNode, preset]);

  return (
    <DemoCard
      animations={animations}
      title="買家網海興趣分析"
      source="原報告示意資料"
    >
      <p className="-mt-2 mb-3 text-xs text-muted-foreground">
        泡泡大小是佔比、左右位置是 Index；點選興趣大類，環繞的小圓是它的 Top 5 議題。
      </p>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div ref={wrapRef}>
          <svg
            ref={svgRef}
            role="group"
            aria-label="買家網海興趣大類：佔比與 Index"
            className="block overflow-visible"
          />
        </div>
        <BuyerInterestPanel selected={current} />
      </div>
    </DemoCard>
  );
}
