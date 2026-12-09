import type { BarSeriesOption, CustomSeriesOption, ECharts, EChartsOption, PieSeriesOption } from 'echarts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { graphic } from 'echarts/core';

import {
  AGE_DATA,
  BRAND_SALES_METRIC,
  BRAND_SALES_PERIOD,
  BRAND_SALES_SHARE,
  ageGenderSplit,
  ageGenderText,
  BUYER_INTEREST,
  buyerConfig,
  CHANNEL_CATEGORIES,
  CHANNEL_SHARE,
  FLAVOR_RANKING,
  FLAVOR_SERIES,
  FLAVOR_WEEKS,
  HEATMAP_DATA,
  HEATMAP_FUNCTIONS,
  HEATMAP_FULL_RANGE,
  HEATMAP_MAX,
  HEATMAP_MIN_STRENGTH,
  HEATMAP_RANKING,
  heatmapCellLabel,
  heatmapStrength,
  isInHeatmapRange,
  MALE_SHADE_WEIGHT,
  MALE_STRIPE,
} from '@/chart-data';
import type { HeatmapRange } from '@/chart-data';
import {
  AgeGenderHint,
  AgeViewToggle,
  BrandShareLegend,
  BuyerInterestHeader,
  BuyerInterestPanel,
  ChannelCategoryPanel,
  ChannelBrandSplitList,
  CELL_CROWN_SHIFT,
  CELL_CROWN_SIZE,
  ChannelBrandSplitSummary,
  CROWN_COLOR,
  CROWN_PATH,
  DemoCard,
  HeatmapScopeNote,
  HeatmapSidePanel,
  LegendToggle,
  PageHeader,
  useHiddenSet,
} from '@/chart-ui';
import type { AgeView } from '@/chart-ui';
import { cssToken, EChart, mixColor, resolveColor } from '@/components/echart';
import {
  AGE_PRESETS,
  applyPreset,
  BAR_PRESETS,
  CHANNEL_CATEGORY_PRESETS,
  HEATMAP_PRESETS,
  LINE_PRESETS,
  PIE_PRESETS,
  useAnimationPreset,
} from '@/echarts-animation';
import type { AnimationPreset } from '@/echarts-animation';

const HBAR_SIZE = 8;
const HBAR_RADIUS = 4;
const ROW_LABEL_X = 12;
const ROW_LABEL_RANK_WIDTH = 20;
const ROW_RADIUS = 9;

function readTheme() {
  return {
    ink: cssToken('--ink'),
    muted: cssToken('--ink-muted'),
    card: cssToken('--card'),
    grid: cssToken('--grid'),
    hover: cssToken('--chart-hover'),
    hoverBorder: cssToken('--chart-hover-border'),
    selected: cssToken('--chart-selected'),
    selectedBorder: cssToken('--chart-selected-border'),
    track: cssToken('--chart-track'),
    brand: cssToken('--series-brand'),
    bench: cssToken('--series-bench'),
    heatmapHigh: cssToken('--heatmap-high'),
    heatmapLow: cssToken('--heatmap-low'),
    heatmapOff: cssToken('--heatmap-off'),
    heatmapInkOnDark: cssToken('--heatmap-ink-on-dark'),
    fontFamily: getComputedStyle(document.body).fontFamily,
  };
}
type Theme = ReturnType<typeof readTheme>;

function useTheme() {
  return useMemo(readTheme, []);
}

/** `color-mix(in oklab, color 60%, black)` used for selected outlines, approximated in sRGB. */
function selectedOutline(color: string) {
  return mixColor(color, '#000000', 0.6);
}

/**
 * A silent pie drawn over the real one that only strokes the selected slice. A border on the slice
 * itself loses its radial edges to the next slices' card-colored borders, which ECharts draws later.
 */
function selectedSliceSeries(colors: readonly string[], values: readonly number[], selected: number): PieSeriesOption {
  return {
    type: 'pie',
    id: 'selected-outline',
    radius: [58, 96],
    startAngle: 90,
    animationDuration: 1000,
    silent: true,
    label: { show: false },
    emphasis: { disabled: true },
    blur: { itemStyle: { opacity: 1 } },
    data: values.map((value, index) => ({
      value,
      itemStyle:
        index === selected
          ? { color: 'transparent', borderColor: selectedOutline(colors[index] ?? '#000000'), borderWidth: 3 }
          : { color: 'transparent', borderWidth: 0 },
    })),
  };
}

// ---------- shared option pieces ----------

function baseOption(theme: Theme): EChartsOption {
  return {
    textStyle: { fontFamily: theme.fontFamily },
    tooltip: {
      backgroundColor: 'transparent',
      borderWidth: 0,
      padding: 0,
      extraCssText: 'box-shadow:none;',
      textStyle: { fontFamily: theme.fontFamily },
      transitionDuration: 0.2,
    },
  };
}

function tickStyle(theme: Theme) {
  return { color: theme.muted, fontSize: 12 };
}

