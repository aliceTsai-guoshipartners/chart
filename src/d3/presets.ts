import * as d3 from 'd3';

import type { EntrancePreset } from '@/viz-ui';

/** `code` is what the card shows under the picker, so it must describe what entranceTiming and d3Ease do. */
export const D3_PRESETS: readonly [EntrancePreset, ...EntrancePreset[]] = [
  { key: 'design', label: '設計款', code: '各圖自訂 transition().delay().duration().ease()，進場順序跟著資料走（排名、距離、堆疊順序）', speed: 1, stagger: 1 },
  { key: 'together', label: '同時進場', code: 'delay 全部 × 0：所有圖形一起開始', speed: 1, stagger: 0 },
  { key: 'slow', label: '慢動作', code: 'duration 與 delay × 2.5，方便看清楚每段補間', speed: 2.5, stagger: 1 },
  { key: 'elastic', label: '彈性', code: '.ease(d3.easeElasticOut)，取代各圖的進場 ease', speed: 1.4, stagger: 1, easing: 'elastic' },
  { key: 'bounce', label: '落地彈跳', code: '.ease(d3.easeBounceOut)，取代各圖的進場 ease', speed: 1.2, stagger: 1, easing: 'bounce' },
  { key: 'linear', label: '線性', code: '.ease(d3.easeLinear)，取代各圖的進場 ease', speed: 1, stagger: 1, easing: 'linear' },
  { key: 'off', label: '關閉', code: 'duration 與 delay × 0：直接顯示最終狀態', speed: 0, stagger: 0 },
];

const EASINGS = { elastic: d3.easeElasticOut, bounce: d3.easeBounceOut, linear: d3.easeLinear } as const;

/** The chart's own entrance easing, unless the preset replaces it. */
export function d3Ease(preset: EntrancePreset, fallback: (t: number) => number) {
  return preset.easing ? EASINGS[preset.easing] : fallback;
}
