import { Slider } from '@base-ui/react/slider';
import { Tooltip } from '@base-ui/react/tooltip';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import {
  BRAND_SALES_SHARE,
  BRAND_SPLIT_COLORS,
  BRAND_SPLIT_LABELS,
  buyerConfig,
  CHANNEL_CATEGORIES,
  CHANNEL_SHARE,
  FLAVOR_SERIES,
  HEATMAP_FUNCTIONS,
  HEATMAP_MAX,
  HEATMAP_MIN_STRENGTH,
  HEATMAP_RANKING,
  heatmapCellLabel,
  heatmapRankWithin,
  maleStripeCss,
} from '@/chart-data';
import type { BUYER_INTEREST, HeatmapCell, HeatmapRange } from '@/chart-data';
import { cn } from '@/lib/utils';

const PAGES = [
  { to: '/', label: 'Recharts' },
  { to: '/echarts', label: 'ECharts' },
  { to: '/d3', label: 'D3 客製' },
  { to: '/echarts-viz', label: 'ECharts 視覺' },
] as const;

export function PageHeader({ title, onReplay }: { title: string; onReplay: () => void }) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="text-sm text-muted-foreground">
          資料取自 AgentIQ 橘子工坊・洗衣精 2026 Q3；拋棄式雛形，僅供比對樣式與動畫
        </p>
      </div>
      <div className="flex items-center gap-3">
        <nav className="flex rounded-md border border-border bg-card p-0.5 text-sm">
          {PAGES.map((page) => (
            <Link
              key={page.to}
              to={page.to}
              // Without exact, '/' would also match '/echarts' and both tabs would look active.
              activeOptions={{ exact: true }}
              className="rounded px-3 py-1 text-muted-foreground transition-colors hover:bg-chart-hover focus-visible:outline-2 focus-visible:outline-focus-ring data-[status=active]:bg-chart-selected data-[status=active]:font-medium data-[status=active]:text-ink"
            >
              {page.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={onReplay}
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm hover:bg-chart-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
        >
          重播動畫
        </button>
      </div>
    </header>
  );
}

type AnimationPicker = {
  options: ReadonlyArray<{ key: string; label: string; code?: string }>;
  value: string;
  onChange: (key: string) => void;
};

export function DemoCard({
  title,
  source,
  animations,
  children,
}: {
  title: string;
  source: string;
  /** Picking a preset also replays, so the new animation shows right away. */
  animations?: AnimationPicker;
  children: React.ReactNode;
}) {
  // Remounting only the card body replays its chart animation; selection state lives in the
  // parent card component, so it survives the replay.
  const [replayKey, setReplayKey] = useState(0);

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-[0_8px_24px_rgba(23,48,79,.07)]">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="flex items-baseline gap-3">
          <span className="text-xs text-muted-foreground">{source}</span>
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            aria-label={`重播「${title}」動畫`}
            className="rounded-md border border-border bg-card px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-chart-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            重播
          </button>
        </div>
      </div>
      {animations && (
        <div
          role="radiogroup"
          aria-label={`「${title}」動畫`}
          className="-mt-2 mb-4 flex flex-wrap items-center gap-1.5 text-xs"
        >
          <span className="mr-1 text-muted-foreground">動畫</span>
          {animations.options.map((option) => {
            const isOn = option.key === animations.value;
            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={isOn}
                onClick={() => {
                  animations.onChange(option.key);
                  setReplayKey((k) => k + 1);
                }}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring',
                  isOn
                    ? 'border-chart-selected-border bg-chart-selected font-medium text-ink'
                    : 'border-border text-muted-foreground hover:bg-chart-hover hover:text-ink',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
      {animations && (
        <p className="-mt-2 mb-4 font-mono text-[11px] break-all text-muted-foreground">
          {animations.options.find((option) => option.key === animations.value)?.code}
        </p>
      )}
      <div key={replayKey}>{children}</div>
    </section>
  );
}

export function LegendToggle({
  items,
  hidden,
  onToggle,
}: {
  items: ReadonlyArray<{ key: string; label: string; color: string; dashed?: boolean }>;
  hidden: ReadonlySet<string>;
  onToggle: (key: string) => void;
}) {
  return (
    <div className="mb-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
      {items.map((item) => {
        const isOn = !hidden.has(item.key);
        return (
          <button
            key={item.key}
            type="button"
            aria-pressed={isOn}
            onClick={() => onToggle(item.key)}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-chart-hover focus-visible:outline-2 focus-visible:outline-focus-ring',
              !isOn && 'line-through opacity-40',
            )}
          >
            <i
              className="block h-0.5 w-4 rounded-full"
              style={{
                background: item.dashed
                  ? `repeating-linear-gradient(90deg, ${item.color} 0 4px, transparent 4px 7px)`
                  : item.color,
              }}
            />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function useHiddenSet() {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  return [hidden, toggle] as const;
}

/** Same endpoints as the cell fill, so the bar doubles as the color legend. */
const HEATMAP_GRADIENT = `linear-gradient(to right, color-mix(in srgb, var(--heatmap-high) ${HEATMAP_MIN_STRENGTH}%, var(--heatmap-low)), var(--heatmap-high))`;
const formatShare = (value: number) => `${value.toFixed(1)}%`;

/** Color legend and range filter in one: the gradient is the cell scale, the thumbs grey out cells outside the range. */
export function HeatmapRangeSlider({ range, onChange }: { range: HeatmapRange; onChange: (range: HeatmapRange) => void }) {
  const [low, high] = range;
  const percent = (value: number) => `${(value / HEATMAP_MAX) * 100}%`;
  return (
    <Slider.Root
      value={[low, high]}
      onValueChange={(value) => onChange([value[0] ?? 0, value[1] ?? HEATMAP_MAX])}
      max={HEATMAP_MAX}
      step={0.1}
      className="mb-4 max-w-sm"
    >
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <Slider.Label>銷售佔比範圍</Slider.Label>
        <Slider.Value className="font-semibold tabular-nums">{() => `${formatShare(low)} – ${formatShare(high)}`}</Slider.Value>
      </div>
      <Slider.Control className="flex h-9 touch-none items-center">
        <Slider.Track
          className="relative h-3 w-full rounded-full"
          style={{ background: HEATMAP_GRADIENT }}
        >
          <div className="absolute inset-y-0 left-0 rounded-l-full bg-heatmap-off" style={{ width: percent(low) }} />
          <div className="absolute inset-y-0 right-0 rounded-r-full bg-heatmap-off" style={{ left: percent(high) }} />
          {[0, 1].map((index) => (
            <Slider.Thumb
              key={index}
              index={index}
              getAriaLabel={(i) => (i === 0 ? '最低銷售佔比' : '最高銷售佔比')}
              className="size-4 rounded-full border-2 border-ink bg-card shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring"
            />
          ))}
        </Slider.Track>
      </Slider.Control>
      <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>{formatShare(0)} 低</span>
        <span>高 {formatShare(HEATMAP_MAX)}</span>
      </div>
    </Slider.Root>
  );
}

/** 皇冠圖示（24×24 座標），標示熱力圖整體第一名的格子。 */
export const CROWN_PATH = 'M2 7.5l5 4.5 5-8 5 8 5-4.5-2.2 12.5H4.2z';
export const CROWN_COLOR = 'var(--series-gold)';
/** 格子內皇冠的邊長，以及數字為了讓出皇冠位置而右移的距離。 */
export const CELL_CROWN_SIZE = 14;
export const CELL_CROWN_SHIFT = 8;

const HEATMAP_TOP_COUNT = 3;

/** 熱力圖的資料範圍：對每一格都成立，所以放在圖下方當註腳，不放在點選區。 */
export function HeatmapScopeNote() {
  return <p className="mt-2 text-right text-xs text-muted-foreground">僅計入可辨識香味與功能的洗衣精銷售</p>;
}

export function HeatmapSidePanel({
  selected,
  onSelect,
}: {
  selected: HeatmapCell;
  onSelect: (cell: HeatmapCell) => void;
}) {
  const flavor = FLAVOR_SERIES[selected.row]?.label;
  const feature = HEATMAP_FUNCTIONS[selected.column];
  const inFlavor = heatmapRankWithin(selected, 'row');
  const inFeature = heatmapRankWithin(selected, 'column');

  return (
    <div className="space-y-4">
      <aside aria-live="polite" className="rounded-lg border border-border bg-panel p-4">
        <h3 className="font-bold">{heatmapCellLabel(selected)}</h3>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-2xl font-semibold tabular-nums">{selected.share.toFixed(1)}%</span>
          <span className="text-sm text-muted-foreground">
            在 {HEATMAP_RANKING.length} 個組合中排<span className="font-semibold text-ink">第 {selected.rank}</span>
          </span>
        </p>
        {inFlavor.rank === 1 && inFeature.rank === 1 ? (
          <p className="mt-3 border-t border-border pt-2 text-sm">
            在{flavor}和{feature}裡都排<span className="font-semibold">第 1</span>
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border border-t border-border text-sm">
            {[
              { scope: flavor, subject: feature, ...inFlavor, leaderLabel: HEATMAP_FUNCTIONS[inFlavor.leader.column] },
              { scope: feature, subject: flavor, ...inFeature, leaderLabel: FLAVOR_SERIES[inFeature.leader.row]?.label },
            ].map(({ scope, subject, rank, leaderLabel }) => (
              <li
                key={scope}
                className="py-2"
              >
                <p className="text-xs text-muted-foreground">在{scope}裡</p>
                <p className="mt-0.5">
                  {subject}排<span className="font-semibold">第 {rank}</span>
                  {rank > 1 && (
                    <>
                      ，{leaderLabel}是<span className="font-semibold">第 1</span>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </aside>
      <div>
        <h3 className="mb-2 text-sm font-semibold">主要香味 × 功能組合排行</h3>
        <ol className="space-y-1">
          {HEATMAP_RANKING.slice(0, HEATMAP_TOP_COUNT).map((cell, index) => {
            const isSelected = selected.row === cell.row && selected.column === cell.column;
            return (
              <li key={`${cell.row}-${cell.column}`}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(cell)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring',
                    isSelected ? 'border-chart-selected-border bg-chart-selected' : 'border-transparent hover:bg-chart-hover',
                  )}
                >
                  <span className="text-muted-foreground">{index + 1}</span>
                  <span className="flex-1">{heatmapCellLabel(cell)}</span>
                  <span className="font-semibold tabular-nums">{cell.share.toFixed(1)}%</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function BuyerInterestHeader() {
  return (
    <div className="mb-1 flex justify-between pl-3 text-sm text-muted-foreground">
      <span>興趣大類</span>
      <span className="flex pr-4">
        <span className="w-[52px] text-right">佔比</span>
        <span className="w-[56px] text-right">Index</span>
      </span>
    </div>
  );
}

export function BuyerInterestPanel({ selected }: { selected: (typeof BUYER_INTEREST)[number] }) {
  return (
    <aside aria-live="polite" className="rounded-lg border border-border bg-panel p-4">
      <h3 className="mb-3 font-bold">{selected.name}｜興趣議題 Top 5</h3>
      <table className="w-full text-sm tabular-nums">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="pb-2 text-left font-medium">興趣議題</th>
            <th scope="col" className="pb-2 text-right font-medium">佔比</th>
            <th scope="col" className="pb-2 pl-2 text-right font-medium">Index</th>
          </tr>
        </thead>
        <tbody>
          {selected.topics.map(([topic, share, index]) => (
            <tr key={topic} className="border-t border-border">
              <th scope="row" className="py-2 pr-2 text-left font-medium">{topic}</th>
              <td className="py-2 text-right">{share}%</td>
              <td className="py-2 pl-2 text-right text-muted-foreground">{index.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </aside>
  );
}

export function BrandShareLegend({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {BRAND_SALES_SHARE.map((b, i) => (
        <li key={b.key}>
          <button
            type="button"
            title={b.note}
            aria-pressed={i === selected}
            onClick={() => onSelect(i)}
            className={cn(
              'grid w-full grid-cols-[auto_1fr_auto] items-center gap-2 rounded-md border px-3 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring',
              i === selected
                ? 'border-chart-selected-border bg-chart-selected font-medium'
                : 'border-transparent hover:bg-chart-hover',
            )}
          >
            <i
              className="block size-2.5 rounded-[3px]"
              style={{ background: b.fill }}
            />
            <span className="whitespace-nowrap">{b.label}</span>
            <span className="text-right tabular-nums">{b.share.toFixed(1)}%</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const AGE_VIEWS = [
  { key: 'total', label: '合計' },
  { key: 'gender', label: '依性別' },
] as const;
export type AgeView = (typeof AGE_VIEWS)[number]['key'];

export function AgeViewToggle({ value, onChange }: { value: AgeView; onChange: (view: AgeView) => void }) {
  return (
    <div className="mb-2 flex justify-center">
      <div
        role="radiogroup"
        aria-label="年齡分佈檢視"
        className="flex rounded-md border border-border bg-card p-0.5 text-xs"
      >
        {AGE_VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            role="radio"
            aria-checked={value === v.key}
            onClick={() => onChange(v.key)}
            className={cn(
              'rounded px-3 py-1 text-muted-foreground transition-colors hover:bg-chart-hover focus-visible:outline-2 focus-visible:outline-focus-ring',
              value === v.key && 'bg-chart-selected font-medium text-ink',
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Fades out instead of unmounting, so switching views doesn't shift the chart. */
export function AgeGenderHint({ visible = true }: { visible?: boolean }) {
  return (
    <div className={cn('transition-opacity', !visible && 'opacity-0')}>
      <AgeGenderSwatches />
    </div>
  );
}

function AgeGenderSwatches() {
  const shades = [
    { label: '女性', paint: (color: string) => color },
    { label: '男性', paint: maleStripeCss },
  ];
  return (
    <div className="-mt-1 mb-2 flex justify-center gap-4 text-xs text-muted-foreground">
      {shades.map((s) => (
        <span
          key={s.label}
          className="flex items-center gap-1.5"
        >
          <span className="flex gap-0.5">
            {(['brand', 'bench'] as const).map((k) => (
              <i
                key={k}
                className="block size-2.5 rounded-[3px]"
                style={{ background: s.paint(buyerConfig[k].color) }}
              />
            ))}
          </span>
          {s.label}
        </span>
      ))}
    </div>
  );
}

/**
 * 通路分類清單：同時是圓餅圖的圖例（通路色塊＋通路佔比），也用 100% 堆疊橫條一次攤開每個通路的品牌拆分；
 * 各品牌的數字放在滑過該列時的 tooltip。
 */
export function ChannelBrandSplitList({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  return (
    <div className="min-w-0">
      <div className="grid grid-cols-[112px_56px_minmax(0,1fr)] items-end gap-3 border-b border-border px-3 pb-2 text-xs text-muted-foreground">
        <span>通路分類</span>
        <span className="text-right">通路佔比</span>
        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span>各品牌銷售佔比</span>
          <span className="flex gap-3">
            {BRAND_SPLIT_LABELS.map((label, i) => (
              <span
                key={label}
                className="flex items-center gap-1.5 whitespace-nowrap"
              >
                <i
                  className="block size-2.5 rounded-[3px]"
                  style={{ background: BRAND_SPLIT_COLORS[i] }}
                />
                {label}
              </span>
            ))}
          </span>
        </span>
      </div>
      <Tooltip.Provider delay={0} closeDelay={0}>
        <ul className="mt-1 flex flex-col gap-0.5">
          {CHANNEL_SHARE.map((d, i) => (
            <li key={d.key}>
              <Tooltip.Root>
                <Tooltip.Trigger
                  render={
                    <button
                      type="button"
                      aria-pressed={i === selected}
                      onClick={() => onSelect(i)}
                      className={cn(
                        'grid w-full grid-cols-[112px_56px_minmax(0,1fr)] items-center gap-3 rounded-md border px-3 py-1.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring',
                        i === selected
                          ? 'border-chart-selected-border bg-chart-selected font-medium'
                          : 'border-transparent hover:bg-chart-hover',
                      )}
                    />
                  }
                >
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <i
                      className="block size-2.5 shrink-0 rounded-[3px]"
                      style={{ background: d.fill }}
                    />
                    {d.label}
                  </span>
                  <span className="text-right tabular-nums">{d.share.toFixed(1)}%</span>
                  <span className="flex h-2.5 gap-px overflow-hidden rounded-full">
                    {d.brands.map((v, j) => (
                      <i
                        key={BRAND_SPLIT_LABELS[j]}
                        className="block h-full min-w-0.5"
                        style={{ width: `${v}%`, background: BRAND_SPLIT_COLORS[j] }}
                      />
                    ))}
                  </span>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Positioner
                    side="top"
                    align="end"
                    sideOffset={4}
                  >
                    <Tooltip.Popup className="grid min-w-36 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs text-ink shadow-xl">
                      <div className="font-medium">{d.label}・各品牌銷售佔比</div>
                      {d.brands.map((v, j) => (
                        <div
                          key={BRAND_SPLIT_LABELS[j]}
                          className="flex items-center gap-2"
                        >
                          <i
                            className="block size-2.5 rounded-[2px]"
                            style={{ background: BRAND_SPLIT_COLORS[j] }}
                          />
                          <span className="text-muted-foreground">{BRAND_SPLIT_LABELS[j]}</span>
                          <span className="ml-auto font-medium tabular-nums">{v.toFixed(1)}%</span>
                        </div>
                      ))}
                    </Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
            </li>
          ))}
        </ul>
      </Tooltip.Provider>
    </div>
  );
}

/** 圓餅圖下方：已選通路的各品牌銷售佔比，讓拆分數字不必 hover 也看得到。 */
export function ChannelBrandSplitSummary({ current }: { current: (typeof CHANNEL_SHARE)[number] }) {
  return (
    <div className="w-full px-2">
      <p className="mb-2 text-xs text-muted-foreground">
        <span className="font-medium text-ink">{current.label}</span>・各品牌銷售佔比
      </p>
      <ul className="flex flex-col gap-1.5 text-sm">
        {current.brands.map((v, i) => (
          <li
            key={BRAND_SPLIT_LABELS[i]}
            className="flex items-center gap-2"
          >
            <i
              className="block size-2.5 rounded-[3px]"
              style={{ background: BRAND_SPLIT_COLORS[i] }}
            />
            <span className="text-muted-foreground">{BRAND_SPLIT_LABELS[i]}</span>
            <span className="ml-auto font-medium tabular-nums">{v.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ChannelCategoryPanel({ current }: { current: (typeof CHANNEL_CATEGORIES)[number] }) {
  return (
    <aside className="self-start rounded-lg border border-border bg-panel p-4">
      <p className="text-xs text-muted-foreground">已選通路分類</p>
      <h3 className="mb-3 text-lg font-bold">{current.label}</h3>
      <p className="mb-1 text-xs text-muted-foreground">客單價</p>
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-xs text-muted-foreground">橘子工坊買家</dt>
          <dd className="text-xl font-bold text-series-brand tabular-nums">
            NT${current.brandAov}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">同品類買家</dt>
          <dd className="text-xl font-bold text-series-bench tabular-nums">
            NT${current.benchAov}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">
        Index {current.index}・商品金額 ÷ 有效發票數
      </p>
    </aside>
  );
}