/** Same markup and classes as ChartTooltipContent, so both pages share one tooltip look. */
function tooltipHtml(title: string | undefined, rows: string) {
  return `<div class="grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs text-ink shadow-xl">${
    title ? `<div class="font-medium">${title}</div>` : ''
  }<div class="grid gap-1.5">${rows}</div></div>`;
}

function seriesRowHtml(color: string, label: string, value: string) {
  return `<div class="flex w-full items-center justify-between gap-4"><span class="flex items-center gap-1.5 text-muted-foreground"><i class="block size-2 shrink-0 rounded-full" style="background:${color}"></i>${label}</span><span class="font-medium tabular-nums">${value}</span></div>`;
}

function textRowHtml(text: string) {
  return `<div class="flex w-full items-center gap-2">${text}</div>`;
}

type AxisTooltipItem = { seriesName?: string; seriesId?: string; dataIndex: number; color?: unknown; value?: unknown };

function rowLabelAxis(theme: Theme, labels: readonly string[], gridLeft: number, ranks?: readonly string[]) {
  const text = { color: theme.ink, fontSize: 13, fontWeight: 500 as const };
  return {
    type: 'category' as const,
    data: [...labels],
    inverse: true,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      align: 'left' as const,
      margin: gridLeft - ROW_LABEL_X,
      formatter: (value: string, index: number) =>
        ranks ? `{rank|${ranks[index] ?? ''}}{label|${value}}` : `{label|${value}}`,
      rich: { rank: { ...text, color: theme.muted, width: ROW_LABEL_RANK_WIDTH }, label: text },
    },
  };
}

/** Rounded row band drawn behind the bars, like the Recharts ReferenceArea shape. */
type RowLayout = { from: 'edge' | 'plot'; rightPad: number; inset: number };

function rowBackgroundSeries(
  rows: ReadonlyArray<{ index: number | undefined; fill: string; stroke?: string }>,
  { from, rightPad, inset }: RowLayout,
): CustomSeriesOption {
  const visible = rows.filter((row) => row.index !== undefined);
  return {
    type: 'custom',
    id: 'row-background',
    name: 'row-background',
    silent: true,
    clip: false,
    animation: false,
    z: 0,
    tooltip: { show: false },
    data: visible.map((row) => [0, row.index!]),
    renderItem: (params, api) => {
      const row = visible[params.dataIndex];
      if (!row) return null;
      const [, cy = 0] = api.coord([0, Number(api.value(1))]);
      const band = (api.size!([0, 1]) as number[])[1] ?? 0;
      const plot = params.coordSys as unknown as { x: number; width: number };
      const x = from === 'edge' ? 1 : plot.x;
      return {
        type: 'rect',
        shape: {
          x,
          y: cy - band / 2 + inset,
          width: plot.x + plot.width + rightPad - x,
          height: band - inset * 2,
          r: ROW_RADIUS,
        },
        style: { fill: row.fill, stroke: row.stroke ?? 'none', lineWidth: 1 },
      };
    },
  };
}

/**
 * Invisible bar stacked on top of a 0–100 bar: it always ends at the plot's right edge,
 * so its label lands in a fixed column like the Recharts BarEndShareLabel.
 */
function endLabelSeries(
  name: string,
  values: readonly number[],
  formatter: (index: number) => string,
  rich: Record<string, object>,
) {
  return {
    type: 'bar' as const,
    id: `${name}-end-label`,
    name,
    stack: name,
    data: values.map((value) => 100 - value),
    barWidth: HBAR_SIZE,
    itemStyle: { color: 'transparent' },
    silent: true,
    animation: false,
    tooltip: { show: false },
    emphasis: { disabled: true },
    label: {
      show: true,
      position: 'right' as const,
      distance: 0,
      formatter: (params: { dataIndex: number }) => formatter(params.dataIndex),
      rich,
    },
  };
}

function shareRich(theme: Theme, width: number) {
  return { v: { width, align: 'right', color: theme.ink, fontSize: 13, fontWeight: 700 } };
}

type RowHover = { fill: string; layout: RowLayout; isSelected?: (row: number) => boolean };

/**
 * Hover / click a whole row inside the plot, like Recharts' activeTooltipIndex.
 * The hover band is a zrender rect drawn straight onto the chart instead of React state: any
 * setOption while the entrance animation runs, even one touching only the background series,
 * interrupts the bars' animation. The plot's x axis must span 0–100, as on every row chart here.
 */
