import { BarChart, CustomChart, LineChart, PieChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapContinuousComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import { UniversalTransition } from 'echarts/features';
import { CanvasRenderer } from 'echarts/renderers';
import type { ECharts, EChartsOption } from 'echarts';
import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';

// Register only what echarts-page uses; a new series type or component must be added here.
// echarts-viz registers its extra modules itself, so they stay out of this page's bundle.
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

// Color helpers live in lib/color so pages without ECharts (D3) don't pull in this module.
export { cssToken, mixColor, resolveColor } from '@/lib/color';
