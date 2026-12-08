import { BarChart, CustomChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TitleComponent, TooltipComponent, VisualMapContinuousComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { UniversalTransition } from 'echarts/features';
import { CanvasRenderer } from 'echarts/renderers';
import type { ECharts, EChartsOption } from 'echarts';
import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';

// Register only what echarts-page uses; a new series type or component must be added here.
// LegendComponent stays even with legend hidden: `legend.selected` drives series toggling.
echarts.use([
  BarChart,
  LineChart,
  PieChart,
  CustomChart,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  LegendComponent,
  VisualMapContinuousComponent,
  UniversalTransition,
  CanvasRenderer,
]);

export function EChart({
  option,
  className,
  style,
  onInit,
  replaceMerge,
}: {
  option: EChartsOption;
  className?: string;
  style?: CSSProperties;
  /** Components whose old entries should be dropped on update, e.g. ['series'] when series ids change. */
  replaceMerge?: string[];
  /** Wire event listeners once per chart instance; handlers should only call stable setters. */
  onInit?: (chart: ECharts) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ECharts | null>(null);
  const onInitRef = useRef(onInit);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const chart = echarts.init(container);
    chartRef.current = chart;
    onInitRef.current?.(chart);
    // ResizeObserver also fires once on observe; resizing then would cut the entrance animation.
    let size = { width: chart.getWidth(), height: chart.getHeight() };
    const observer = new ResizeObserver(() => {
      const next = { width: container.clientWidth, height: container.clientHeight };
      if (next.width === size.width && next.height === size.height) return;
      size = next;
      chart.resize();
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setOption(option, replaceMerge ? { replaceMerge } : undefined);
  }, [option]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={style}
    />
  );
}

/** ECharts paints with literal colors, so read the CSS tokens defined in index.css. */
export function cssToken(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function resolveColor(color: string) {
  const match = /^var\((--[\w-]+)\)$/.exec(color);
  return match?.[1] ? cssToken(match[1]) : color;
}

type Rgb = [number, number, number];

function parseHex(hex: string): Rgb {
  let digits = hex.replace('#', '');
  if (digits.length === 3) digits = [...digits].map((d) => d + d).join('');
  const n = Number.parseInt(digits, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Same as CSS `color-mix(in srgb, a weight, b)`, with weight in 0–1. */
export function mixColor(a: string, b: string, weight: number) {
  const first = parseHex(a);
  const second = parseHex(b);
  const hex = first
    .map((v, i) => Math.round(v * weight + second[i]! * (1 - weight)))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');
  return `#${hex}`;
}