function bindRowPointer(chart: ECharts, { hover, onSelect }: { hover: RowHover; onSelect?: (index: number) => void }) {
  const rowAt = (x: number, y: number) => {
    if (!chart.containPixel({ gridIndex: 0 }, [x, y])) return undefined;
    const [, row] = chart.convertFromPixel({ gridIndex: 0 }, [x, y]) as number[];
    return row === undefined ? undefined : Math.round(row);
  };
  const zr = chart.getZr();
  const band = new graphic.Rect({ silent: true, z: 0, z2: -1, invisible: true, style: { fill: hover.fill } });
  zr.add(band);
  const showBand = (row: number | undefined) => {
    if (row === undefined || hover.isSelected?.(row)) {
      band.attr('invisible', true);
      return;
    }
    const [left = 0, cy = 0] = chart.convertToPixel({ gridIndex: 0 }, [0, row]) as number[];
    const [right = 0, next = 0] = chart.convertToPixel({ gridIndex: 0 }, [100, row + 1]) as number[];
    const height = Math.abs(next - cy);
    const { from, rightPad, inset } = hover.layout;
    const x = from === 'edge' ? 1 : left;
    band.attr({
      invisible: false,
      shape: { x, y: cy - height / 2 + inset, width: right + rightPad - x, height: height - inset * 2, r: ROW_RADIUS },
    });
  };
  zr.on('mousemove', (event) => {
    const row = rowAt(event.offsetX, event.offsetY);
    showBand(row);
    if (row !== undefined && onSelect) zr.setCursorStyle('pointer');
  });
  zr.on('globalout', () => showBand(undefined));
  zr.on('click', (event) => {
    const row = rowAt(event.offsetX, event.offsetY);
    if (row === undefined) return;
    onSelect?.(row);
    band.attr('invisible', true);
  });
}

/** Lets a handler bound once in onInit read the latest selected row. */
function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}

// ---------- page ----------

export default function EchartsDemoPage() {
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="h-dvh overflow-y-auto bg-page p-8 text-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <PageHeader
          title="AgentIQ 圖表雛形（ECharts）"
          onReplay={() => setReplayKey((k) => k + 1)}
        />
        <div
          key={replayKey}
          className="flex flex-col gap-6"
        >
          <ChannelCategoryCard />
          <FlavorRankingCard />
          <BuyerInterestCard />
          <div className="grid gap-6 lg:grid-cols-2">
            <AgeCard />
            <BrandShareCard />
          </div>
          <ChannelShareCard />
          <FlavorTrendCard />
          <FlavorHeatmapCard />
        </div>
      </div>
    </div>
  );
}

const BUYER_KEYS = ['brand', 'bench'] as const;
const BUYER_LEGEND = BUYER_KEYS.map((key) => ({ key, label: buyerConfig[key].label, color: buyerConfig[key].color }));

function legendSelected(keys: readonly string[], hidden: ReadonlySet<string>) {
  return { show: false, selected: Object.fromEntries(keys.map((key) => [key, !hidden.has(key)])) };
}

const CHANNEL_ROW_HEIGHT = 64;
const CHANNEL_GRID_LEFT = 88;
const CHANNEL_GRID_RIGHT = 48;

const CHANNEL_ROW_LAYOUT: RowLayout = { from: 'edge', rightPad: 46, inset: 4 };

function ChannelCategoryCard() {
  const theme = useTheme();
  const [preset, animations] = useAnimationPreset(CHANNEL_CATEGORY_PRESETS);
  const [hidden, toggle] = useHiddenSet();
  const [selected, setSelected] = useState(0);
  const selectedRef = useLatest(selected);
  const current = CHANNEL_CATEGORIES[selected];

  const option = useMemo<EChartsOption>(
    () =>
      applyPreset(
        {
          ...baseOption(theme),
          animationDuration: 800,
          legend: legendSelected(BUYER_KEYS, hidden),
          grid: { left: CHANNEL_GRID_LEFT, right: CHANNEL_GRID_RIGHT, top: 0, bottom: 0, outerBoundsMode: 'none' },
          xAxis: { type: 'value', min: 0, max: 100, show: false },
          yAxis: {
            ...rowLabelAxis(theme, CHANNEL_CATEGORIES.map((c) => c.label), CHANNEL_GRID_LEFT),
            triggerEvent: true,
          },
          tooltip: { show: false },
          series: [
            rowBackgroundSeries([{ index: selected, fill: theme.selected, stroke: theme.selectedBorder }], CHANNEL_ROW_LAYOUT),
            ...BUYER_KEYS.flatMap((key) => {
              const values = CHANNEL_CATEGORIES.map((c) => c[key]);
              return [
                {
                  type: 'bar' as const,
                  id: key,
                  name: key,
                  stack: key,
                  data: values,
                  barWidth: HBAR_SIZE,
                  barGap: '75%',
                  barMinHeight: 1,
                  itemStyle: { color: theme[key], borderRadius: HBAR_RADIUS },
                  showBackground: true,
                  backgroundStyle: { color: theme.track, borderRadius: HBAR_RADIUS },
                  emphasis: { disabled: true },
                },
                endLabelSeries(key, values, (i) => `{v|${(values[i] ?? 0).toFixed(0)}%}`, shareRich(theme, 42)),
              ];
            }),
          ],
        },
        preset,
      ),
    [theme, hidden, selected, preset],
  );

  if (!current) return null;

  return (
    <DemoCard
      animations={animations}
      title="通路分類分析"
      source="AgentIQ 02 通路行為分析"
    >
      <div className="grid gap-6 md:grid-cols-[1fr_280px]">
        <div>
          <LegendToggle
            items={BUYER_LEGEND}
            hidden={hidden}
            onToggle={toggle}
          />
          <EChart
            option={option}
            className="w-full"
            style={{ height: CHANNEL_CATEGORIES.length * CHANNEL_ROW_HEIGHT }}
            onInit={(chart) => {
              bindRowPointer(chart, {
                hover: { fill: theme.hover, layout: CHANNEL_ROW_LAYOUT, isSelected: (row) => row === selectedRef.current },
                onSelect: setSelected,
              });
              chart.on('click', 'yAxis', (params) => {
                const index = CHANNEL_CATEGORIES.findIndex((c) => c.label === (params as { value?: string }).value);
                if (index >= 0) setSelected(index);
              });
            }}
          />
        </div>
        <ChannelCategoryPanel current={current} />
      </div>
    </DemoCard>
  );
}

