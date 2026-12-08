import type {
  AnimationInterpolateFn,
  AnimationItem,
  BarRectangleItem,
  CartesianLayout,
  EasingInput,
  LinePointItem,
  PieSectorDataItem,
  PolarLayout,
  ScatterPointItem,
} from 'recharts';

import { HEATMAP_DATA } from '@/chart-data';

/** Every prop here is a documented Recharts series prop; Recharts still draws all the marks. */
type AnimationProps<Item, Layout extends CartesianLayout | PolarLayout> = {
  isAnimationActive?: boolean;
  animationBegin?: number;
  animationDuration?: number;
  animationEasing?: EasingInput;
  animationInterpolateFn?: AnimationInterpolateFn<Item, Layout>;
};

export type BarAnimationProps = AnimationProps<BarRectangleItem, CartesianLayout>;
export type LineAnimationProps = AnimationProps<LinePointItem, CartesianLayout>;
export type ScatterAnimationProps = AnimationProps<ScatterPointItem, CartesianLayout>;
export type PieAnimationProps = AnimationProps<PieSectorDataItem, PolarLayout> & { startAngle?: number; endAngle?: number };

/** `code` is what the card shows under the picker, so it must match `series`. */
export type RechartsPreset<P> = {
  key: string;
  label: string;
  code: string;
  series?: (seriesKey: string, index: number) => P;
};
type Presets<P> = readonly [RechartsPreset<P>, ...RechartsPreset<P>[]];

// Easing functions go straight into `animationEasing`, which accepts any (t) => number.
// They live at module scope: a new function identity would restart the animation.
const cubicOut = (t: number) => 1 - (1 - t) ** 3;
const backOut = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
const elasticOut = (t: number) =>
  t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin(((t * 10 - 0.75) * 2 * Math.PI) / 3) + 1;
function bounceOut(t: number) {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
}

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Where an item sits in the stagger order, 0 (first) to 1 (last). */
type Position = (index: number, count: number) => number;
const byIndex: Position = (index, count) => (count > 1 ? index / (count - 1) : 0);

/**
 * Builds an `animationInterpolateFn` that gives each item its own slice of one linear timeline, so
 * items start one after another. `spread` is the share of the timeline the starts are spread over.
 * Pair it with `animationEasing="linear"`: `ease` is applied per item instead.
 */
function staggered<Item, Layout extends CartesianLayout | PolarLayout>(
  frame: (item: AnimationItem<Item>, progress: number, layout: Layout) => Item | null,
  { ease = cubicOut, spread = 0.5, position = byIndex }: { ease?: (t: number) => number; spread?: number; position?: Position } = {},
): AnimationInterpolateFn<Item, Layout> {
  return (items, elapsed, layout) => {
    if (!items) return [];
    if (elapsed >= 1) return items.flatMap((item) => (item.status === 'removed' ? [] : [item.next]));
    return items.flatMap((item, index) => {
      const local = clamp01((elapsed - position(index, items.length) * spread) / (1 - spread));
      const next = frame(item, ease(local), layout);
      return next ? [next] : [];
    });
  };
}

function barFrame(item: AnimationItem<BarRectangleItem>, t: number, layout: CartesianLayout): BarRectangleItem | null {
  if (item.status === 'removed') return null;
  if (item.status === 'matched') {
    const { prev, next } = item;
    return {
      ...next,
      x: lerp(prev.x, next.x, t),
      y: lerp(prev.y, next.y, t),
      width: lerp(prev.width, next.width, t),
      height: lerp(prev.height, next.height, t),
    };
  }
  const { next } = item;
  return layout === 'horizontal'
    ? { ...next, height: lerp(0, next.height, t), y: lerp(next.stackedBarStart, next.y, t) }
    : { ...next, width: lerp(0, next.width, t), x: lerp(next.stackedBarStart, next.x, t) };
}

/** Grows each slice's outer radius out from the inner ring, like ECharts `animationType: 'scale'`. */
function pieScaleFrame(item: AnimationItem<PieSectorDataItem>, t: number): PieSectorDataItem | null {
  if (item.status === 'removed') return null;
  const { next } = item;
  const inner = next.innerRadius ?? 0;
  return { ...next, outerRadius: lerp(inner, next.outerRadius ?? inner, t) };
}

function scatterFrame(item: AnimationItem<ScatterPointItem>, t: number): ScatterPointItem | null {
  if (item.status === 'removed') return null;
  return { ...item.next, size: lerp(item.status === 'matched' ? item.prev.size : 0, item.next.size, t) };
}

const staggerBars = staggered(barFrame);
const staggerBarsElastic = staggered(barFrame, { ease: elasticOut });
const pieScale = staggered(pieScaleFrame, { ease: backOut, spread: 0 });
const pieSlices = staggered(pieScaleFrame, { ease: backOut, spread: 0.6 });

