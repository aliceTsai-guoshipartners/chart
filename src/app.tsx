import { createContext, useCallback, useContext, useId, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Label,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  Rectangle,
  ReferenceArea,
  Scatter,
  ScatterChart,
  Sector,
  usePlotArea,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { LabelProps, RectangleProps, ScatterShapeProps } from 'recharts';

import { AGE_DATA, BRAND_SALES_METRIC, BRAND_SALES_PERIOD, BRAND_SALES_SHARE, ageGenderSplit, ageGenderText, BUYER_INTEREST, buyerConfig, CHANNEL_CATEGORIES, CHANNEL_SHARE, channelShareConfig, FLAVOR_RANKING, FLAVOR_SERIES, FLAVOR_WEEKS, flavorConfig, flavorRankingConfig, HEATMAP_DATA, HEATMAP_DOMAIN, HEATMAP_FULL_RANGE, HEATMAP_FUNCTIONS, HEATMAP_RANKING, HEATMAP_TICKS, heatmapCellLabel, heatmapStrength, isInHeatmapRange, MALE_STRIPE, MALE_STRIPE_PERIOD, maleShade } from '@/chart-data';
import type { AgeRow, BuyerKey, FlavorKey, HeatmapCell, HeatmapRange } from '@/chart-data';
import { AgeGenderHint, AgeViewToggle, BrandShareLegend, BuyerInterestHeader, BuyerInterestPanel, ChannelCategoryPanel, CELL_CROWN_SHIFT, CELL_CROWN_SIZE, CROWN_COLOR, CROWN_PATH, ChannelBrandSplitList, ChannelBrandSplitSummary, DemoCard, HeatmapScopeNote, HeatmapRangeSlider, HeatmapSidePanel, LegendToggle, PageHeader, useHiddenSet } from '@/chart-ui';
import type { AgeView } from '@/chart-ui';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { useAnimationPreset } from '@/echarts-animation';
import { cn } from '@/lib/utils';
import { AGE_PRESETS, BAR_PRESETS, CHANNEL_CATEGORY_PRESETS, HEATMAP_PRESETS, LINE_PRESETS, PIE_PRESETS } from '@/recharts-animation';

const TICK = { fontSize: 12, fill: 'var(--ink-muted)' };

const HBAR_SIZE = 8;
const HBAR_RADIUS = 4;
const ROW_LABEL_X = 12;
const ROW_LABEL_RANK_WIDTH = 20;

function RowLabelTick({
  y,
  label,
  rank,
  onClick,
}: {
  y: number | string;
  label: string;
  rank?: string;
  onClick?: () => void;
}) {
  return (
    <text
      x={ROW_LABEL_X}
      y={y}
      dominantBaseline="central"
      onClick={
        onClick &&
        ((event) => {
          event.stopPropagation();
          onClick();
        })
      }
      className={cn('fill-ink text-[13px] font-medium', onClick && 'cursor-pointer')}
    >
      {rank !== undefined && <tspan className="fill-muted-foreground tabular-nums">{rank}</tspan>}
      <tspan x={rank === undefined ? ROW_LABEL_X : ROW_LABEL_X + ROW_LABEL_RANK_WIDTH}>{label}</tspan>
    </text>
  );
}

// Recharts treats a new tick function as a changed axis, replays the bar animation and hides
// LabelList while it runs, so tick renderers must keep a stable identity across renders.
type RowTickProps = { y: number | string; payload: { value: unknown }; index: number };

function TooltipSeriesRow({ color, label, value }: { color?: string; label: string; value: string }) {
  return (
    <div className="flex w-full items-center justify-between gap-4">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <i
          className="block size-2 shrink-0 rounded-full"
          style={{ background: color }}
        />
        {label}
      </span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}


export default function AgentiqChartDemoPage() {
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div
      className="h-dvh overflow-y-auto bg-page p-8 text-ink"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <PageHeader title="AgentIQ 圖表雛形（shadcn chart / Recharts）" onReplay={() => setReplayKey((k) => k + 1)} />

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


function FlavorTrendCard() {
  const [preset, animations] = useAnimationPreset(LINE_PRESETS);
  const [hidden, toggle] = useHiddenSet();

  return (
    <DemoCard
      title="香味銷售趨勢分析"
      source="AgentIQ 05 進階分析"
      animations={animations}
    >
      <LegendToggle
        items={FLAVOR_SERIES}
        hidden={hidden}
        onToggle={toggle}
      />
      <ChartContainer
        config={flavorConfig}
        className="aspect-auto h-80 w-full"
      >
        <LineChart
          data={FLAVOR_WEEKS}
          margin={{ top: 12, right: 16, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--grid)"
          />
          <XAxis
            dataKey="week"
            tickLine={false}
            axisLine={false}
            tick={TICK}
            interval={1}
            tickMargin={8}
          />
          <YAxis
            domain={[0, 60]}
            ticks={[0, 20, 40, 60]}
            tickFormatter={(v: number) => `${v}%`}
            tickLine={false}
            axisLine={false}
            tick={TICK}
            width={40}
          />
          <ChartTooltip
            cursor={{ stroke: 'var(--chart-hover-border)', strokeDasharray: '4 4' }}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => `2026/${payload[0]?.payload.range ?? ''}`}
                formatter={(value, name, item) => (
                  <TooltipSeriesRow
                    color={item.color}
                    label={flavorConfig[name as FlavorKey]?.label ?? String(name)}
                    value={`${Number(value).toFixed(1)}%`}
                  />
                )}
              />
            }
          />
          {FLAVOR_SERIES.map((s, index) => (
            <Line
              key={s.key}
              dataKey={s.key}
              type="linear"
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={'dashed' in s ? '7 5' : undefined}
              dot={{ r: 4, fill: s.color, stroke: 'var(--card)', strokeWidth: 2, strokeDasharray: 'none' }}
              activeDot={{ r: 5, strokeDasharray: 'none' }}
              hide={hidden.has(s.key)}
              animationDuration={1000}
              {...preset.series?.(s.key, index)}
            />
          ))}
        </LineChart>
      </ChartContainer>
    </DemoCard>
  );
}

function BarEndShareLabel({
  viewBox,
  value,
  rightOffset = 52,
  fractionDigits = 1,
  suffix = '%',
  className = 'fill-ink text-[13px] font-bold tabular-nums',
}: LabelProps & { rightOffset?: number; fractionDigits?: number; suffix?: string; className?: string }) {
  const plot = usePlotArea();
  if (!plot || !viewBox || !('y' in viewBox) || viewBox.y === undefined) return null;

  return (
    <text
      x={plot.x + plot.width + rightOffset}
      y={viewBox.y + (viewBox.height ?? 0) / 2}
      dominantBaseline="central"
      textAnchor="end"
      className={className}
    >
      {Number(value).toFixed(fractionDigits)}
      {suffix}
    </text>
  );
}

const BAR_HOVER_RADIUS = 9;

function BarHoverHighlight({ x, y, width, height }: RectangleProps) {
  return (
    <Rectangle
      x={x}
      y={y}
      width={width}
      height={height}
      radius={BAR_HOVER_RADIUS}
      fill="var(--chart-hover)"
      stroke="none"
      pointerEvents="none"
    />
  );
}

function FlavorRankingCard() {
  const [preset, animations] = useAnimationPreset(BAR_PRESETS);

  return (
    <DemoCard
      title="香味銷售佔比分佈"
      source="2026/07/01–09/30"
      animations={animations}
    >
      <ChartContainer
        config={flavorRankingConfig}
        className="h-72 w-full"
      >
        <BarChart
          accessibilityLayer
          data={FLAVOR_RANKING}
          layout="vertical"
          margin={{ top: 0, right: 52, left: 0, bottom: 0 }}
        >
          <XAxis
            type="number"
            domain={[0, 100]}
            hide
          />
          <YAxis
            type="category"
            dataKey="label"
            width={116}
            interval={0}
            tick={({ y, payload, index }) => (
              <RowLabelTick
                y={y}
                rank={FLAVOR_RANKING[index]?.rank}
                label={String(payload.value)}
              />
            )}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip
            cursor={<BarHoverHighlight />}
            content={() => null}
          />
          <Bar
            dataKey="share"
            fill="var(--color-share)"
            background={{ fill: 'var(--chart-track)', radius: HBAR_RADIUS, zIndex: 250 }}
            radius={HBAR_RADIUS}
            barSize={HBAR_SIZE}
            animationDuration={800}
            {...preset.series?.('share', 0)}
          >
            <LabelList
              dataKey="share"
              content={<BarEndShareLabel />}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </DemoCard>
  );
}

const HeatmapSelectionContext = createContext<{
  range: HeatmapRange;
  selected: HeatmapCell;
  onSelect: (cell: HeatmapCell) => void;
} | null>(null);

/** Pinned through ZAxis so a cell can read its entrance progress from the size Recharts animates. */
const HEATMAP_POINT_SIZE = 64;

function FlavorHeatmapCell({ cx, cy, size, payload, isActive }: ScatterShapeProps) {
  const plot = usePlotArea();
  const selection = useContext(HeatmapSelectionContext);
  if (!selection) throw new Error('FlavorHeatmapCell must be used within HeatmapSelectionContext');
  const { range, selected, onSelect } = selection;
  if (!plot || typeof cx !== 'number' || typeof cy !== 'number') return null;

  const cell = payload as HeatmapCell;
  const { share } = cell;
  const isSelected = selected.row === cell.row && selected.column === cell.column;
  const isBest = cell.rank === 1;
  const width = plot.width / HEATMAP_FUNCTIONS.length - 4;
  const height = plot.height / FLAVOR_SERIES.length - 4;
  const inRange = isInHeatmapRange(share, range);
  const strength = heatmapStrength(share);
  const labelColor = strength >= 65 ? 'var(--heatmap-ink-on-dark)' : 'var(--ink)';
  const fill = inRange
    ? `color-mix(in srgb, var(--heatmap-high) ${strength}%, var(--heatmap-low))`
    : 'var(--heatmap-off)';
  const x = cx - width / 2;
  const y = cy - height / 2;
  const enter = typeof size === 'number' ? size / HEATMAP_POINT_SIZE : 1;
  const stroke = isSelected
    ? `color-mix(in oklab, ${fill} 60%, black)`
    : isActive
      ? 'var(--chart-hover-border)'
      : undefined;

  return (
    <g
      data-heatmap-cell=""
      data-in-range={inRange}
      role="button"
      tabIndex={0}
      aria-label={`${heatmapCellLabel(cell)} ${share.toFixed(1)}%`}
      aria-pressed={isSelected}
      className="group cursor-pointer outline-none"
      opacity={Math.min(1, enter)}
      transform={enter === 1 ? undefined : `translate(${cx} ${cy}) scale(${0.6 + 0.4 * enter}) translate(${-cx} ${-cy})`}
      onClick={() => onSelect(cell)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(cell);
        }
      }}
    >
      <rect x={x} y={y} width={width} height={height} rx={4} fill={fill} />
      {stroke && (
        <rect
          x={x + 1}
          y={y + 1}
          width={width - 2}
          height={height - 2}
          rx={3}
          fill="none"
          stroke={stroke}
          strokeWidth={2}
          pointerEvents="none"
        />
      )}
      <rect
        x={x - 2}
        y={y - 2}
        width={width + 4}
        height={height + 4}
        rx={6}
        fill="none"
        stroke="var(--focus-ring)"
        strokeWidth={2}
        pointerEvents="none"
        className="opacity-0 group-focus-visible:opacity-100"
      />
      {isBest && (
        <path
          d={CROWN_PATH}
          fill={CROWN_COLOR}
          transform={`translate(${cx + CELL_CROWN_SHIFT - 22 - CELL_CROWN_SIZE} ${cy - CELL_CROWN_SIZE / 2 - 1}) scale(${CELL_CROWN_SIZE / 24})`}
          pointerEvents="none"
        />
      )}
      <text
        x={isBest ? cx + CELL_CROWN_SHIFT : cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={12}
        fill={inRange ? labelColor : 'var(--ink-muted)'}
        pointerEvents="none"
      >
        {share.toFixed(1)}%
      </text>
    </g>
  );
}

function FlavorHeatmapCard() {
  const [preset, animations] = useAnimationPreset(HEATMAP_PRESETS);
  const [range, setRange] = useState<HeatmapRange>(HEATMAP_FULL_RANGE);
  const [selected, setSelected] = useState(
    () => HEATMAP_DATA.find((cell) => cell.row === 1 && cell.column === 3) ?? HEATMAP_RANKING[0]!,
  );
  const selection = useMemo(() => ({ range, selected, onSelect: setSelected }), [range, selected]);
  // Recharts 3 remounts Scatter items whenever the chart re-renders, which drops keyboard focus
  // on select; cells read state from context so the chart element can stay the same.
  const chart = useMemo(
    () => (
      <ScatterChart margin={{ top: 2, right: 8, bottom: 0, left: 0 }}>
        <XAxis
          type="number"
          dataKey="column"
          domain={HEATMAP_DOMAIN}
          ticks={HEATMAP_TICKS}
          tickFormatter={(value: number) => HEATMAP_FUNCTIONS[value] ?? ''}
          orientation="top"
          interval={0}
          tick={TICK}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="number"
          dataKey="row"
          domain={HEATMAP_DOMAIN}
          ticks={HEATMAP_TICKS}
          tickFormatter={(value: number) => FLAVOR_SERIES[value]?.label ?? ''}
          reversed
          interval={0}
          tick={TICK}
          tickLine={false}
          axisLine={false}
          width={76}
        />
        <ChartTooltip
          cursor={false}
          content={(props) => {
            const cell = props.payload?.[0]?.payload as (typeof HEATMAP_DATA)[number] | undefined;
            if (!cell) return null;

            return (
              <ChartTooltipContent
                active={props.active}
                payload={props.payload.slice(0, 1)}
                labelFormatter={() =>
                  `${FLAVOR_SERIES[cell.row]?.label} × ${HEATMAP_FUNCTIONS[cell.column]}`
                }
                formatter={() => `銷售佔比 ${cell.share.toFixed(1)}%`}
              />
            );
          }}
        />
        <ZAxis range={[HEATMAP_POINT_SIZE, HEATMAP_POINT_SIZE]} />
        <Scatter
          data={HEATMAP_DATA}
          shape={(props: ScatterShapeProps) => <FlavorHeatmapCell {...props} />}
          {...preset.series?.('heatmap', 0)}
        />
      </ScatterChart>
    ),
    [preset],
  );

  return (
    <DemoCard
      title="香味 × 功能銷售組合熱力圖"
      source="2026/07/01–09/30"
      animations={animations}
    >
      <HeatmapRangeSlider range={range} onChange={setRange} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="overflow-x-auto">
          <HeatmapSelectionContext value={selection}>
            <ChartContainer
              config={flavorRankingConfig}
              className="h-80 w-full min-w-[580px]"
            >
              {chart}
            </ChartContainer>
          </HeatmapSelectionContext>
          <HeatmapScopeNote />
        </div>
        <HeatmapSidePanel selected={selected} onSelect={setSelected} />
      </div>
    </DemoCard>
  );
}


const BUYER_INTEREST_ROW_HEIGHT = 48;
const BUYER_INTEREST_RIGHT = 124;
const buyerInterestRowBackground = rowBackgroundShape(BUYER_INTEREST_RIGHT - 2);
const buyerInterestConfig = {
  share: { label: '佔比', color: 'var(--series-brand)' },
} satisfies ChartConfig;

function buyerInterestTick({ y, payload, index }: RowTickProps) {
  return (
    <RowLabelTick
      y={y}
      rank={String(index + 1)}
      label={String(payload.value)}
    />
  );
}

function BuyerInterestCard() {
  const [preset, animations] = useAnimationPreset(BAR_PRESETS);
  const [selectedIndex, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number>();
  const selected = BUYER_INTEREST[selectedIndex] ?? BUYER_INTEREST[0];
  const hoveredItem = hovered === undefined ? undefined : BUYER_INTEREST[hovered];

  return (
    <DemoCard title="買家網海興趣分析" source="原報告示意資料" animations={animations}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          <BuyerInterestHeader />
          <ChartContainer
            config={buyerInterestConfig}
            className="aspect-auto w-full"
            style={{ height: BUYER_INTEREST.length * BUYER_INTEREST_ROW_HEIGHT }}
          >
            <BarChart
              data={BUYER_INTEREST}
              layout="vertical"
              margin={{ top: 0, right: BUYER_INTEREST_RIGHT, left: 0, bottom: 0 }}
              barCategoryGap={18}
              onMouseMove={({ activeTooltipIndex }) => {
                setHovered(activeTooltipIndex == null ? undefined : Number(activeTooltipIndex));
              }}
              onMouseLeave={() => setHovered(undefined)}
              onClick={(state) => {
                if (state.activeTooltipIndex !== null && state.activeTooltipIndex !== undefined)
                  setSelected(Number(state.activeTooltipIndex));
              }}
              className="cursor-pointer"
            >
              <ReferenceArea
                y1={selected.name}
                y2={selected.name}
                fill="var(--chart-selected)"
                stroke="var(--chart-selected-border)"
                zIndex={-70}
                shape={buyerInterestRowBackground}
              />
              {hoveredItem && hoveredItem !== selected && (
                <ReferenceArea
                  y1={hoveredItem.name}
                  y2={hoveredItem.name}
                  fill="var(--chart-hover)"
                  stroke="none"
                  zIndex={-60}
                  shape={buyerInterestRowBackground}
                />
              )}
              <XAxis
                type="number"
                domain={[0, 100]}
                hide
              />
              <YAxis
                type="category"
                dataKey="name"
                width={116}
                interval={0}
                tick={buyerInterestTick}
                tickLine={false}
                axisLine={false}
              />
              <ChartTooltip
                cursor={false}
                content={() => null}
              />
              <Bar
                dataKey="share"
                fill="var(--color-share)"
                background={{ fill: 'var(--chart-track)', radius: HBAR_RADIUS }}
                radius={HBAR_RADIUS}
                barSize={HBAR_SIZE}
                animationDuration={800}
                {...preset.series?.('share', 0)}
              >
                <LabelList
                  dataKey="share"
                  content={<BarEndShareLabel rightOffset={52} fractionDigits={0} />}
                />
                <LabelList
                  dataKey="index"
                  content={
                    <BarEndShareLabel
                      rightOffset={BUYER_INTEREST_RIGHT - 16}
                      fractionDigits={2}
                      suffix=""
                      className="fill-muted-foreground text-[13px] tabular-nums"
                    />
                  }
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>
        <BuyerInterestPanel selected={selected} />
      </div>
    </DemoCard>
  );
}

function BrandShareTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ name?: unknown }> }) {
  const brand = BRAND_SALES_SHARE.find((b) => b.label === payload?.[0]?.name);
  if (!active || !brand) return null;
  return (
    <div className="grid max-w-60 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs text-ink shadow-xl">
      <div className="font-medium">{brand.label}</div>
      <TooltipSeriesRow
        color={brand.fill}
        label={BRAND_SALES_METRIC}
        value={`${brand.share.toFixed(1)}%`}
      />
      {brand.note && <p className="text-muted-foreground">{brand.note}</p>}
    </div>
  );
}