const RANKING_GRID_LEFT = 116;
const RANKING_GRID_RIGHT = 52;

function FlavorRankingCard() {
  const theme = useTheme();
  const [preset, animations] = useAnimationPreset(BAR_PRESETS);
  const values = FLAVOR_RANKING.map((d) => d.share);

  const option = useMemo<EChartsOption>(
    () =>
      applyPreset(
        {
          ...baseOption(theme),
          animationDuration: 800,
          grid: { left: RANKING_GRID_LEFT, right: RANKING_GRID_RIGHT, top: 0, bottom: 0, outerBoundsMode: 'none' },
          xAxis: { type: 'value', min: 0, max: 100, show: false },
          yAxis: rowLabelAxis(
            theme,
            FLAVOR_RANKING.map((d) => d.label),
            RANKING_GRID_LEFT,
            FLAVOR_RANKING.map((d) => d.rank),
          ),
          tooltip: { show: false },
          series: [
            {
              type: 'bar',
              id: 'share',
              name: 'share',
              stack: 'share',
              data: FLAVOR_RANKING.map((d) => ({ value: d.share, itemStyle: { color: resolveColor(d.fill) } })),
              barWidth: HBAR_SIZE,
              itemStyle: { borderRadius: HBAR_RADIUS },
              showBackground: true,
              backgroundStyle: { color: theme.track, borderRadius: HBAR_RADIUS },
              emphasis: { disabled: true },
            },
            endLabelSeries('share', values, (i) => `{v|${(values[i] ?? 0).toFixed(1)}%}`, shareRich(theme, 52)),
          ],
        },
        preset,
      ),
    [theme, values, preset],
  );

  return (
    <DemoCard
      animations={animations}
      title="香味銷售佔比分佈"
      source="2026/07/01–09/30"
    >
      <EChart
        option={option}
        className="h-72 w-full"
        onInit={(chart) => bindRowPointer(chart, { hover: { fill: theme.hover, layout: { from: 'plot', rightPad: 0, inset: 0 } } })}
      />
    </DemoCard>
  );
}

const BUYER_INTEREST_ROW_HEIGHT = 48;
const BUYER_INTEREST_LEFT = 116;
const BUYER_INTEREST_RIGHT = 124;
const BUYER_INTEREST_ROW_LAYOUT: RowLayout = { from: 'edge', rightPad: BUYER_INTEREST_RIGHT - 2, inset: 4 };

function BuyerInterestCard() {
  const theme = useTheme();
  const [preset, animations] = useAnimationPreset(BAR_PRESETS);
  const [selectedIndex, setSelected] = useState(0);
  const selectedRef = useLatest(selectedIndex);
  const selected = BUYER_INTEREST[selectedIndex] ?? BUYER_INTEREST[0];
  const values = BUYER_INTEREST.map((d) => d.share);

  const option = useMemo<EChartsOption>(
    () =>
      applyPreset(
        {
          ...baseOption(theme),
          animationDuration: 800,
          grid: { left: BUYER_INTEREST_LEFT, right: BUYER_INTEREST_RIGHT, top: 0, bottom: 0, outerBoundsMode: 'none' },
          xAxis: { type: 'value', min: 0, max: 100, show: false },
          yAxis: rowLabelAxis(
            theme,
            BUYER_INTEREST.map((d) => d.name),
            BUYER_INTEREST_LEFT,
            BUYER_INTEREST.map((_, i) => String(i + 1)),
          ),
          tooltip: { show: false },
          series: [
            rowBackgroundSeries([{ index: selectedIndex, fill: theme.selected, stroke: theme.selectedBorder }], BUYER_INTEREST_ROW_LAYOUT),
            {
              type: 'bar',
              id: 'share',
              name: 'share',
              stack: 'share',
              data: values,
              barWidth: HBAR_SIZE,
              itemStyle: { color: theme.brand, borderRadius: HBAR_RADIUS },
              showBackground: true,
              backgroundStyle: { color: theme.track, borderRadius: HBAR_RADIUS },
              emphasis: { disabled: true },
            },
            endLabelSeries(
              'share',
              values,
              (i) => `{v|${values[i] ?? 0}%}{i|${(BUYER_INTEREST[i]?.index ?? 0).toFixed(2)}}`,
              {
                ...shareRich(theme, 52),
                i: { width: BUYER_INTEREST_RIGHT - 16 - 52, align: 'right', color: theme.muted, fontSize: 13 },
              },
            ),
          ],
        },
        preset,
      ),
    [theme, selectedIndex, values, preset],
  );

  return (
    <DemoCard
      animations={animations}
      title="買家網海興趣分析"
      source="原報告示意資料"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          <BuyerInterestHeader />
          <EChart
            option={option}
            className="w-full"
            style={{ height: BUYER_INTEREST.length * BUYER_INTEREST_ROW_HEIGHT }}
            onInit={(chart) =>
              bindRowPointer(chart, {
                hover: {
                  fill: theme.hover,
                  layout: BUYER_INTEREST_ROW_LAYOUT,
                  isSelected: (row) => row === selectedRef.current,
                },
                onSelect: setSelected,
              })
            }
          />
        </div>
        <BuyerInterestPanel selected={selected} />
      </div>
    </DemoCard>
  );
}

