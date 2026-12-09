import type { EChartsOption, LineSeriesOption } from 'echarts';
import { graphic } from 'echarts/core';
import { useMemo } from 'react';

import { FLAVOR_SERIES, FLAVOR_WEEKS } from '@/chart-data';
import { DemoCard, LegendToggle, useHiddenSet } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { EChart, mixColor, resolveColor } from '@/components/echart';
import { entranceTiming } from '@/viz-ui';
import { echartsEasing, ECHARTS_VIZ_PRESETS } from '@/echarts-viz/presets';
import { tooltipBase, useVizTheme } from '@/echarts-viz/theme';

const CHART_H = 380;
const GRID = { left: 40, right: 132, top: 24, bottom: 32 };
const Y_MAX = 50;
const LABEL_GAP = 15;

/**
 * endLabel ignores labelLayout's overlap handling, so spread the final labels here: walk them from
 * the top and push each one down until it clears the previous label by LABEL_GAP pixels.
 */
function endLabelOffsets(keys: ReadonlyArray<(typeof FLAVOR_SERIES)[number]['key']>) {
  const pxPerUnit = (CHART_H - GRID.top - GRID.bottom) / Y_MAX;
  const last = FLAVOR_WEEKS[FLAVOR_WEEKS.length - 1]!;
  const sorted = [...keys].sort((a, b) => last[b] - last[a]);
  const offsets = new Map<string, number>();
  let previous = -Infinity;
  for (const key of sorted) {
    const natural = (Y_MAX - last[key]) * pxPerUnit;
    const placed = Math.max(natural, previous + LABEL_GAP);
    offsets.set(key, placed - natural);
    previous = placed;
  }
  return offsets;
}

/**
 * Lines draw left to right while endLabel.valueAnimation counts each flavor's latest value
 * along with its line tip; hovering a line blurs the rest.
 */
export function FlavorRaceCard() {
  const theme = useVizTheme();
  const [preset, animations] = useAnimationPreset(ECHARTS_VIZ_PRESETS);
  const [hidden, toggle] = useHiddenSet();

  const option = useMemo<EChartsOption>(() => {
    const timing = entranceTiming(preset);
    const offsets = endLabelOffsets(FLAVOR_SERIES.filter((s) => !hidden.has(s.key)).map((s) => s.key));
    return {
      textStyle: { fontFamily: theme.fontFamily },
      animationDuration: timing.duration(2400),
      animationEasing: echartsEasing(preset, 'cubicOut'),
      grid: GRID,
      legend: { show: false, selected: Object.fromEntries(FLAVOR_SERIES.map((s) => [s.label, !hidden.has(s.key)])) },
      tooltip: {
        ...tooltipBase(theme),
        trigger: 'axis',
        order: 'valueDesc',
        axisPointer: { type: 'line', lineStyle: { color: theme.muted, type: [3, 3] }, label: { show: false } },
        valueFormatter: (value) => `${Number(value).toFixed(1)}%`,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: FLAVOR_WEEKS.map((w) => w.week),
        axisLine: { lineStyle: { color: theme.grid } },
        axisTick: { show: false },
        axisLabel: { color: theme.muted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        max: Y_MAX,
        axisLabel: { color: theme.muted, fontSize: 11, formatter: '{value}%' },
        splitLine: { lineStyle: { color: theme.grid, type: [2, 4] } },
      },
      series: FLAVOR_SERIES.map((s): LineSeriesOption => {
        const color = resolveColor(s.color);
        const dashed = 'dashed' in s && s.dashed;
        return {
          type: 'line',
          name: s.label,
          smooth: 0.35,
          showSymbol: false,
          symbolSize: 8,
          lineStyle: { width: 2.5, color, type: dashed ? [6, 4] : 'solid', shadowBlur: 8, shadowColor: mixColor(color, '#ffffff', 0.4), shadowOffsetY: 3 },
          itemStyle: { color },
          areaStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: `${color}33` },
              { offset: 1, color: `${color}00` },
            ]),
          },
          emphasis: { focus: 'series', lineStyle: { width: 3.5 } },
          blur: { lineStyle: { opacity: 0.12 }, areaStyle: { opacity: 0.02 } },
          endLabel: {
            show: true,
            valueAnimation: true,
            distance: 8,
            offset: [0, offsets.get(s.key) ?? 0],
            formatter: (params) => `{n|${s.label}} {v|${Number(params.value).toFixed(1)}%}`,
            rich: { n: { color, fontSize: 12, fontWeight: 600 }, v: { color: theme.ink, fontSize: 12 } },
          },
          data: FLAVOR_WEEKS.map((w) => w[s.key]),
        };
      }),
    };
  }, [theme, hidden, preset]);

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
      <EChart
        option={option}
        style={{ height: CHART_H }}
      />
    </DemoCard>
  );
}
