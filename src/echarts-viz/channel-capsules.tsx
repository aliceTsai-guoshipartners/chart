import type { CustomSeriesRenderItemAPI, CustomSeriesRenderItemParams, CustomSeriesRenderItemReturn, ECharts, EChartsOption } from 'echarts';
import { useMemo, useRef, useState } from 'react';

import { buyerConfig, CHANNEL_CATEGORIES } from '@/chart-data';
import { ChannelCategoryPanel, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { EChart } from '@/components/echart';
import { echartsEasing, ECHARTS_VIZ_PRESETS } from '@/echarts-viz/presets';
import { sheen, tooltipBase, useVizTheme } from '@/echarts-viz/theme';
import { entranceTiming, Segmented, SeriesKey } from '@/viz-ui';

const METRICS = {
  share: { max: 60, format: (v: number) => `${v.toFixed(1)}%`, brand: 'brand', bench: 'bench' },
  aov: { max: 900, format: (v: number) => `NT$${v}`, brand: 'brandAov', bench: 'benchAov' },
} as const;
type MetricKey = keyof typeof METRICS;
const METRIC_OPTIONS = [
  { key: 'share', label: '買家佔比' },
  { key: 'aov', label: '客單價' },
] as const;

const ROW_H = 58;
const HOVER_BAND = 'hover-band';
const GRID = { left: 96, right: 120, top: 24, bottom: 8 };
const INDEX_CAP = 200;

export function ChannelCapsulesCard() {
  const theme = useVizTheme();
  const [preset, animations] = useAnimationPreset(ECHARTS_VIZ_PRESETS);
  const [selected, setSelected] = useState(0);
  const [metricKey, setMetricKey] = useState<MetricKey>('share');
  const setters = useRef({ setSelected });

  const option = useMemo<EChartsOption>(() => {
    const timing = entranceTiming(preset);
    const metric = METRICS[metricKey];
    const renderItem = (params: CustomSeriesRenderItemParams, api: CustomSeriesRenderItemAPI): CustomSeriesRenderItemReturn => {
      const row = params.dataIndex;
      const d = CHANNEL_CATEGORIES[row]!;
      const coordSys = params.coordSys as unknown as { x: number; y: number; width: number; height: number };
      const [x0, cy] = api.coord([0, row]) as [number, number];
      const brandValue = d[metric.brand];
      const benchValue = d[metric.bench];
      const brandX = (api.coord([brandValue, row]) as [number, number])[0];
      const benchX = (api.coord([benchValue, row]) as [number, number])[0];
      const isSelected = row === selected;
      const ringX = coordSys.x + coordSys.width + 64;
      const indexAngle = (Math.min(d.index, INDEX_CAP) / INDEX_CAP) * Math.PI * 2;
      const up = d.index >= 100;
      // Bars grow out of the axis: width enters from 0 and later metric changes tween the shape.
      const grow = { enterFrom: { shape: { width: 0 } }, transition: ['shape' as const] };
      return {
        type: 'group',
        // The axis tooltip highlights the hovered item; its default emphasis filled the Index ring and
        // repainted the row background. Hover is drawn by the band instead.
        emphasisDisabled: true,
        children: [
          {
            type: 'rect',
            shape: { x: 4, y: cy - ROW_H / 2 + 4, width: ringX + 40, height: ROW_H - 8, r: 12 },
            // Swaps instantly: tweening fill from 'transparent' passes through grey, which read as a flash.
            style: { fill: theme.selected, stroke: theme.selectedBorder, lineWidth: 1 },
            invisible: !isSelected,
            transition: [],
            silent: true,
          },
          {
            type: 'rect',
            shape: { x: x0, y: cy - 12, width: Math.max(brandX - x0, 2), height: 12, r: 6 },
            style: { fill: sheen(buyerConfig.brand.color), shadowBlur: isSelected ? 12 : 4, shadowColor: 'rgba(22,135,231,.35)', shadowOffsetY: 2 },
            ...grow,
          },
          {
            // Glass highlight: a thin white stripe across the top third of the capsule.
            type: 'rect',
            shape: { x: x0 + 3, y: cy - 10.5, width: Math.max(brandX - x0 - 6, 0), height: 3, r: 1.5 },
            style: { fill: 'rgba(255,255,255,.45)' },
            ...grow,
            silent: true,
          },
          {
            type: 'rect',
            shape: { x: x0, y: cy + 4, width: Math.max(benchX - x0, 2), height: 8, r: 4 },
            style: { fill: sheen(buyerConfig.bench.color) },
            ...grow,
          },
          {
            type: 'text',
            x: brandX + 8,
            y: cy - 6,
            style: { text: metric.format(brandValue), fill: theme.brand, font: `600 12px ${theme.fontFamily}`, verticalAlign: 'middle' },
            enterFrom: { x: x0 + 8, style: { opacity: 0 } },
            silent: true,
          },
          {
            type: 'text',
            x: benchX + 8,
            y: cy + 8,
            style: { text: metric.format(benchValue), fill: theme.bench, font: `600 11px ${theme.fontFamily}`, verticalAlign: 'middle' },
            enterFrom: { x: x0 + 8, style: { opacity: 0 } },
            silent: true,
          },
          {
            type: 'circle',
            shape: { cx: ringX, cy, r: 16 },
            style: { fill: 'none', stroke: theme.track, lineWidth: 5 },
            silent: true,
          },
          {
            // Index ring: sweeps clockwise from 12 o'clock; a full turn is INDEX_CAP.
            type: 'sector',
            shape: { cx: ringX, cy, r0: 13.5, r: 18.5, startAngle: -Math.PI / 2, endAngle: -Math.PI / 2 + indexAngle, cornerRadius: 2.5, clockwise: true },
            style: { fill: up ? theme.brand : theme.muted },
            enterFrom: { shape: { endAngle: -Math.PI / 2 } },
            transition: ['shape'],
            silent: true,
          },
          {
            type: 'text',
            x: ringX,
            y: cy,
            style: { text: String(d.index), fill: theme.ink, font: `600 11px ${theme.fontFamily}`, align: 'center', verticalAlign: 'middle' },
            silent: true,
          },
        ],
      };
    };

    return {
      textStyle: { fontFamily: theme.fontFamily },
      animationDuration: timing.duration(1100),
      animationEasing: echartsEasing(preset, 'backOut'),
      animationDurationUpdate: 700,
      animationEasingUpdate: 'cubicInOut',
      grid: GRID,
      xAxis: {
        type: 'value',
        max: metric.max,
        position: 'top',
        splitNumber: 3,
        axisLabel: { color: theme.muted, fontSize: 11, formatter: (v: number) => (metricKey === 'share' ? `${v}%` : `NT$${v}`) },
        splitLine: { lineStyle: { color: theme.grid, type: [2, 4] } },
        axisLine: { show: false },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        // Above the custom series, so the row highlight doesn't cover the channel names.
        z: 5,
        data: CHANNEL_CATEGORIES.map((d) => d.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          margin: 80,
          align: 'left',
          formatter: (label: string) => (label === CHANNEL_CATEGORIES[selected]?.label ? `{on|${label}}` : `{off|${label}}`),
          rich: {
            on: { color: theme.ink, fontSize: 14, fontWeight: 700 },
            off: { color: theme.ink, fontSize: 14 },
          },
        },
      },
      graphic: {
        elements: [
          { type: 'text', right: 52, top: 4, style: { text: 'Index', fill: theme.muted, font: `11px ${theme.fontFamily}` } },
          // Hover band: ZRender moves it directly on mousemove (see onInit), so hovering never re-renders the option.
          // y, width and invisible are left out here, so a re-render after a click keeps the band where the pointer is.
          { type: 'rect', id: HOVER_BAND, z: -1, silent: true, shape: { x: 4, height: ROW_H - 8, r: 12 }, style: { fill: theme.hover } },
        ],
      },
      tooltip: {
        ...tooltipBase(theme),
        trigger: 'axis',
        axisPointer: { type: 'none' },
        formatter: (params) => {
          const d = CHANNEL_CATEGORIES[(params as Array<{ dataIndex: number }>)[0]!.dataIndex]!;
          return `<b>${d.label}・買家數</b><br/>${buyerConfig.brand.label}　${d.buyerCount.brand.toLocaleString()}<br/>${buyerConfig.bench.label}　${d.buyerCount.bench.toLocaleString()}`;
        },
      },
      series: [
        {
          type: 'custom',
          id: 'capsules',
          renderItem,
          animationDelay: (index: number) => timing.delay(index * 90),
          encode: { x: [1, 2], y: 0 },
          data: CHANNEL_CATEGORIES.map((d, i) => [i, d[metric.brand], d[metric.bench]]),
        },
      ],
    };
  }, [theme, selected, metricKey, preset]);

  // The whole row is the target, not just the capsules: ZRender reports the pointer anywhere in the
  // canvas and convertFromPixel maps its y to a row. Hover only moves the band; click sets React state.
  const onInit = (chart: ECharts) => {
    const zr = chart.getZr();
    let hoveredRow: number | null = null;
    const showBand = (row: number | null) => {
      if (row === hoveredRow) return;
      hoveredRow = row;
      const y = row === null ? 0 : (chart.convertToPixel({ seriesId: 'capsules' }, [0, row]) as [number, number])[1];
      chart.setOption({
        graphic: { elements: [{ id: HOVER_BAND, invisible: row === null, shape: { y: y - ROW_H / 2 + 4, width: chart.getWidth() - 8 - (GRID.right - 112) } }] },
      });
    };
    const rowAt = (x: number, y: number) => {
      if (y < GRID.top || y > chart.getHeight() - GRID.bottom || x > chart.getWidth()) return null;
      const [, row] = chart.convertFromPixel({ seriesId: 'capsules' }, [x, y]) as [number, number];
      const index = Math.round(row);
      return index >= 0 && index < CHANNEL_CATEGORIES.length ? index : null;
    };
    zr.on('mousemove', (event) => {
      const row = rowAt(event.offsetX, event.offsetY);
      zr.setCursorStyle(row === null ? 'default' : 'pointer');
      showBand(row);
    });
    zr.on('globalout', () => showBand(null));
    zr.on('click', (event) => {
      const row = rowAt(event.offsetX, event.offsetY);
      if (row !== null) setters.current.setSelected(row);
    });
  };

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
        <EChart
          option={option}
          onInit={onInit}
          style={{ height: GRID.top + GRID.bottom + ROW_H * CHANNEL_CATEGORIES.length }}
        />
        <ChannelCategoryPanel current={CHANNEL_CATEGORIES[selected]!} />
      </div>
    </DemoCard>
  );
}