function AgeCard() {
  const theme = useTheme();
  const [preset, animations] = useAnimationPreset(AGE_PRESETS);
  const [hidden, toggle] = useHiddenSet();
  const [view, setView] = useState<AgeView>('gender');

  const option = useMemo<EChartsOption>(
    () =>
      applyPreset(
        {
          ...baseOption(theme),
          animationDuration: 800,
          animationDurationUpdate: 800,
          animationEasingUpdate: 'cubicInOut',
          legend: legendSelected(BUYER_KEYS, hidden),
          grid: { left: 40, right: 8, top: 20, bottom: 26, outerBoundsMode: 'none' },
          xAxis: {
            type: 'category',
            data: AGE_DATA.map((d) => d.group),
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { ...tickStyle(theme), margin: 8 },
          },
          yAxis: {
            type: 'value',
            min: 0,
            max: 40,
            interval: 40 / 3,
            axisLabel: { ...tickStyle(theme), formatter: (v: number) => `${Math.round(v)}%` },
            splitLine: { lineStyle: { color: theme.grid } },
          },
          tooltip: {
            ...baseOption(theme).tooltip,
            trigger: 'axis',
            axisPointer: { type: 'shadow', z: 0, shadowStyle: { color: theme.hover } },
            formatter: (params: unknown) => {
              const items = params as AxisTooltipItem[];
              const row = AGE_DATA[items[0]?.dataIndex ?? -1];
              if (!row) return '';
              return tooltipHtml(
                row.group,
                BUYER_KEYS.filter((key) => items.some((item) => item.seriesName === key))
                  .map(
                    (key) =>
                      `<div class="grid gap-0.5">${seriesRowHtml(theme[key], buyerConfig[key].label, `${row[key]}%`)}<span class="pl-3.5 text-muted-foreground tabular-nums">${ageGenderText(row, key)}</span></div>`,
                  )
                  .join(''),
              );
            },
          },
          series: BUYER_KEYS.flatMap((key): BarSeriesOption[] => {
            const shared = {
              type: 'bar' as const,
              name: key,
              stack: key,
              barMaxWidth: 22,
              barGap: '18%',
              emphasis: { disabled: true },
            };
            const totalLabel = {
              show: true,
              position: 'top' as const,
              distance: 6,
              color: theme.muted,
              fontSize: 11,
              formatter: ({ dataIndex }: { dataIndex: number }) => `${AGE_DATA[dataIndex]?.[key] ?? ''}%`,
            };
            // Both views keep the same female/male series and only change their values, so the update
            // animation moves the boundary inside one bar: the total view collapses the male segment to 0.
            const collapsed = view === 'total';
            return [
              {
                ...shared,
                id: `${key}-female`,
                data: AGE_DATA.map((d) => (collapsed ? d[key] : ageGenderSplit(d, key).female)),
                itemStyle: { color: theme[key], borderRadius: collapsed ? [2, 2, 0, 0] : 0 },
              },
              {
                ...shared,
                id: `${key}-male`,
                data: AGE_DATA.map((d) => (collapsed ? 0 : ageGenderSplit(d, key).male)),
                itemStyle: {
                  color: mixColor(theme[key], theme.card, MALE_SHADE_WEIGHT),
                  borderRadius: [2, 2, 0, 0],
                  decal: {
                    symbol: 'rect',
                    symbolSize: 1,
                    color: theme[key],
                    dashArrayX: [1, 0],
                    dashArrayY: [MALE_STRIPE.width, MALE_STRIPE.gap],
                    rotation: -Math.PI / 4,
                  },
                },
                label: totalLabel,
              },
            ];
          }),
        },
        preset,
      ),
    [theme, hidden, preset, view],
  );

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
      <LegendToggle
        items={BUYER_LEGEND}
        hidden={hidden}
        onToggle={toggle}
      />
      <AgeGenderHint visible={view === 'gender'} />
      <EChart
        option={option}
        className="h-72 w-full"
      />
    </DemoCard>
  );
}

