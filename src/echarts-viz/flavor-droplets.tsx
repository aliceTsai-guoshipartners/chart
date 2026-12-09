import type { EChartsOption } from 'echarts';
import { useMemo } from 'react';

import { FLAVOR_RANKING, FLAVOR_SERIES } from '@/chart-data';
import { DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { EChart, mixColor, resolveColor } from '@/components/echart';
import { entranceTiming } from '@/viz-ui';
import { echartsEasing, ECHARTS_VIZ_PRESETS } from '@/echarts-viz/presets';
import { tooltipBase, useVizTheme } from '@/echarts-viz/theme';

/** A droplet, pointing up: each repeated symbol is one unit of share. */
const DROP = 'path://M12 2C12 2 4 11.2 4 16a8 8 0 0 0 16 0C20 11.2 12 2 12 2z';
const SHARE_MAX = 50;
const ROW_H = 44;

const FLAVORS = FLAVOR_SERIES.map((series, index) => ({ ...series, ...FLAVOR_RANKING[index]! }));

export function FlavorDropletsCard() {
  const theme = useVizTheme();
  const [preset, animations] = useAnimationPreset(ECHARTS_VIZ_PRESETS);

  const option = useMemo<EChartsOption>(() => {
    const timing = entranceTiming(preset);
    const labels = FLAVORS.map((f) => f.label);
    const solid = FLAVORS.map((f) => resolveColor(f.color));
    return {
      textStyle: { fontFamily: theme.fontFamily },
      grid: { left: 120, right: 72, top: 8, bottom: 8 },
      xAxis: { type: 'value', max: SHARE_MAX, show: false },
      yAxis: {
        type: 'category',
        inverse: true,
        data: labels,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          margin: 108,
          align: 'left',
          formatter: (label: string, index: number) => `{rank|${FLAVORS[index]!.rank}}{name|${label}}`,
          rich: {
            rank: { width: 22, color: theme.muted, fontSize: 12 },
            name: { color: theme.ink, fontSize: 13, fontWeight: 500 },
          },
        },
      },
      tooltip: {
        ...tooltipBase(theme),
        trigger: 'axis',
        // axisPointer defaults to z 50, above the series; z 0 keeps the hover band behind the bars.
        axisPointer: { type: 'shadow', z: 0, shadowStyle: { color: theme.hover } },
        formatter: (params) => {
          const first = (params as Array<{ dataIndex: number }>)[0]!;
          const flavor = FLAVORS[first.dataIndex]!;
          return `<b>${flavor.label}</b>　${flavor.share.toFixed(1)}%<br/><span style="color:${theme.muted}">每滴代表 1% 銷售佔比</span>`;
        },
      },
      series: [
        {
          // Empty droplets fill the whole scale, so every row reads against the same 50 slots.
          type: 'pictorialBar',
          id: 'track',
          silent: true,
          animation: false,
          symbol: DROP,
          symbolRepeat: SHARE_MAX,
          symbolSize: [11, 15],
          symbolBoundingData: SHARE_MAX,
          itemStyle: { color: theme.track, opacity: 0.55 },
          data: FLAVORS.map(() => SHARE_MAX),
          z: 1,
        },
        {
          // Filled droplets: symbolClip cuts the last drop at the exact share, and each drop has its own delay.
          type: 'pictorialBar',
          id: 'share',
          symbol: DROP,
          symbolRepeat: SHARE_MAX,
          symbolSize: [11, 15],
          symbolClip: true,
          symbolBoundingData: SHARE_MAX,
          animationDuration: timing.duration(900),
          animationEasing: echartsEasing(preset, 'elasticOut'),
          animationDelay: (dataIndex: number, params?: { index: number }) => timing.delay(dataIndex * 90 + (params?.index ?? 0) * 22),
          // No focus/blur: with symbolClip, blurring faded the hovered row too. The axis band marks the row.
          emphasis: { scale: false },
          data: FLAVORS.map((f, i) => ({
            value: f.share,
            itemStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 1,
                y2: 0,
                colorStops: [
                  { offset: 0, color: mixColor(solid[i]!, '#ffffff', 0.55) },
                  { offset: 1, color: solid[i]! },
                ],
              },
              ...('dashed' in f && f.dashed ? { decal: { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [2, 3], rotation: Math.PI / 4, color: 'rgba(255,255,255,.55)' } } : {}),
            },
          })),
          z: 2,
        },
        {
          // Value labels ride on an invisible bar, so they sit right after the last filled drop.
          type: 'bar',
          id: 'labels',
          barGap: '-100%',
          silent: true,
          itemStyle: { color: 'transparent' },
          animationDuration: timing.duration(900),
          animationDelay: (index: number) => timing.delay(index * 140),
          label: {
            show: true,
            position: 'right',
            distance: 10,
            valueAnimation: true,
            formatter: (params) => `${Number(params.value).toFixed(1)}%`,
            color: theme.ink,
            fontWeight: 600,
            fontSize: 13,
          },
          data: FLAVORS.map((f) => f.share),
          z: 3,
        },
      ],
    };
  }, [theme, preset]);

  return (
    <DemoCard
      animations={animations}
      title="香味銷售佔比分佈"
      source="2026/07/01–09/30"
    >
      <p className="-mt-2 mb-2 text-xs text-muted-foreground">每一滴代表 1% 銷售佔比，最後一滴依小數裁切；「其他香味」以斜紋區分。</p>
      <EChart
        option={option}
        style={{ height: ROW_H * FLAVORS.length + 16 }}
      />
    </DemoCard>
  );
}