function BrandShareCard() {
  const [preset, animations] = useAnimationPreset(PIE_PRESETS);
  const pieAnimation = { animationDuration: 1000, ...preset.series?.('pie', 0) };
  const [selected, setSelected] = useState(0);
  const outlineId = useId();
  // Same split as ChannelShareCard: a stable base Pie keeps :hover and the dim transition across
  // clicks, and a second Pie only draws the selected outline and the center label.
  const basePie = useMemo(
    () => (
      <Pie
        data={BRAND_SALES_SHARE}
        dataKey="share"
        nameKey="label"
        innerRadius={58}
        outerRadius={96}
        startAngle={90}
        endAngle={-270}
        stroke="var(--card)"
        strokeWidth={2}
        {...pieAnimation}
        onClick={(_, index) => setSelected(index)}
        className="pie-hover-dim cursor-pointer"
      />
    ),
    // pieAnimation is derived from preset alone.
    [preset],
  );
  const current = BRAND_SALES_SHARE[selected];
  if (!current) return null;

  return (
    <DemoCard
      title="品牌銷售佔比分佈"
      animations={animations}
      source={BRAND_SALES_PERIOD}
    >
      <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <ChartContainer
          config={{}}
          className="aspect-square h-60 w-full"
        >
          <PieChart>
            <ChartTooltip content={<BrandShareTooltip />} />
            {basePie}
            <Pie
              data={BRAND_SALES_SHARE}
              dataKey="share"
              nameKey="label"
              innerRadius={58}
              outerRadius={96}
              startAngle={90}
              endAngle={-270}
              {...pieAnimation}
              className="pointer-events-none"
              tooltipType="none"
              shape={({ key: _key, ...props }) =>
                props.index === selected ? (
                  <g>
                    <clipPath id={`${outlineId}-clip`}>
                      <Sector {...props} />
                    </clipPath>
                    <Sector
                      {...props}
                      fill="none"
                      stroke={`color-mix(in oklab, ${props.fill} 60%, black)`}
                      strokeWidth={5}
                      clipPath={`url(#${outlineId}-clip)`}
                    />
                  </g>
                ) : (
                  <g />
                )
              }
            >
              <Label
                content={({ viewBox }) => {
                  if (!viewBox || !('cx' in viewBox)) return null;
                  return (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                    >
                      <tspan
                        x={viewBox.cx}
                        dy="-0.1em"
                        className="fill-ink text-2xl font-medium"
                      >
                        {current.share.toFixed(1)}%
                      </tspan>
                      <tspan
                        x={viewBox.cx}
                        dy="1.6em"
                        className="fill-muted-foreground text-xs"
                      >
                        {current.label}
                      </tspan>
                    </text>
                  );
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
        <BrandShareLegend
          selected={selected}
          onSelect={setSelected}
        />
      </div>
    </DemoCard>
  );
}

const BUYER_KEYS = ['brand', 'bench'] as const;

function AgeTooltip({ active, payload, hidden }: { active?: boolean; payload?: ReadonlyArray<{ payload?: AgeRow }>; hidden: ReadonlySet<string> }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs text-ink shadow-xl">
      <div className="font-medium">{row.group}</div>
      {BUYER_KEYS.filter((k) => !hidden.has(k)).map((k) => (
        <div
          key={k}
          className="grid gap-0.5"
        >
          <TooltipSeriesRow
            color={buyerConfig[k].color}
            label={buyerConfig[k].label}
            value={`${row[k]}%`}
          />
          <span className="pl-3.5 text-muted-foreground tabular-nums">{ageGenderText(row, k)}</span>
        </div>
      ))}
    </div>
  );
}

type AgeSegmentRow = AgeRow & Record<`${BuyerKey}-${'female' | 'male'}`, number>;

// Both views keep the same female/male stacked bars: the total view puts the whole share in the
// female segment and a near-zero male one, so switching views animates one bar splitting in two.
// Exactly 0 would make Recharts drop the male rect, its top label, and its animation start point.
// Built once per view so the data reference only changes on a real switch.
const COLLAPSED_SEGMENT = 1e-6;
const AGE_VIEW_DATA: Record<AgeView, AgeSegmentRow[]> = {
  total: AGE_DATA.map((row) => ({
    ...row,
    'brand-female': row.brand,
    'brand-male': COLLAPSED_SEGMENT,
    'bench-female': row.bench,
    'bench-male': COLLAPSED_SEGMENT,
  })),
  gender: AGE_DATA.map((row) => ({
    ...row,
    'brand-female': ageGenderSplit(row, 'brand').female,
    'brand-male': ageGenderSplit(row, 'brand').male,
    'bench-female': ageGenderSplit(row, 'bench').female,
    'bench-male': ageGenderSplit(row, 'bench').male,
  })),
};

function AgeCard() {
  const [preset, animations] = useAnimationPreset(AGE_PRESETS);
  const [hidden, toggle] = useHiddenSet();
  const [view, setView] = useState<AgeView>('gender');
  const stripeId = useId();
  const items = BUYER_KEYS.map((k) => ({
    key: k,
    label: buyerConfig[k].label,
    color: buyerConfig[k].color,
  }));

  return (
    <DemoCard
      title="年齡分佈"
      source="AgentIQ 01 買家購買輪廓"
      animations={animations}
    >
      <AgeViewToggle
        value={view}
        onChange={setView}
      />
      <LegendToggle
        items={items}
        hidden={hidden}
        onToggle={toggle}
      />
      <AgeGenderHint visible={view === 'gender'} />
      <ChartContainer
        config={buyerConfig}
        className="aspect-auto h-72 w-full"
      >
        <BarChart
          data={AGE_VIEW_DATA[view]}
          margin={{ top: 20, right: 8, left: 0, bottom: 0 }}
          barGap={4}
        >
          <defs>
            {BUYER_KEYS.map((k) => (
              <pattern
                key={k}
                id={`${stripeId}-${k}`}
                patternUnits="userSpaceOnUse"
                width={MALE_STRIPE_PERIOD}
                height={MALE_STRIPE_PERIOD}
                patternTransform="rotate(45)"
              >
                <rect
                  width={MALE_STRIPE_PERIOD}
                  height={MALE_STRIPE_PERIOD}
                  fill={maleShade(`var(--color-${k})`)}
                />
                <rect
                  width={MALE_STRIPE.width}
                  height={MALE_STRIPE_PERIOD}
                  fill={`var(--color-${k})`}
                />
              </pattern>
            ))}
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--grid)"
          />
          <XAxis
            dataKey="group"
            tickLine={false}
            axisLine={false}
            tick={TICK}
            tickMargin={8}
          />
          <YAxis
            domain={[0, 40]}
            ticks={[0, 13, 27, 40]}
            tickFormatter={(v: number) => `${v}%`}
            tickLine={false}
            axisLine={false}
            tick={TICK}
            width={40}
          />
          <ChartTooltip
            cursor={<BarHoverHighlight />}
            content={<AgeTooltip hidden={hidden} />}
          />
          {BUYER_KEYS.flatMap((k) => [
            <Bar
              key={`${k}-female`}
              name={`${k}-female`}
              dataKey={`${k}-female`}
              stackId={k}
              fill={`var(--color-${k})`}
              radius={view === 'total' ? [2, 2, 0, 0] : 0}
              maxBarSize={22}
              hide={hidden.has(k)}
              animationDuration={800}
              {...preset.series?.(`${k}-female`, 0)}
            />,
            <Bar
              key={`${k}-male`}
              name={`${k}-male`}
              dataKey={`${k}-male`}
              stackId={k}
              fill={`url(#${stripeId}-${k})`}
              radius={[2, 2, 0, 0]}
              maxBarSize={22}
              hide={hidden.has(k)}
              animationDuration={800}
              {...preset.series?.(`${k}-male`, 0)}
            >
              <LabelList
                dataKey={k}
                position="top"
                offset={6}
                formatter={(v: unknown) => `${String(v)}%`}
                className="fill-muted-foreground"
                fontSize={11}
              />
            </Bar>,
          ])}
        </BarChart>
      </ChartContainer>
    </DemoCard>
  );
}