function BrandShareCard() {
  const theme = useTheme();
  const [preset, animations] = useAnimationPreset(PIE_PRESETS);
  const [selected, setSelected] = useState(0);
  const option = useMemo<EChartsOption>(
    () =>
      applyPreset(
        {
          ...baseOption(theme),
          title: {
            text: `${(BRAND_SALES_SHARE[selected]?.share ?? 0).toFixed(1)}%`,
            subtext: BRAND_SALES_SHARE[selected]?.label,
            left: 'center',
            top: 'middle',
            itemGap: 6,
            textStyle: { color: theme.ink, fontSize: 24, fontWeight: 500 },
            subtextStyle: { color: theme.muted, fontSize: 12 },
          },
          tooltip: {
            ...baseOption(theme).tooltip,
            trigger: 'item',
            formatter: (params: unknown) => {
              const brand = BRAND_SALES_SHARE[(params as { dataIndex: number }).dataIndex];
              if (!brand) return '';
              const note = brand.note ? `<p class="max-w-56 whitespace-normal text-muted-foreground">${brand.note}</p>` : '';
              return tooltipHtml(
                brand.label,
                seriesRowHtml(resolveColor(brand.fill), BRAND_SALES_METRIC, `${brand.share.toFixed(1)}%`) + note,
              );
            },
          },
          series: [
            {
              type: 'pie',
              radius: [58, 96],
              startAngle: 90,
              animationDuration: 1000,
              label: { show: false },
              emphasis: { scale: false, focus: 'self' },
              blur: { itemStyle: { opacity: 0.4 } },
              cursor: 'pointer',
              data: BRAND_SALES_SHARE.map((b) => {
                const color = resolveColor(b.fill);
                return {
                  name: b.label,
                  value: b.share,
                  itemStyle: { color, borderColor: theme.card, borderWidth: 2 },
                  emphasis: { itemStyle: { color } },
                };
              }),
            },
            selectedSliceSeries(
              BRAND_SALES_SHARE.map((b) => resolveColor(b.fill)),
              BRAND_SALES_SHARE.map((b) => b.share),
              selected,
            ),
          ],
        },
        preset,
      ),
    [theme, preset, selected],
  );

  return (
    <DemoCard
      animations={animations}
      title="品牌銷售佔比分佈"
      source={BRAND_SALES_PERIOD}
    >
      <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <EChart
          option={option}
          className="aspect-square h-60 w-full"
          onInit={(chart) => chart.on('click', 'series.pie', (params) => setSelected(params.dataIndex))}
        />
        <BrandShareLegend
          selected={selected}
          onSelect={setSelected}
        />
      </div>
    </DemoCard>
  );
}

function ChannelShareCard() {
  const theme = useTheme();
  const [preset, animations] = useAnimationPreset(PIE_PRESETS);
  const [selected, setSelected] = useState(0);
  const current = CHANNEL_SHARE[selected];

  const option = useMemo<EChartsOption>(
    () =>
      applyPreset(
        {
          ...baseOption(theme),
          title: {
            text: `${(CHANNEL_SHARE[selected]?.share ?? 0).toFixed(1)}%`,
            subtext: CHANNEL_SHARE[selected]?.label,
            left: 'center',
            top: 'middle',
            itemGap: 4,
            textStyle: { color: theme.ink, fontSize: 24, fontWeight: 500 },
            subtextStyle: { color: theme.muted, fontSize: 12 },
          },
          tooltip: {
            ...baseOption(theme).tooltip,
            trigger: 'item',
            formatter: (params: unknown) => {
              const item = CHANNEL_SHARE[(params as { dataIndex: number }).dataIndex];
              return item ? tooltipHtml(item.label, textRowHtml(`此通路分類佔比 ${item.share.toFixed(1)}%`)) : '';
            },
          },
          series: [
            {
              type: 'pie',
              radius: [58, 96],
              startAngle: 90,
              animationDuration: 1000,
              label: { show: false },
              emphasis: { scale: false, focus: 'self' },
              blur: { itemStyle: { opacity: 0.4 } },
              cursor: 'pointer',
              data: CHANNEL_SHARE.map((d) => {
                const color = resolveColor(d.fill);
                return {
                  name: d.key,
                  value: d.share,
                  itemStyle: { color, borderColor: theme.card, borderWidth: 2 },
                  emphasis: { itemStyle: { color } },
                };
              }),
            },
            selectedSliceSeries(
              CHANNEL_SHARE.map((d) => resolveColor(d.fill)),
              CHANNEL_SHARE.map((d) => d.share),
              selected,
            ),
          ],
        },
        preset,
      ),
    [theme, selected, preset],
  );

  if (!current) return null;

  return (
    <DemoCard
      animations={animations}
      title="全品類通路分類銷售分析"
      source="AgentIQ 04 通路分類分析"
    >
      <div className="grid items-center gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-4">
          <EChart
            option={option}
            className="aspect-square h-60 w-full"
            onInit={(chart) => chart.on('click', 'series.pie', (params) => setSelected(params.dataIndex))}
          />
          <ChannelBrandSplitSummary current={current} />
        </div>
        <ChannelBrandSplitList
          selected={selected}
          onSelect={setSelected}
        />
      </div>
    </DemoCard>
  );
}

