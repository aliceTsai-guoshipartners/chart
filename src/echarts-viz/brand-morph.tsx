import type { ECharts, EChartsOption } from 'echarts';
import { useMemo, useRef, useState } from 'react';

import { BRAND_SALES_METRIC, BRAND_SALES_PERIOD, BRAND_SALES_SHARE } from '@/chart-data';
import { BrandShareLegend, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { EChart, resolveColor } from '@/components/echart';
import { echartsEasing, ECHARTS_VIZ_PRESETS } from '@/echarts-viz/presets';
import { sheen, tooltipBase, useVizTheme } from '@/echarts-viz/theme';
import { entranceTiming, Segmented } from '@/viz-ui';

const SHAPES = [
  { key: 'ring', label: '圓環' },
  { key: 'bar', label: '長條' },
] as const;
type Shape = (typeof SHAPES)[number]['key'];

/**
 * Ring and bar share the series id 'brand' with universalTransition on, so switching shape morphs
 * each slice into its bar instead of redrawing.
 */
export function BrandMorphCard() {
  const theme = useVizTheme();
  const [preset, animations] = useAnimationPreset(ECHARTS_VIZ_PRESETS);
  const [selected, setSelected] = useState(0);
  const [shape, setShape] = useState<Shape>('ring');
  const setters = useRef({ setSelected });
  const brand = BRAND_SALES_SHARE[selected]!;

  const option = useMemo<EChartsOption>(() => {
    const timing = entranceTiming(preset);
    const data = BRAND_SALES_SHARE.map((b, i) => ({
      name: b.label,
      value: b.share,
      itemStyle: {
        color: shape === 'bar' ? sheen(b.fill, false) : resolveColor(b.fill),
        opacity: i === selected ? 1 : 0.5,
        borderColor: theme.card,
        borderWidth: shape === 'ring' ? 3 : 0,
        borderRadius: shape === 'ring' ? 10 : [10, 10, 4, 4],
        shadowBlur: i === selected ? 18 : 0,
        shadowColor: 'rgba(23,48,79,.25)',
      },
    }));
    const base: EChartsOption = {
      textStyle: { fontFamily: theme.fontFamily },
      animationDurationUpdate: 900,
      animationEasingUpdate: 'cubicInOut',
      tooltip: {
        ...tooltipBase(theme),
        trigger: 'item',
        formatter: (params) => {
          const b = BRAND_SALES_SHARE[(params as { dataIndex: number }).dataIndex]!;
          return `<b>${b.label}</b>　${b.share.toFixed(1)}%${b.note ? `<br/><span style="color:${theme.muted}">${b.note}</span>` : ''}`;
        },
        extraCssText: `${tooltipBase(theme).extraCssText}max-width:260px;white-space:normal;`,
      },
    };
    if (shape === 'ring') {
      return {
        ...base,
        xAxis: { show: false },
        yAxis: { show: false },
        graphic: [
          {
            type: 'text',
            left: 'center',
            top: '42%',
            style: { text: `${brand.share.toFixed(1)}%`, fill: resolveColor(brand.fill), font: `700 28px ${theme.fontFamily}`, align: 'center' },
          },
          {
            type: 'text',
            left: 'center',
            top: '56%',
            style: { text: brand.label, fill: theme.muted, font: `12px ${theme.fontFamily}`, align: 'center' },
          },
        ],
        series: [
          {
            type: 'pie',
            id: 'brand',
            radius: ['56%', '84%'],
            padAngle: 2,
            startAngle: 90,
            universalTransition: true,
            animationType: 'scale',
            animationEasing: echartsEasing(preset, 'elasticOut'),
            animationDuration: timing.duration(1200),
            animationDelay: (index: number) => timing.delay(index * 120),
            label: { show: false },
            emphasis: { scale: true, scaleSize: 8 },
            data,
          },
        ],
      };
    }
    return {
      ...base,
      grid: { left: 8, right: 8, top: 30, bottom: 28 },
      xAxis: {
        type: 'category',
        data: BRAND_SALES_SHARE.map((b) => b.label),
        axisLine: { lineStyle: { color: theme.grid } },
        axisTick: { show: false },
        axisLabel: { color: theme.ink, fontSize: 12 },
      },
      yAxis: { type: 'value', show: false, max: 80 },
      graphic: [],
      series: [
        {
          type: 'bar',
          id: 'brand',
          barWidth: '42%',
          universalTransition: true,
          label: { show: true, position: 'top', color: theme.ink, fontWeight: 600, formatter: (p) => `${Number(p.value).toFixed(1)}%` },
          data,
        },
      ],
    };
  }, [theme, shape, selected, brand, preset]);

  const onInit = (chart: ECharts) => {
    chart.on('click', { seriesId: 'brand' }, (params) => setters.current.setSelected(params.dataIndex));
  };

  return (
    <DemoCard
      animations={animations}
      title="品牌銷售佔比分佈"
      source={BRAND_SALES_PERIOD}
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{BRAND_SALES_METRIC}</p>
        <Segmented
          label="圖形"
          options={SHAPES}
          value={shape}
          onChange={setShape}
        />
      </div>
      <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <EChart
          option={option}
          onInit={onInit}
          replaceMerge={['graphic']}
          style={{ height: 260 }}
        />
        <BrandShareLegend
          selected={selected}
          onSelect={setSelected}
        />
      </div>
    </DemoCard>
  );
}
