import type { EChartsOption, SeriesOption } from 'echarts';
import { useState } from 'react';

import { HEATMAP_DATA } from '@/chart-data';

/** Returns animation fields to merge into one animated series; `index` counts animated series only. */
type SeriesPatch = (series: SeriesOption, index: number) => Record<string, unknown>;

/** `code` is what the card shows under the picker, so it must match `series`. */
export type AnimationPreset = { key: string; label: string; code: string; series?: SeriesPatch };
type Presets = readonly [AnimationPreset, ...AnimationPreset[]];

/** Series with `animation: false` (row backgrounds, end labels) are layout helpers and stay untouched. */
export function applyPreset(option: EChartsOption, preset: AnimationPreset): EChartsOption {
  const patch = preset.series;
  if (!patch || !Array.isArray(option.series)) return option;
  let animatedIndex = 0;
  return {
    ...option,
    series: option.series.map((series) =>
      series.animation === false ? series : ({ ...series, ...patch(series, animatedIndex++) } as SeriesOption),
    ),
  };
}

export function useAnimationPreset<P extends { key: string; label: string }>(presets: readonly [P, ...P[]]) {
  const [key, setKey] = useState(presets[0].key);
  const preset = presets.find((p) => p.key === key) ?? presets[0];
  return [preset, { options: presets, value: preset.key, onChange: setKey }] as const;
}

const stagger = (step: number) => (index: number) => index * step;
const isSeries = (series: SeriesOption, id: string) => String(series.id ?? '') === id;

const DEFAULT_PRESET = { key: 'default', label: '預設', code: '只設 animationDuration，animationEasing 用預設（長條、圓餅 \'cubicInOut\'，折線 \'linear\'）' };
const OFF_PRESET: AnimationPreset = { key: 'off', label: '關閉', code: 'animation: false', series: () => ({ animation: false }) };

export const BAR_PRESETS: Presets = [
  DEFAULT_PRESET,
  {
    key: 'stagger',
    label: '依序長出',
    code: 'animationDelay: (idx) => idx * 90, animationDuration: 600',
    series: () => ({ animationDelay: stagger(90), animationDuration: 600 }),
  },
  {
    key: 'elastic',
    label: '彈性',
    code: "animationEasing: 'elasticOut', animationDuration: 1400",
    series: () => ({ animationEasing: 'elasticOut', animationDuration: 1400 }),
  },
  {
    key: 'stagger-elastic',
    label: '依序＋彈性',
    code: "animationDelay: (idx) => idx * 90, animationEasing: 'elasticOut', animationDuration: 1400",
    series: () => ({ animationDelay: stagger(90), animationEasing: 'elasticOut', animationDuration: 1400 }),
  },
  {
    key: 'back',
    label: '回彈',
    code: "animationEasing: 'backOut', animationDuration: 900",
    series: () => ({ animationEasing: 'backOut', animationDuration: 900 }),
  },
  {
    key: 'bounce',
    label: '落地彈跳',
    code: "animationEasing: 'bounceOut', animationDuration: 1200",
    series: () => ({ animationEasing: 'bounceOut', animationDuration: 1200 }),
  },
  {
    key: 'slow',
    label: '慢速線性',
    code: "animationEasing: 'linear', animationDuration: 2000",
    series: () => ({ animationEasing: 'linear', animationDuration: 2000 }),
  },
  { key: 'delay', label: '延遲 0.5 秒', code: 'animationDelay: 500', series: () => ({ animationDelay: 500 }) },
  OFF_PRESET,
];

export const CHANNEL_CATEGORY_PRESETS: Presets = [
  ...BAR_PRESETS,
  {
    key: 'brand-first',
    label: '品牌先、品類後',
    code: '品類 series animationDelay: 600，兩者 animationDuration: 600',
    series: (series) => ({ animationDelay: isSeries(series, 'bench') ? 600 : 0, animationDuration: 600 }),
  },
];

const isMaleSegment = (series: SeriesOption) => String(series.id ?? '').endsWith('-male');

export const AGE_PRESETS: Presets = [
  ...BAR_PRESETS,
  {
    key: 'female-first',
    label: '女先男後',
    code: '男性 series animationDelay: 500，兩者 animationDuration: 500',
    series: (series) => ({ animationDelay: isMaleSegment(series) ? 500 : 0, animationDuration: 500 }),
  },
  {
    key: 'stagger-female-first',
    label: '依序＋女先男後',
    code: 'animationDelay: (idx) => idx * 90（男性再 +450）, animationDuration: 450',
    series: (series) => ({
      animationDelay: (index: number) => index * 90 + (isMaleSegment(series) ? 450 : 0),
      animationDuration: 450,
    }),
  },
];