function FlavorTrendCard() {
  const theme = useTheme();
  const [preset, animations] = useAnimationPreset(LINE_PRESETS);
  const [hidden, toggle] = useHiddenSet();

  const option = useMemo<EChartsOption>(
    () =>
      applyPreset(
        {
          ...baseOption(theme),
          animationDuration: 1000,
          legend: legendSelected(
            FLAVOR_SERIES.map((s) => s.key),
            hidden,
          ),
          grid: { left: 40, right: 16, top: 12, bottom: 22, outerBoundsMode: 'none' },
          xAxis: {
            type: 'category',
            data: FLAVOR_WEEKS.map((w) => w.week),
            boundaryGap: false,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { ...tickStyle(theme), interval: 1, margin: 8 },
          },
          yAxis: {
            type: 'value',
            min: 0,
            max: 60,
            interval: 20,
            axisLabel: { ...tickStyle(theme), formatter: '{value}%' },
            splitLine: { lineStyle: { color: theme.grid } },
          },
          tooltip: {
            ...baseOption(theme).tooltip,
            trigger: 'axis',
            axisPointer: { type: 'line', lineStyle: { color: theme.hoverBorder, type: [4, 4] } },
            formatter: (params: unknown) => {
              const items = params as AxisTooltipItem[];
              const week = FLAVOR_WEEKS[items[0]?.dataIndex ?? -1];
              if (!week) return '';
              return tooltipHtml(
                `2026/${week.range}`,
                items
                  .map((item) => {
                    const series = FLAVOR_SERIES.find((s) => s.key === item.seriesId);
                    return series
                      ? seriesRowHtml(resolveColor(series.color), series.label, `${Number(item.value).toFixed(1)}%`)
                      : '';
                  })
                  .join(''),
              );
            },
          },
          series: FLAVOR_SERIES.map((s) => {
            const color = resolveColor(s.color);
            return {
              type: 'line' as const,
              id: s.key,
              name: s.key,
              data: FLAVOR_WEEKS.map((w) => w[s.key]),
              symbol: 'circle',
              symbolSize: 8,
              itemStyle: { color, borderColor: theme.card, borderWidth: 2 },
              lineStyle: { color, width: 2, type: 'dashed' in s ? [7, 5] : 'solid' },
              emphasis: {
                scale: 1.25,
                focus: 'none' as const,
                itemStyle: { color, borderColor: theme.card, borderWidth: 2 },
                lineStyle: { color, width: 2 },
              },
            };
          }),
        },
        preset,
      ),
    [theme, hidden, preset],
  );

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
        className="h-80 w-full"
      />
    </DemoCard>
  );
}

