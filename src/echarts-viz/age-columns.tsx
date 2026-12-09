import type { CustomSeriesRenderItemAPI, CustomSeriesRenderItemParams, CustomSeriesRenderItemReturn, EChartsOption } from 'echarts';
import { useMemo, useState } from 'react';

import { AGE_DATA, ageGenderSplit, ageGenderText, buyerConfig, MALE_SHADE_WEIGHT } from '@/chart-data';
import type { BuyerKey } from '@/chart-data';
import { AgeGenderHint, AgeViewToggle, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import type { AgeView } from '@/chart-ui';
import { EChart, mixColor } from '@/components/echart';
import { echartsEasing, ECHARTS_VIZ_PRESETS } from '@/echarts-viz/presets';
import { sheen, stripeTile, tooltipBase, useVizTheme } from '@/echarts-viz/theme';
import { entranceTiming, GenderSummary } from '@/viz-ui';

const KEYS: readonly BuyerKey[] = ['brand', 'bench'];
const COLUMN_W = 22;
const PAIR_GAP = 6;
const SHARE_MAX = 36;

export function AgeColumnsCard() {
  const theme = useVizTheme();
  const [preset, animations] = useAnimationPreset(ECHARTS_VIZ_PRESETS);
  const [view, setView] = useState<AgeView>('total');

  const option = useMemo<EChartsOption>(() => {
    const timing = entranceTiming(preset);
    const colors = { brand: theme.brand, bench: theme.bench };
    const male = Object.fromEntries(
      KEYS.map((key) => [key, { image: stripeTile(colors[key], mixColor(colors[key], theme.card, MALE_SHADE_WEIGHT)), repeat: 'repeat' as const }]),
    ) as Record<BuyerKey, { image: HTMLCanvasElement; repeat: 'repeat' }>;

    // One group per age; each audience column is a female rect below a striped male rect.
    // Both views keep the same elements, so switching only tweens the boundary between them.
    const renderItem = (params: CustomSeriesRenderItemParams, api: CustomSeriesRenderItemAPI): CustomSeriesRenderItemReturn => {
      const row = AGE_DATA[params.dataIndex]!;
      const [cx, base] = api.coord([params.dataIndex, 0]) as [number, number];
      const children = KEYS.flatMap((key, k) => {
        const split = ageGenderSplit(row, key);
        const top = (api.coord([params.dataIndex, row[key]]) as [number, number])[1];
        const boundary = view === 'total' ? top : (api.coord([params.dataIndex, split.female]) as [number, number])[1];
        const x = cx + (k === 0 ? -COLUMN_W - PAIR_GAP / 2 : PAIR_GAP / 2);
        const radius = COLUMN_W / 2;
        return [
          {
            type: 'rect' as const,
            name: `${key}-female`,
            shape: { x, y: boundary, width: COLUMN_W, height: base - boundary, r: view === 'total' ? [radius, radius, 4, 4] : [0, 0, 4, 4] },
            style: { fill: sheen(colors[key], false) },
            enterFrom: { shape: { y: base, height: 0 } },
            transition: ['shape' as const],
          },
          {
            type: 'rect' as const,
            name: `${key}-male`,
            shape: { x, y: top, width: COLUMN_W, height: boundary - top, r: [radius, radius, 0, 0] },
            style: { fill: male[key], stroke: colors[key], lineWidth: view === 'total' ? 0 : 1 },
            enterFrom: { shape: { y: base, height: 0 } },
            transition: ['shape' as const],
          },
          {
            type: 'text' as const,
            name: `${key}-label`,
            x: x + COLUMN_W / 2,
            y: top - 8,
            style: { text: `${row[key]}%`, fill: colors[key], font: `600 11px ${theme.fontFamily}`, align: 'center' as const, verticalAlign: 'bottom' as const },
            enterFrom: { y: base - 8, style: { opacity: 0 } },
          },
        ];
      });
      return { type: 'group', children };
    };

    return {
      textStyle: { fontFamily: theme.fontFamily },
      animationDuration: timing.duration(1000),
      animationEasing: echartsEasing(preset, 'elasticOut'),
      animationDurationUpdate: 650,
      animationEasingUpdate: 'cubicInOut',
      grid: { left: 36, right: 8, top: 28, bottom: 30 },
      xAxis: {
        type: 'category',
        data: AGE_DATA.map((d) => d.group),
        axisLine: { lineStyle: { color: theme.grid } },
        axisTick: { show: false },
        axisLabel: { color: theme.ink, fontSize: 11, interval: 0 },
      },
      yAxis: {
        type: 'value',
        max: SHARE_MAX,
        interval: 12,
        axisLabel: { color: theme.muted, fontSize: 11, formatter: '{value}%' },
        splitLine: { lineStyle: { color: theme.grid, type: [2, 4] } },
      },
      tooltip: {
        ...tooltipBase(theme),
        trigger: 'axis',
        // axisPointer defaults to z 50, above the series; z 0 keeps the hover band behind the bars.
        axisPointer: { type: 'shadow', z: 0, shadowStyle: { color: theme.hover } },
        formatter: (params) => {
          const row = AGE_DATA[(params as Array<{ dataIndex: number }>)[0]!.dataIndex]!;
          return `<b>${row.group}</b><br/>${KEYS.map((key) => `<span style="color:${colors[key]}">●</span> ${buyerConfig[key].label}　${row[key]}%（${ageGenderText(row, key)}）`).join('<br/>')}`;
        },
      },
      series: [
        {
          type: 'custom',
          id: 'age',
          renderItem,
          animationDelay: (index: number) => timing.delay(index * 110),
          encode: { x: 0, y: [1, 2] },
          data: AGE_DATA.map((d, i) => [i, d.brand, d.bench]),
        },
      ],
    };
  }, [theme, view, preset]);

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
      <EChart
        option={option}
        style={{ height: 300 }}
      />
      <GenderSummary />
    </DemoCard>
  );
}
