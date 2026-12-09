import type { EntrancePreset } from '@/viz-ui';

/** `code` is what the card shows under the picker, so it must describe what entranceTiming and echartsEasing do. */
export const ECHARTS_VIZ_PRESETS: readonly [EntrancePreset, ...EntrancePreset[]] = [
  { key: 'design', label: '設計款', code: '各圖自訂 animationDuration、animationEasing、animationDelay 與 custom 元素的 enterFrom／enterAnimation', speed: 1, stagger: 1 },
  { key: 'together', label: '同時進場', code: 'animationDelay、enterAnimation.delay 全部 × 0', speed: 1, stagger: 0 },
  { key: 'slow', label: '慢動作', code: 'animationDuration 與 delay × 2.5', speed: 2.5, stagger: 1 },
  { key: 'elastic', label: '彈性', code: "animationEasing: 'elasticOut'，取代各圖的進場緩動", speed: 1.4, stagger: 1, easing: 'elastic' },
  { key: 'bounce', label: '落地彈跳', code: "animationEasing: 'bounceOut'，取代各圖的進場緩動", speed: 1.2, stagger: 1, easing: 'bounce' },
  { key: 'linear', label: '線性', code: "animationEasing: 'linear'，取代各圖的進場緩動", speed: 1, stagger: 1, easing: 'linear' },
  { key: 'off', label: '關閉', code: 'animationDuration 與 delay × 0：直接顯示最終狀態', speed: 0, stagger: 0 },
];

const EASINGS = { elastic: 'elasticOut', bounce: 'bounceOut', linear: 'linear' } as const;
type Easing = 'cubicOut' | 'cubicInOut' | 'backOut' | 'elasticOut' | 'bounceOut' | 'linear';

/** The chart's own entrance easing, unless the preset replaces it. */
export function echartsEasing(preset: EntrancePreset, fallback: Easing): Easing {
  return preset.easing ? EASINGS[preset.easing] : fallback;
}
