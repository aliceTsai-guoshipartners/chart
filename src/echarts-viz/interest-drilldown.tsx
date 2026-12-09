import type { ECharts, EChartsOption } from 'echarts';
import { graphic } from 'echarts/core';
import { useMemo, useRef, useState } from 'react';

import { BUYER_INTEREST } from '@/chart-data';
import { BuyerInterestPanel, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { EChart, mixColor } from '@/components/echart';
import { entranceTiming } from '@/viz-ui';
import { echartsEasing, ECHARTS_VIZ_PRESETS } from '@/echarts-viz/presets';
import { tooltipBase, useVizTheme } from '@/echarts-viz/theme';
import type { VizTheme } from '@/echarts-viz/theme';

/** Index above 1 leans brand-blue, below 1 leans slate, matching the D3 version's encoding. */
function indexFill(theme: VizTheme, index: number) {
  const t = Math.max(0, Math.min(1, (index - 0.7) / 0.5));
  const top = mixColor(theme.brand, mixColor(theme.muted, theme.card, 0.8), t);
  return new graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: top },
    { offset: 1, color: mixColor(top, theme.card, 0.6) },
  ]);
}

/**
 * Overview bars carry `groupId: category`; the drilled series carries `dataGroupId: category`.
 * Universal Transition matches them and splits the clicked bar into its five topic bars, then merges back.
 */
export function InterestDrilldownCard() {
  const theme = useVizTheme();
  const [preset, animations] = useAnimationPreset(ECHARTS_VIZ_PRESETS);
  const [selected, setSelected] = useState(0);
  const [drilled, setDrilled] = useState(false);
  const setters = useRef({ setSelected, setDrilled });
  const current = BUYER_INTEREST[selected]!;

  const option = useMemo<EChartsOption>(() => {
    const timing = entranceTiming(preset);
    const transition = { enabled: true, divideShape: 'clone' as const };
    const common: EChartsOption = {
      textStyle: { fontFamily: theme.fontFamily },
      grid: { left: 40, right: 16, top: 56, bottom: 36 },
      yAxis: {
        type: 'value',
        max: 100,
        axisLabel: { color: theme.muted, fontSize: 11, formatter: '{value}%' },
        splitLine: { lineStyle: { color: theme.grid, type: [2, 4] } },
      },
      tooltip: { ...tooltipBase(theme), trigger: 'item' },
      animationDurationUpdate: 700,
      animationEasingUpdate: 'cubicInOut',
    };
    const axis = (labels: string[]) => ({
      type: 'category' as const,
      data: labels,
      axisLine: { lineStyle: { color: theme.grid } },
      axisTick: { show: false },
      axisLabel: { color: theme.ink, fontSize: 12, interval: 0 },
    });
    const label = {
      show: true,
      position: 'top' as const,
      color: theme.ink,
      fontSize: 12,
      fontWeight: 600 as const,
      formatter: (params: { data: unknown }) => {
        const d = params.data as { value: number; index: number };
        return `{v|${d.value}%}\n{i|Index ${d.index.toFixed(2)}}`;
      },
      rich: { v: { fontSize: 13, fontWeight: 600, color: theme.ink }, i: { fontSize: 10, color: theme.muted, padding: [2, 0, 0, 0] } },
    };

    if (!drilled) {
      return {
        ...common,
        xAxis: axis(BUYER_INTEREST.map((d) => d.name)),
        graphic: [
          {
            type: 'text',
            left: 0,
            top: 4,
            style: { text: '點選長條展開 Top 5 興趣議題', fill: theme.muted, font: `12px ${theme.fontFamily}` },
          },
        ],
        series: [
          {
            type: 'bar',
            id: 'interest',
            barWidth: '46%',
            universalTransition: transition,
            animationDuration: timing.duration(1000),
            animationEasing: echartsEasing(preset, 'elasticOut'),
            animationDelay: (index: number) => timing.delay(index * 110),
            label,
            itemStyle: { borderRadius: [10, 10, 4, 4] },
            emphasis: { itemStyle: { shadowBlur: 16, shadowColor: 'rgba(22,135,231,.35)' } },
            tooltip: { formatter: (params) => `<b>${(params as { name: string }).name}</b><br/>點選展開興趣議題` },
            data: BUYER_INTEREST.map((d, i) => ({
              value: d.share,
              index: d.index,
              groupId: d.name,
              itemStyle: { color: indexFill(theme, d.index), borderColor: i === selected ? theme.ink : 'transparent', borderWidth: i === selected ? 1.5 : 0 },
            })),
          },
        ],
      };
    }

    return {
      ...common,
      xAxis: axis(current.topics.map((t) => t[0])),
      graphic: [
        {
          // A graphic button, drawn and hit-tested by ZRender inside the canvas.
          type: 'group',
          left: 0,
          top: 0,
          onclick: () => setters.current.setDrilled(false),
          children: [
            { type: 'rect', shape: { width: 92, height: 28, r: 14 }, style: { fill: theme.card, stroke: theme.grid, lineWidth: 1 }, cursor: 'pointer' },
            { type: 'text', x: 14, y: 8, style: { text: '← 返回大類', fill: theme.ink, font: `12px ${theme.fontFamily}` }, cursor: 'pointer' },
          ],
        },
        {
          type: 'text',
          left: 108,
          top: 7,
          style: { text: `${current.name}・Top 5 興趣議題`, fill: theme.ink, font: `600 13px ${theme.fontFamily}` },
        },
      ],
      series: [
        {
          type: 'bar',
          id: 'interest',
          dataGroupId: current.name,
          barWidth: '46%',
          universalTransition: transition,
          label,
          itemStyle: { borderRadius: [10, 10, 4, 4] },
          tooltip: { formatter: (params) => `<b>${(params as { name: string }).name}</b>` },
          data: current.topics.map(([, share, index]) => ({ value: share, index, itemStyle: { color: indexFill(theme, index) } })),
        },
      ],
    };
  }, [theme, drilled, current, selected, preset]);

  const onInit = (chart: ECharts) => {
    chart.on('click', { seriesId: 'interest' }, (params) => {
      const data = params.data as { groupId?: string };
      if (!data.groupId) return;
      setters.current.setSelected(BUYER_INTEREST.findIndex((d) => d.name === data.groupId));
      setters.current.setDrilled(true);
    });
  };

  return (
    <DemoCard
      animations={animations}
      title="買家網海興趣分析"
      source="原報告示意資料"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <EChart
          option={option}
          onInit={onInit}
          replaceMerge={['xAxis', 'series', 'graphic']}
          style={{ height: 360 }}
        />
        <BuyerInterestPanel selected={current} />
      </div>
    </DemoCard>
  );
}
