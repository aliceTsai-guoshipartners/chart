import type { ECharts, EChartsOption } from 'echarts';
import { useMemo, useRef, useState } from 'react';

import { BRAND_SPLIT_COLORS, BRAND_SPLIT_LABELS, CHANNEL_SHARE } from '@/chart-data';
import { ChannelBrandSplitSummary, DemoCard } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { EChart, resolveColor } from '@/components/echart';
import { entranceTiming } from '@/viz-ui';
import { echartsEasing, ECHARTS_VIZ_PRESETS } from '@/echarts-viz/presets';
import { tooltipBase, useVizTheme } from '@/echarts-viz/theme';

/** Each channel's share flows into the three brand groups by its brand split. */
const LINKS = CHANNEL_SHARE.flatMap((channel) =>
  channel.brands.map((percent, brand) => ({ source: channel.label, target: BRAND_SPLIT_LABELS[brand]!, value: (channel.share * percent) / 100 })),
);
const BRAND_TOTALS = BRAND_SPLIT_LABELS.map((label) => LINKS.filter((l) => l.target === label).reduce((sum, l) => sum + l.value, 0));

export function ChannelSankeyCard() {
  const theme = useVizTheme();
  const [preset, animations] = useAnimationPreset(ECHARTS_VIZ_PRESETS);
  const [selected, setSelected] = useState(0);
  const setters = useRef({ setSelected });

  const option = useMemo<EChartsOption>(() => {
    const timing = entranceTiming(preset);
    const selectedLabel = CHANNEL_SHARE[selected]!.label;
    return {
      textStyle: { fontFamily: theme.fontFamily },
      tooltip: {
        ...tooltipBase(theme),
        trigger: 'item',
        formatter: (params) => {
          const p = params as { dataType: string; data: { source?: string; target?: string; value?: number; name?: string }; value: number };
          if (p.dataType === 'edge') return `${p.data.source} → ${p.data.target}<br/><b>${p.value.toFixed(1)}%</b> 全品類銷售`;
          return `<b>${p.data.name}</b>　${p.value.toFixed(1)}%`;
        },
      },
      series: [
        {
          type: 'sankey',
          id: 'flow',
          left: 8,
          right: 128,
          top: 8,
          bottom: 8,
          nodeWidth: 14,
          nodeGap: 12,
          layoutIterations: 0,
          draggable: false,
          animationDuration: timing.duration(1400),
          animationEasing: echartsEasing(preset, 'cubicOut'),
          emphasis: { focus: 'adjacency', lineStyle: { opacity: 0.75 } },
          blur: { lineStyle: { opacity: 0.06 }, itemStyle: { opacity: 0.3 } },
          lineStyle: { color: 'gradient', curveness: 0.55 },
          label: { color: theme.ink, fontSize: 12, formatter: (p) => `{n|${p.name}}  {v|${Number(p.value).toFixed(1)}%}`, rich: { n: { color: theme.ink, fontSize: 12 }, v: { color: theme.muted, fontSize: 11 } } },
          data: [
            ...CHANNEL_SHARE.map((c) => ({
              name: c.label,
              itemStyle: { color: resolveColor(c.fill), borderColor: c.label === selectedLabel ? theme.ink : 'transparent', borderWidth: 1.5, borderRadius: 3 },
              label: { position: 'right' as const, fontWeight: c.label === selectedLabel ? 700 : 400 },
            })),
            ...BRAND_SPLIT_LABELS.map((label, i) => ({
              name: label,
              value: BRAND_TOTALS[i],
              itemStyle: { color: resolveColor(BRAND_SPLIT_COLORS[i]!), borderRadius: 3 },
              label: { position: 'right' as const },
            })),
          ],
          links: LINKS.map((link) => ({ ...link, lineStyle: { opacity: link.source === selectedLabel ? 0.62 : 0.22 } })),
        },
      ],
    };
  }, [theme, selected, preset]);

  const onInit = (chart: ECharts) => {
    chart.on('click', { seriesId: 'flow', dataType: 'node' }, (params) => {
      const index = CHANNEL_SHARE.findIndex((c) => c.label === params.name);
      if (index >= 0) setters.current.setSelected(index);
    });
  };

  return (
    <DemoCard
      animations={animations}
      title="全品類通路分類銷售分析"
      source="AgentIQ 04 通路分類分析"
    >
      <p className="-mt-2 mb-3 text-xs text-muted-foreground">左側是通路分類、右側是品牌；流量寬度是全品類銷售佔比。滑過節點只留下相連的流向，點選通路看拆分。</p>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
        <EChart
          option={option}
          onInit={onInit}
          style={{ height: 380 }}
        />
        <div className="self-center">
          <ChannelBrandSplitSummary current={CHANNEL_SHARE[selected]!} />
        </div>
      </div>
    </DemoCard>
  );
}