const DEFAULT_PRESET = { key: 'default', label: '預設', code: '只設 animationDuration，animationEasing 用預設（長條、折線、圓餅 "ease"）' };
const OFF_PRESET: RechartsPreset<{ isAnimationActive: boolean }> = { key: 'off', label: '關閉', code: 'isAnimationActive={false}', series: () => ({ isAnimationActive: false }) };

export const BAR_PRESETS: Presets<BarAnimationProps> = [
  DEFAULT_PRESET,
  {
    key: 'stagger',
    label: '依序長出',
    code: 'animationInterpolateFn={staggered(…)} animationEasing="linear" animationDuration={1200}',
    series: () => ({ animationInterpolateFn: staggerBars, animationEasing: 'linear', animationDuration: 1200 }),
  },
  {
    key: 'elastic',
    label: '彈性',
    code: 'animationEasing={elasticOut} animationDuration={1400}',
    series: () => ({ animationEasing: elasticOut, animationDuration: 1400 }),
  },
  {
    key: 'stagger-elastic',
    label: '依序＋彈性',
    code: 'animationInterpolateFn={staggered(…, elasticOut)} animationEasing="linear" animationDuration={1800}',
    series: () => ({ animationInterpolateFn: staggerBarsElastic, animationEasing: 'linear', animationDuration: 1800 }),
  },
  {
    key: 'back',
    label: '回彈',
    code: 'animationEasing="cubic-bezier(0.34,1.56,0.64,1)" animationDuration={900}',
    series: () => ({ animationEasing: 'cubic-bezier(0.34,1.56,0.64,1)', animationDuration: 900 }),
  },
  {
    key: 'bounce',
    label: '落地彈跳',
    code: 'animationEasing={bounceOut} animationDuration={1200}',
    series: () => ({ animationEasing: bounceOut, animationDuration: 1200 }),
  },
  {
    key: 'spring',
    label: '彈簧（Recharts 獨有）',
    code: 'animationEasing="spring" animationDuration={1200}',
    series: () => ({ animationEasing: 'spring', animationDuration: 1200 }),
  },
  {
    key: 'slow',
    label: '慢速線性',
    code: 'animationEasing="linear" animationDuration={2000}',
    series: () => ({ animationEasing: 'linear', animationDuration: 2000 }),
  },
  {
    key: 'delay',
    label: '延遲 0.5 秒',
    code: 'animationBegin={500}',
    series: () => ({ animationBegin: 500 }),
  },
  OFF_PRESET,
];

export const CHANNEL_CATEGORY_PRESETS: Presets<BarAnimationProps> = [
  ...BAR_PRESETS,
  {
    key: 'brand-first',
    label: '品牌先、品類後',
    code: '品類 <Bar animationBegin={600} animationDuration={600}>，品牌 animationDuration={600}',
    series: (key) => ({ animationBegin: key === 'bench' ? 600 : 0, animationDuration: 600 }),
  },
];

const isMale = (key: string) => key.endsWith('-male');

export const AGE_PRESETS: Presets<BarAnimationProps> = [
  ...BAR_PRESETS,
  {
    key: 'female-first',
    label: '女先男後',
    code: '男性 <Bar animationBegin={500} animationDuration={500}>，女性 animationDuration={500}',
    series: (key) => ({ animationBegin: isMale(key) ? 500 : 0, animationDuration: 500 }),
  },
  {
    key: 'stagger-female-first',
    label: '依序＋女先男後',
    code: 'animationInterpolateFn={staggered(…)} animationEasing="linear"，男性再加 animationBegin={450}',
    series: (key) => ({
      animationInterpolateFn: staggerBars,
      animationEasing: 'linear',
      animationDuration: 900,
      animationBegin: isMale(key) ? 450 : 0,
    }),
  },
];