function ChannelShareCard() {
  const [preset, animations] = useAnimationPreset(PIE_PRESETS);
  const pieAnimation = { animationDuration: 1000, ...preset.series?.('pie', 0) };
  const [selected, setSelected] = useState(0);
  const outlineId = useId();
  // Recharts 3 remounts sectors whenever Pie's props object changes, which drops :hover
  // and makes the dim transition flash on click; a stable element keeps the same nodes.
  const basePie = useMemo(
    () => (
      <Pie
        data={CHANNEL_SHARE}
        dataKey="share"
        nameKey="key"
        innerRadius={58}
        outerRadius={96}
        startAngle={90}
        endAngle={-270}
        stroke="var(--card)"
        strokeWidth={2}
        {...pieAnimation}
        onClick={(_, index) => setSelected(index)}
        className="pie-hover-dim cursor-pointer"
      />
    ),
    // pieAnimation is derived from preset alone.
    [preset],
  );
  const current = CHANNEL_SHARE[selected];
  if (!current) return null;

  return (
    <DemoCard
      title="全品類通路分類銷售分析"
      animations={animations}
      source="AgentIQ 04 通路分類分析"
    >
      <div className="grid items-center gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-4">
          <ChartContainer
            config={channelShareConfig}
            className="aspect-square h-60 w-full"
          >
            <PieChart>
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => channelShareConfig[String(payload[0]?.name)]?.label}
                    formatter={(value) => `此通路分類佔比 ${Number(value).toFixed(1)}%`}
                  />
                }
              />
              {basePie}
              <Pie
                data={CHANNEL_SHARE}
                dataKey="share"
                nameKey="key"
                innerRadius={58}
                outerRadius={96}
                startAngle={90}
                endAngle={-270}
                {...pieAnimation}
                className="pointer-events-none"
                tooltipType="none"
                shape={({ key: _key, ...props }) =>
                  props.index === selected ? (
                    <g>
                      <clipPath id={`${outlineId}-clip`}>
                        <Sector {...props} />
                      </clipPath>
                      <Sector
                        {...props}
                        fill="none"
                        stroke={`color-mix(in oklab, ${props.fill} 60%, black)`}
                        strokeWidth={5}
                        clipPath={`url(#${outlineId}-clip)`}
                      />
                    </g>
                  ) : (
                    <g />
                  )
                }
              >
                <Label
                  content={({ viewBox }) => {
                    if (!viewBox || !('cx' in viewBox)) return null;
                    return (
                      <text
                        x={viewBox.cx}
                        y={viewBox.cy}
                        textAnchor="middle"
                      >
                        <tspan
                          x={viewBox.cx}
                          dy="-0.1em"
                          className="fill-ink text-2xl font-medium"
                        >
                          {current.share.toFixed(1)}%
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          dy="1.6em"
                          className="fill-muted-foreground text-xs"
                        >
                          {current.label}
                        </tspan>
                      </text>
                    );
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>
          <ChannelBrandSplitSummary current={current} />
        </div>
        <ChannelBrandSplitList selected={selected} onSelect={setSelected} />
      </div>
    </DemoCard>
  );
}


