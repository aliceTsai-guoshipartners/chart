import * as d3 from 'd3';
import { useEffect, useId, useState } from 'react';

import { AGE_DATA, ageGenderSplit, ageGenderText, buyerConfig, maleShade } from '@/chart-data';
import type { AgeRow, BuyerKey } from '@/chart-data';
import { AgeGenderHint, AgeViewToggle, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import type { AgeView } from '@/chart-ui';
import { d3Ease, D3_PRESETS } from '@/d3/presets';
import { ensure, ensureStripes, isEntrance } from '@/d3/svg';
import { ChartTooltip, entranceTiming, GenderSummary, motion, svgId, useElementWidth, useSvgNode } from '@/viz-ui';
import type { TooltipState } from '@/viz-ui';

const ROW_H = 34;
const BAR_H = 20;
const CENTER_W = 76;
const TOP = 30;
const VALUE_PAD = 44;
const SHARE_MAX = 35;
const SIDES: ReadonlyArray<{ key: BuyerKey; dir: -1 | 1 }> = [
  { key: 'brand', dir: -1 },
  { key: 'bench', dir: 1 },
];
/** Youngest at the bottom, like a population pyramid. */
const ROWS = [...AGE_DATA].reverse();

export function AgePyramidCard() {
  const reactId = useId();
  const [svgNode, svgRef] = useSvgNode();
  const [preset, animations] = useAnimationPreset(D3_PRESETS);
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [view, setView] = useState<AgeView>('total');
  const [tip, setTip] = useState<TooltipState>(null);

  useEffect(() => {
    if (!svgNode || !width) return;
    const height = TOP + ROWS.length * ROW_H + 8;
    const svg = d3.select(svgNode).attr('width', width).attr('height', height);
    const isFirst = isEntrance(svg);
    const timing = entranceTiming(preset);
    const mid = width / 2;
    const span = d3.scaleLinear([0, SHARE_MAX], [0, mid - CENTER_W / 2 - VALUE_PAD]);
    const edge = (dir: -1 | 1) => mid + (dir * CENTER_W) / 2;

    for (const { key, dir } of SIDES) {
      ensure(svg, 'text', `head-${key}`)
        .attr('x', edge(dir))
        .attr('y', 12)
        .attr('text-anchor', dir < 0 ? 'end' : 'start')
        .style('font-size', '12px')
        .style('font-weight', 600)
        .style('fill', buyerConfig[key].color)
        .text(dir < 0 ? `◀ ${buyerConfig[key].label}` : `${buyerConfig[key].label} ▶`);
      ensureStripes(svg, svgId(reactId, `male-${key}`), buyerConfig[key].color, maleShade(buyerConfig[key].color), 4);
    }

    const rows = ensure(svg, 'g', 'rows')
      .selectAll<SVGGElement, AgeRow>('g.row')
      .data(ROWS, (d) => d.group)
      .join((enter) => {
        const g = enter.append('g').attr('class', 'row');
        g.append('rect').attr('class', 'hover-band').attr('rx', 6).style('fill', 'var(--chart-hover)').style('opacity', 0);
        g.append('text').attr('class', 'age').attr('text-anchor', 'middle').attr('dy', '0.35em').style('font-size', '12px').style('fill', 'var(--ink)');
        for (const { key } of SIDES) {
          const side = g.append('g').attr('class', `side ${key}`);
          side.append('rect').attr('class', 'female').attr('height', BAR_H).attr('y', -BAR_H / 2).style('fill', buyerConfig[key].color);
          side.append('rect').attr('class', 'male').attr('height', BAR_H).attr('y', -BAR_H / 2);
          side.append('text').attr('class', 'value').attr('dy', '0.35em').style('font-size', '12px').style('font-weight', 600).style('font-variant-numeric', 'tabular-nums').style('fill', 'var(--ink)');
          side.append('text').attr('class', 'split').attr('dy', '0.35em').style('font-size', '10px').style('fill', 'white').style('font-variant-numeric', 'tabular-nums');
        }
        return g;
      });

    rows.attr('transform', (_, i) => `translate(0,${TOP + i * ROW_H + ROW_H / 2})`);
    rows.select('.hover-band').attr('x', 0).attr('y', -ROW_H / 2 + 2).attr('width', width).attr('height', ROW_H - 4);
    rows.select('.age').attr('x', mid).text((d) => d.group);

    rows.each(function (d, rowIndex) {
      const row = d3.select(this);
      for (const { key, dir } of SIDES) {
        const side = row.select(`.side.${key}`);
        const total = span(d[key]);
        const split = ageGenderSplit(d, key);
        const femaleW = view === 'total' ? total : span(split.female);
        const maleW = view === 'total' ? 0 : span(split.male);
        const x0 = edge(dir);
        // Bars grow away from the center; for the left side that means the rect's x moves left as width grows.
        const xFor = (offset: number, w: number) => (dir < 0 ? x0 - offset - w : x0 + offset);
        const female = side.select('.female');
        const male = side.select('.male').style('fill', `url(#${svgId(reactId, `male-${key}`)})`);
        if (isFirst) {
          female.attr('x', x0).attr('width', 0);
          male.attr('x', x0).attr('width', 0);
        }
        const transition = side
          .transition('bars')
          .delay(isFirst ? timing.delay((ROWS.length - 1 - rowIndex) * 90) : 0)
          .duration(isFirst ? timing.duration(900) : motion(650))
          .ease(isFirst ? d3Ease(preset, d3.easeExpOut) : d3.easeCubicInOut);
        transition.select('.female').attr('x', xFor(0, femaleW)).attr('width', femaleW).attr('rx', view === 'total' ? 5 : 0);
        transition.select('.male').attr('x', xFor(femaleW, maleW)).attr('width', maleW);
        side
          .select('.value')
          .attr('text-anchor', dir < 0 ? 'end' : 'start')
          .transition('bars')
          .delay(isFirst ? timing.delay((ROWS.length - 1 - rowIndex) * 90) : 0)
          .duration(isFirst ? timing.duration(900) : motion(650))
          .ease(isFirst ? d3Ease(preset, d3.easeExpOut) : d3.easeCubicInOut)
          .attr('x', x0 + dir * (total + 6))
          .textTween(function () {
            const node = this as SVGTextElement;
            const previous = Number(node.getAttribute('data-value') ?? 0);
            node.setAttribute('data-value', String(d[key]));
            return (t) => `${Math.round(d3.interpolateNumber(previous, d[key])(t))}%`;
          });
        // Female share inside the solid part, only where the bar is wide enough to hold it.
        side
          .select('.split')
          .attr('text-anchor', 'middle')
          .attr('x', x0 + dir * (span(split.female) / 2))
          .text(`女 ${d.female[key]}%`)
          .transition('split')
          .duration(motion(300))
          .delay(view === 'gender' ? motion(450) : 0)
          .style('opacity', view === 'gender' && span(split.female) > 52 ? 1 : 0);
      }
    });

    rows
      .on('mouseenter', function (_, d) {
        d3.select(this).select('.hover-band').transition().duration(motion(150)).style('opacity', 1);
        const i = ROWS.indexOf(d);
        setTip({
          x: mid,
          y: TOP + i * ROW_H + 4,
          title: d.group,
          rows: SIDES.map(({ key }) => ({ color: buyerConfig[key].color, label: buyerConfig[key].label, value: `${d[key]}%（${ageGenderText(d, key)}）` })),
        });
      })
      .on('mouseleave', function () {
        d3.select(this).select('.hover-band').transition().duration(motion(200)).style('opacity', 0);
        setTip(null);
      });
  }, [width, view, reactId, svgNode, preset]);

  return (
    <DemoCard
      animations={animations}
      title="年齡分佈"
      source="AgentIQ 01 買家購買輪廓"
    >
      <AgeViewToggle
        value={view}
        onChange={setView}
      />
      <AgeGenderHint visible={view === 'gender'} />
      <div
        ref={wrapRef}
        className="relative"
      >
        <svg
          ref={svgRef}
          role="img"
          aria-label="年齡分佈：橘子工坊買家與同品類買家"
          className="block overflow-visible"
        />
        <ChartTooltip tip={tip} />
      </div>
      <GenderSummary />
    </DemoCard>
  );
}