export const PIE_PRESETS: Presets = [
  DEFAULT_PRESET,
  {
    key: 'scale',
    label: '彈出縮放',
    code: "animationType: 'scale', animationEasing: 'elasticOut', animationDuration: 1200",
    series: () => ({ animationType: 'scale', animationEasing: 'elasticOut', animationDuration: 1200 }),
  },
  {
    key: 'slices',
    label: '逐片彈出',
    code: "animationType: 'scale', animationEasing: 'backOut', animationDelay: (idx) => idx * 150, animationDuration: 600",
    series: () => ({
      animationType: 'scale',
      animationEasing: 'backOut',
      animationDelay: stagger(150),
      animationDuration: 600,
    }),
  },
  { key: 'counter', label: '逆時針展開', code: 'clockwise: false（版面參數，扇區順序也跟著反向）', series: () => ({ clockwise: false }) },
  {
    key: 'slow',
    label: '慢速展開',
    code: "animationEasing: 'cubicInOut', animationDuration: 2000",
    series: () => ({ animationEasing: 'cubicInOut', animationDuration: 2000 }),
  },
  { key: 'no-delay', label: '立即開始', code: 'animationDelay: 0（就是 ECharts 的預設值）', series: () => ({ animationDelay: 0 }) },
  { key: 'delay', label: '延遲 0.4 秒', code: 'animationDelay: 400（對齊 Recharts Pie 預設延遲）', series: () => ({ animationDelay: 400 }) },
  OFF_PRESET,
];

export const LINE_PRESETS: Presets = [
  DEFAULT_PRESET,
  {
    key: 'series-stagger',
    label: '逐條描繪',
    code: '第 n 條 series animationDelay: n * 250',
    series: (_series, index) => ({ animationDelay: index * 250 }),
  },
  {
    key: 'slow',
    label: '慢速描繪',
    code: "animationEasing: 'linear', animationDuration: 2500",
    series: () => ({ animationEasing: 'linear', animationDuration: 2500 }),
  },
  {
    key: 'relay',
    label: '一條接一條',
    code: "第 n 條 series animationDelay: n * 700, animationDuration: 700, animationEasing: 'linear'",
    series: (_series, index) => ({ animationEasing: 'linear', animationDelay: index * 700, animationDuration: 700 }),
  },
  OFF_PRESET,
];

const heatmapRank = new Map(
  [...HEATMAP_DATA.keys()].sort((a, b) => HEATMAP_DATA[b]!.share - HEATMAP_DATA[a]!.share).map((index, rank) => [index, rank]),
);
const heatmapDelay = (delay: (cell: (typeof HEATMAP_DATA)[number], index: number) => number) => () => ({
  animationDelay: (index: number) => {
    const cell = HEATMAP_DATA[index];
    return cell ? delay(cell, index) : 0;
  },
});

export const HEATMAP_PRESETS: Presets = [
  { key: 'default', label: '預設', code: 'animationDelay: (idx) => idx * 8', series: heatmapDelay((_cell, index) => index * 8) },
  { key: 'together', label: '同時放大', code: 'animationDelay: 0', series: () => ({ animationDelay: 0 }) },
  { key: 'columns', label: '由左而右', code: 'animationDelay: (idx) => 欄 * 70', series: heatmapDelay((cell) => cell.column * 70) },
  { key: 'rows', label: '由上而下', code: 'animationDelay: (idx) => 列 * 70', series: heatmapDelay((cell) => cell.row * 70) },
  { key: 'diagonal', label: '對角波浪', code: 'animationDelay: (idx) => (列 + 欄) * 45', series: heatmapDelay((cell) => (cell.row + cell.column) * 45) },
  { key: 'value', label: '由高到低', code: 'animationDelay: (idx) => 佔比排名 * 12', series: heatmapDelay((_cell, index) => (heatmapRank.get(index) ?? 0) * 12) },
  // A fixed multiplicative hash keeps the "random" order the same on every replay.
  { key: 'random', label: '隨機閃現', code: 'animationDelay: (idx) => 固定亂數 * 0.6', series: heatmapDelay((_cell, index) => ((index * 2654435761) % 997) * 0.6) },
  OFF_PRESET,
];