const ROW_HEIGHT = 64;

function rowBackgroundShape(rightPad: number) {
  return function RowBackground({
    x,
    y,
    width,
    height,
    fill,
    stroke,
  }: {
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
    stroke?: string;
  }) {
    return (
      <rect
        x={1}
        y={y + 4}
        width={x + width + rightPad}
        height={height - 8}
        rx={BAR_HOVER_RADIUS}
        fill={fill}
        stroke={stroke}
        pointerEvents="none"
      />
    );
  };
}

const channelRowBackground = rowBackgroundShape(46);

function ChannelCategoryCard() {
  const [preset, animations] = useAnimationPreset(CHANNEL_CATEGORY_PRESETS);
  const [hidden, toggle] = useHiddenSet();
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number>();
  const channelTick = useCallback(
    ({ y, payload, index }: RowTickProps) => (
      <RowLabelTick
        y={y}
        label={String(payload.value)}
        onClick={() => setSelected(index)}
      />
    ),
    [],
  );
  const highlighted = CHANNEL_CATEGORIES[hovered ?? selected];
  const current = CHANNEL_CATEGORIES[selected];
  if (!current || !highlighted) return null;
  const items = (['brand', 'bench'] as const).map((k) => ({
    key: k,
    label: buyerConfig[k].label,
    color: buyerConfig[k].color,
  }));

  return (
    <DemoCard
      title="通路分類分析"
      source="AgentIQ 02 通路行為分析"
      animations={animations}
    >
      <div className="grid gap-6 md:grid-cols-[1fr_280px]">
        <div>
          <LegendToggle
            items={items}
            hidden={hidden}
            onToggle={toggle}
          />
          <ChartContainer
            config={buyerConfig}
            className="aspect-auto w-full"
            style={{ height: CHANNEL_CATEGORIES.length * ROW_HEIGHT }}
          >
            <BarChart
              data={CHANNEL_CATEGORIES}
              layout="vertical"
              margin={{ top: 0, right: 48, left: 0, bottom: 0 }}
              barGap={6}
              barCategoryGap={18}
              onMouseMove={({ activeTooltipIndex }) => {
                setHovered(activeTooltipIndex == null ? undefined : Number(activeTooltipIndex));
              }}
              onMouseLeave={() => setHovered(undefined)}
              onClick={(state) => {
                if (state.activeTooltipIndex !== null && state.activeTooltipIndex !== undefined)
                  setSelected(Number(state.activeTooltipIndex));
              }}
              className="cursor-pointer"
            >
              <ReferenceArea
                y1={current.label}
                y2={current.label}
                fill="var(--chart-selected)"
                stroke="var(--chart-selected-border)"
                zIndex={-70}
                shape={channelRowBackground}
              />
              {hovered !== undefined && hovered !== selected && (
                <ReferenceArea
                  y1={highlighted.label}
                  y2={highlighted.label}
                  fill="var(--chart-hover)"
                  stroke="none"
                  zIndex={-60}
                  shape={channelRowBackground}
                />
              )}
              <XAxis
                type="number"
                domain={[0, 100]}
                hide
              />
              <YAxis
                type="category"
                dataKey="label"
                tickLine={false}
                axisLine={false}
                width={88}
                tick={channelTick}
              />
              <ChartTooltip
                cursor={false}
                content={() => null}
              />
              {(['brand', 'bench'] as const).map((k, index) => (
                <Bar
                  key={k}
                  dataKey={k}
                  fill={`var(--color-${k})`}
                  background={{ fill: 'var(--chart-track)', radius: HBAR_RADIUS }}
                  radius={HBAR_RADIUS}
                  barSize={HBAR_SIZE}
                  minPointSize={1}
                  hide={hidden.has(k)}
                  animationDuration={800}
                  {...preset.series?.(k, index)}
                >
                  <LabelList
                    dataKey={k}
                    content={<BarEndShareLabel rightOffset={42} fractionDigits={0} />}
                  />
                </Bar>
              ))}
            </BarChart>
          </ChartContainer>
        </div>
        <ChannelCategoryPanel current={current} />
      </div>
    </DemoCard>
  );
}