function FlavorHeatmapCard() {
  const theme = useTheme();
  const [preset, animations] = useAnimationPreset(HEATMAP_PRESETS);
  const [range, setRange] = useState<HeatmapRange>(HEATMAP_FULL_RANGE);
  const [selected, setSelected] = useState(
    () => HEATMAP_DATA.find((cell) => cell.row === 1 && cell.column === 3) ?? HEATMAP_RANKING[0]!,
  );

  const option = useMemo<EChartsOption>(
    () =>
      applyPreset(
        {
          ...baseOption(theme),
          animationDuration: 800,
          grid: { left: 76, right: 8, top: 88, bottom: 0, outerBoundsMode: 'none' },
          // The continuous visualMap is both the color legend and the range filter (its two handles).
          visualMap: {
            type: 'continuous',
            seriesIndex: 0,
            dimension: 2,
            min: 0,
            max: HEATMAP_MAX,
            range: [...range],
            calculable: true,
            // Off: hovering a cell would fade the end labels and add a value marker on the bar, and hovering
            // the bar would outline every cell near that value, out of step with the click-to-select outline.
            hoverLink: false,
            precision: 1,
            orient: 'horizontal',
            left: 76,
            top: 4,
            itemWidth: 12,
            itemHeight: 260,
            handleIcon: 'circle',
            handleSize: '130%',
            handleStyle: { borderColor: theme.ink, borderWidth: 2 },
            text: ['高', '低'],
            textGap: 16,
            textStyle: tickStyle(theme),
            formatter: (value: unknown) => `${Number(value).toFixed(1)}%`,
            inRange: { color: [mixColor(theme.heatmapHigh, theme.heatmapLow, HEATMAP_MIN_STRENGTH / 100), theme.heatmapHigh] },
            outOfRange: { color: theme.heatmapOff },
          },
          xAxis: {
            type: 'category',
            data: HEATMAP_FUNCTIONS,
            position: 'top',
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { ...tickStyle(theme), interval: 0, margin: 8 },
          },
          yAxis: {
            type: 'category',
            data: FLAVOR_SERIES.map((s) => s.label),
            inverse: true,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { ...tickStyle(theme), interval: 0, margin: 8 },
          },
          tooltip: {
            ...baseOption(theme).tooltip,
            trigger: 'item',
            formatter: (params: unknown) => {
              const cell = HEATMAP_DATA[(params as { dataIndex: number }).dataIndex];
              return cell ? tooltipHtml(heatmapCellLabel(cell), textRowHtml(`銷售佔比 ${cell.share.toFixed(1)}%`)) : '';
            },
          },
          series: [
            {
              type: 'custom',
              id: 'heatmap',
              name: 'heatmap',
              cursor: 'pointer',
              // Custom series have no entrance animation by default: stagger a fade + grow per cell.
              animationDelay: (index: number) => index * 8,
              data: HEATMAP_DATA.map((cell) => [cell.column, cell.row, cell.share]),
              renderItem: (params, api) => {
                const cell = HEATMAP_DATA[params.dataIndex];
                if (!cell) return null;
                const [cx = 0, cy = 0] = api.coord([cell.column, cell.row]);
                const [bandWidth = 0, bandHeight = 0] = api.size!([1, 1]) as number[];
                const width = bandWidth - 4;
                const height = bandHeight - 4;
                const x = cx - width / 2;
                const y = cy - height / 2;
                const inRange = isInHeatmapRange(cell.share, range);
                const strength = heatmapStrength(cell.share);
                const fill = api.visual('color') as string;
                const isSelected = selected.row === cell.row && selected.column === cell.column;
                const isBest = cell.rank === 1;
                const outline = isSelected ? selectedOutline(fill) : 'transparent';
                return {
                  type: 'group',
                  originX: cx,
                  originY: cy,
                  enterFrom: { scaleX: 0.6, scaleY: 0.6 },
                  children: [
                    {
                      type: 'rect',
                      shape: { x, y, width, height, r: 4 },
                      style: { fill },
                      emphasis: { style: { fill } },
                      enterFrom: { shape: {}, style: { opacity: 0 } },
                    },
                    {
                      type: 'rect',
                      shape: { x: x + 1, y: y + 1, width: width - 2, height: height - 2, r: 3 },
                      silent: true,
                      style: { fill: 'none', stroke: outline, lineWidth: 2 },
                      // ECharts' own hover state, not React state: a setOption per hover would cut the entrance.
                      emphasis: { style: { stroke: isSelected ? outline : theme.hoverBorder } },
                      enterFrom: { shape: {}, style: { opacity: 0 } },
                    },
                    {
                      type: 'path',
                      silent: true,
                      invisible: !isBest,
                      shape: {
                        pathData: CROWN_PATH,
                        x: cx + CELL_CROWN_SHIFT - 22 - CELL_CROWN_SIZE,
                        y: cy - CELL_CROWN_SIZE / 2 - 1,
                        width: CELL_CROWN_SIZE,
                        height: CELL_CROWN_SIZE,
                      },
                      style: { fill: resolveColor(CROWN_COLOR) },
                      enterFrom: { shape: {}, style: { opacity: 0 } },
                    },
                    {
                      type: 'text',
                      silent: true,
                      x: isBest ? cx + CELL_CROWN_SHIFT : cx,
                      y: cy,
                      enterFrom: { style: { opacity: 0 } },
                      style: {
                        text: `${cell.share.toFixed(1)}%`,
                        align: 'center',
                        verticalAlign: 'middle',
                        fontSize: 12,
                        fontFamily: theme.fontFamily,
                        fill: inRange ? (strength >= 65 ? theme.heatmapInkOnDark : theme.ink) : theme.muted,
                      },
                    },
                  ],
                };
              },
            },
          ],
        },
        preset,
      ),
    [theme, range, selected, preset],
  );

  return (
    <DemoCard
      animations={animations}
      title="香味 × 功能銷售組合熱力圖"
      source="2026/07/01–09/30"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="overflow-x-auto">
          <EChart
            option={option}
            className="h-[22rem] w-full min-w-[580px]"
            onInit={(chart) => {
              chart.on('click', 'series.custom', (params) => {
                const cell = HEATMAP_DATA[params.dataIndex];
                if (cell) setSelected(cell);
              });
              chart.on('datarangeselected', (params) => {
                const [low = 0, high = HEATMAP_MAX] = (params as { selected: number[] }).selected;
                setRange([low, high]);
              });
            }}
          />
          <HeatmapScopeNote />
        </div>
        <HeatmapSidePanel
          selected={selected}
          onSelect={setSelected}
        />
      </div>
    </DemoCard>
  );
}
