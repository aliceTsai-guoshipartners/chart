import { graphic } from 'echarts/core';
import { useMemo } from 'react';

import { cssToken, mixColor, resolveColor } from '@/components/echart';

function readTheme() {
  return {
    ink: cssToken('--ink'),
    muted: cssToken('--ink-muted'),
    card: cssToken('--card'),
    grid: cssToken('--grid'),
    hover: cssToken('--chart-hover'),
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
export type VizTheme = ReturnType<typeof readTheme>;

export function useVizTheme() {
  return useMemo(readTheme, []);
}

/** Light-to-full gradient along a bar, plus the color itself for places that need a flat fill. */
export function sheen(color: string, horizontal = true) {
  const solid = resolveColor(color);
  return new graphic.LinearGradient(0, horizontal ? 0 : 1, horizontal ? 1 : 0, 0, [
    { offset: 0, color: mixColor(solid, '#ffffff', 0.55) },
    { offset: 1, color: solid },
  ]);
}

/** Tooltip chrome shared with the other pages: card background, no ECharts border. */
export function tooltipBase(theme: VizTheme) {
  return {
    backgroundColor: theme.card,
    borderColor: theme.grid,
    borderWidth: 1,
    padding: [6, 10],
    textStyle: { color: theme.ink, fontSize: 12, fontFamily: theme.fontFamily },
    extraCssText: 'border-radius:8px;box-shadow:0 8px 24px rgba(23,48,79,.12);',
  };
}

const stripeCache = new Map<string, HTMLCanvasElement>();
/** Canvas tile of diagonal stripes for male segments, used as a zrender pattern fill. */
export function stripeTile(color: string, shade: string) {
  const key = `${color}|${shade}`;
  const cached = stripeCache.get(key);
  if (cached) return cached;
  const size = 6;
  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size * 2;
  const context = canvas.getContext('2d')!;
  context.scale(2, 2);
  context.fillStyle = shade;
  context.fillRect(0, 0, size, size);
  context.strokeStyle = color;
  context.lineWidth = 1.6;
  context.beginPath();
  for (let offset = -size; offset <= size; offset += size / 2) {
    context.moveTo(offset, size);
    context.lineTo(offset + size, 0);
  }
  context.stroke();
  stripeCache.set(key, canvas);
  return canvas;
}