export const PIE_PRESETS: Presets<PieAnimationProps> = [
  DEFAULT_PRESET,
  {
    key: 'scale',
    label: '彈出縮放',
    code: 'animationInterpolateFn={scale(…, backOut)} animationEasing="linear" animationDuration={1200}',
    series: () => ({ animationInterpolateFn: pieScale, animationEasing: 'linear', animationDuration: 1200 }),
  },
  {
    key: 'slices',
    label: '逐片彈出',
    code: 'animationInterpolateFn={staggered(scale, backOut)} animationEasing="linear" animationDuration={1500}',
    series: () => ({ animationInterpolateFn: pieSlices, animationEasing: 'linear', animationDuration: 1500 }),
  },
  {
    key: 'counter',
    label: '逆時針展開',
    code: 'startAngle={90} endAngle={450}（版面參數，扇區順序也跟著反向）',
    series: () => ({ startAngle: 90, endAngle: 450 }),
  },
  {
    key: 'slow',
    label: '慢速展開',
    code: 'animationEasing="ease-in-out" animationDuration={2000}',
    series: () => ({ animationEasing: 'ease-in-out', animationDuration: 2000 }),
  },
  {
    key: 'spring',
    label: '彈簧（Recharts 獨有）',
    code: 'animationEasing="spring" animationDuration={1400}',
    series: () => ({ animationEasing: 'spring', animationDuration: 1400 }),
  },
  {
    key: 'no-delay',
    label: '立即開始',
    code: 'animationBegin={0}（Pie 預設延遲 400ms）',
    series: () => ({ animationBegin: 0 }),
  },
  {
    key: 'delay',
    label: '延遲 0.4 秒',
    code: 'animationBegin={400}（就是 Pie 的預設值）',
    series: () => ({ animationBegin: 400 }),
  },
  OFF_PRESET,
];

export const LINE_PRESETS: Presets<LineAnimationProps> = [
  DEFAULT_PRESET,
  {
    key: 'series-stagger',
    label: '逐條描繪',
    code: '第 n 條 <Line animationBegin={n * 250}>',
    series: (_key, index) => ({ animationBegin: index * 250 }),
  },
  {
    key: 'slow',
    label: '慢速描繪',
    code: 'animationEasing="linear" animationDuration={2500}',
    series: () => ({ animationEasing: 'linear', animationDuration: 2500 }),
  },
  {
    key: 'relay',
    label: '一條接一條',
    code: '第 n 條 <Line animationBegin={n * 700} animationDuration={700} animationEasing="linear">',
    series: (_key, index) => ({ animationEasing: 'linear', animationBegin: index * 700, animationDuration: 700 }),
  },
  {
    key: 'spring',
    label: '彈簧（Recharts 獨有）',
    code: 'animationEasing="spring" animationDuration={1500}',
    series: () => ({ animationEasing: 'spring', animationDuration: 1500 }),
  },
  OFF_PRESET,
];

const heatmapRank = new Map(
  [...HEATMAP_DATA.keys()].sort((a, b) => HEATMAP_DATA[b]!.share - HEATMAP_DATA[a]!.share).map((index, rank) => [index, rank]),
);
const rows = Math.max(...HEATMAP_DATA.map((cell) => cell.row));
const columns = Math.max(...HEATMAP_DATA.map((cell) => cell.column));
const heatmapOrder = (position: (cell: (typeof HEATMAP_DATA)[number], index: number) => number) =>
  staggered(scatterFrame, {
    spread: 0.6,
    position: (index) => {
      const cell = HEATMAP_DATA[index];
      return cell ? position(cell, index) : 0;
    },
  });
const heatmapStagger = (
  code: string,
  fn: AnimationInterpolateFn<ScatterPointItem, CartesianLayout>,
): Pick<RechartsPreset<ScatterAnimationProps>, 'code' | 'series'> => ({
  code: `animationInterpolateFn={${code}} animationEasing="linear" animationDuration={1400}`,
  series: () => ({ animationInterpolateFn: fn, animationEasing: 'linear', animationDuration: 1400 }),
});

/** Scatter animates each point's `size`; the heatmap cell scales with it. */
export const HEATMAP_PRESETS: Presets<ScatterAnimationProps> = [
  { key: 'default', label: '預設', ...heatmapStagger('依資料順序', heatmapOrder((_cell, index) => index / (HEATMAP_DATA.length - 1))) },
  { key: 'together', label: '同時放大', code: 'animationEasing="ease-out" animationDuration={800}', series: () => ({ animationEasing: 'ease-out', animationDuration: 800 }) },
  { key: 'columns', label: '由左而右', ...heatmapStagger('依欄', heatmapOrder((cell) => cell.column / columns)) },
  { key: 'rows', label: '由上而下', ...heatmapStagger('依列', heatmapOrder((cell) => cell.row / rows)) },
  { key: 'diagonal', label: '對角波浪', ...heatmapStagger('依列＋欄', heatmapOrder((cell) => (cell.row + cell.column) / (rows + columns))) },
  { key: 'value', label: '由高到低', ...heatmapStagger('依佔比排名', heatmapOrder((_cell, index) => (heatmapRank.get(index) ?? 0) / (HEATMAP_DATA.length - 1))) },
  // A fixed multiplicative hash keeps the "random" order the same on every replay.
  { key: 'random', label: '隨機閃現', ...heatmapStagger('固定亂數順序', heatmapOrder((_cell, index) => ((index * 2654435761) % 997) / 996)) },
  OFF_PRESET,
];
