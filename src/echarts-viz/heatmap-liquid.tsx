import type { CustomSeriesRenderItemAPI, CustomSeriesRenderItemParams, CustomSeriesRenderItemReturn, ECharts, EChartsOption } from 'echarts';
import { useMemo, useRef, useState } from 'react';

import { FLAVOR_SERIES, HEATMAP_DATA, HEATMAP_FUNCTIONS, HEATMAP_MAX, HEATMAP_MIN_STRENGTH, HEATMAP_RANKING, heatmapCellLabel } from '@/chart-data';
import type { HeatmapCell } from '@/chart-data';
import { CROWN_COLOR, CROWN_PATH, DemoCard, HeatmapScopeNote, HeatmapSidePanel } from '@/chart-ui';
import { useAnimationPreset } from '@/echarts-animation';
import { EChart, mixColor, resolveColor } from '@/components/echart';
import { entranceTiming } from '@/viz-ui';
import { echartsEasing, ECHARTS_VIZ_PRESETS } from '@/echarts-viz/presets';
import { tooltipBase, useVizTheme } from '@/echarts-viz/theme';

const TOP_CELL = HEATMAP_RANKING[0]!;
const INSET = 4;
const GRID = { left: 84, right: 12, top: 96, bottom: 8 };
const CROWN_SIZE = 14;

/** Liquid surface as a sine-like path. It extends one period past each side so shifting it by a period loops seamlessly. */
function wavePath(x: number, width: number, surface: number, bottom: number, amplitude: number, period: number) {
  const start = x - period;
  const half = period / 2;
  const steps = Math.ceil((width + period * 2) / half);
  let d = `M${start} ${surface}`;
  for (let i = 0; i < steps; i++) {
    const px = start + i * half;
    d += ` Q${px + half / 2} ${surface + (i % 2 === 0 ? -amplitude : amplitude)} ${px + half} ${surface}`;
  }
  const end = start + steps * half;
  return `${d} L${end} ${bottom} L${start} ${bottom} Z`;
}

export function HeatmapLiquidCard() {
  const theme = useVizTheme();
  const [preset, animations] = useAnimationPreset(ECHARTS_VIZ_PRESETS);
  const [selected, setSelected] = useState<HeatmapCell>(TOP_CELL);
  const setters = useRef({ setSelected });

  const option = useMemo<EChartsOption>(() => {
    const timing = entranceTiming(preset);
    const renderItem = (params: CustomSeriesRenderItemParams, api: CustomSeriesRenderItemAPI): CustomSeriesRenderItemReturn => {
      const cell = HEATMAP_DATA[params.dataIndex]!;
      const [cx, cy] = api.coord([cell.column, cell.row]) as [number, number];
      const [cw, ch] = api.size!([1, 1]) as [number, number];
      const w = cw - INSET * 2;
      const h = ch - INSET * 2;
      const x = cx - w / 2;
      const y = cy - h / 2;
      const liquidH = Math.max((cell.share / HEATMAP_MAX) * h, 3);
      const surface = y + h - liquidH;
      const fill = api.visual('color') as string;
      const inRange = fill !== theme.heatmapOff;
      const isSelected = cell === selected;
      const period = w / 1.4;
      const amplitude = isSelected ? 3 : 1.6;
      const distance = Math.hypot(cell.row - TOP_CELL.row, cell.column - TOP_CELL.column);
      const textOnLiquid = inRange && surface < cy - 6;

      return {
        type: 'group',
        // The crosshair bands mark the hovered cell; the default emphasis would wash its colors out.
        emphasisDisabled: true,
        children: [
          {
            // Hit area spanning the gaps, so the tooltip and click target match the crosshair's cell.
            type: 'rect',
            shape: { x: cx - cw / 2, y: cy - ch / 2, width: cw, height: ch },
            style: { fill: 'rgba(0,0,0,0)' },
          },
          {
            type: 'rect',
            shape: { x, y, width: w, height: h, r: 10 },
            style: { fill: theme.heatmapLow, stroke: theme.grid, lineWidth: 1 },
          },
          {
            // The liquid rises into a rounded cell; its height is the share, its color comes from visualMap.
            type: 'group',
            clipPath: { type: 'rect', shape: { x, y, width: w, height: h, r: 10 } },
            children: [
              {
                // The wave group carries the motion: it slides up on entry and, for the selected
                // cell only, keeps drifting one wave period to the left so the surface flows.
                type: 'group',
                enterFrom: { y: liquidH + 4 },
                enterAnimation: { delay: timing.delay(distance * 90), duration: timing.duration(900), easing: echartsEasing(preset, 'cubicOut') },
                ...(isSelected
                  ? { keyframeAnimation: { duration: 1800, loop: true, keyframes: [{ percent: 0, x: 0 }, { percent: 1, x: -period, easing: 'linear' as const }] } }
                  : {}),
                children: [
                  {
                    type: 'path',
                    shape: { pathData: wavePath(x, w, surface, y + h, amplitude, period) },
                    style: { fill },
                    transition: ['style'],
                  },
                ],
              },
            ],
          },
          {
            type: 'text',
            x: cx,
            y: cy,
            style: {
              text: cell.share.toFixed(1),
              fill: textOnLiquid ? theme.heatmapInkOnDark : theme.ink,
              font: `600 12px ${theme.fontFamily}`,
              align: 'center',
              verticalAlign: 'middle',
              opacity: inRange ? 1 : 0.45,
            },
            enterFrom: { style: { opacity: 0 } },
            enterAnimation: { delay: timing.delay(distance * 90) + timing.duration(400), duration: timing.duration(300) },
            silent: true,
          },
          {
            type: 'rect',
            shape: { x: x - 1, y: y - 1, width: w + 2, height: h + 2, r: 11 },
            style: { fill: 'none', stroke: isSelected ? theme.ink : 'transparent', lineWidth: 2 },
            transition: ['style'],
            silent: true,
          },
          ...(cell === TOP_CELL
            ? [
                {
                  type: 'path' as const,
                  x: x + w - CROWN_SIZE - 4,
                  y: y + 4,
                  scaleX: CROWN_SIZE / 24,
                  scaleY: CROWN_SIZE / 24,
                  shape: { pathData: CROWN_PATH, x: 0, y: 0, width: 24, height: 24 },
                  style: { fill: resolveColor(CROWN_COLOR), stroke: theme.card, lineWidth: 1.5 },
                  silent: true,
                },
              ]
            : []),
        ],
      };
    };

    return {
      textStyle: { fontFamily: theme.fontFamily },
      animationDurationUpdate: 400,
      grid: GRID,
      xAxis: {
        type: 'category',
        position: 'top',
        data: HEATMAP_FUNCTIONS,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: theme.muted, fontSize: 12 },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: FLAVOR_SERIES.map((s) => s.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: theme.muted, fontSize: 12 },
      },
      visualMap: {
        type: 'continuous',
        seriesIndex: 0,
        dimension: 2,
        min: 0,
        max: HEATMAP_MAX,
        calculable: true,
        hoverLink: false,
        precision: 1,
        orient: 'horizontal',
        left: GRID.left,
        top: 4,
        itemWidth: 12,
        itemHeight: 260,
        handleIcon: 'circle',
        handleSize: '130%',
        handleStyle: { borderColor: theme.ink, borderWidth: 2 },
        text: ['高', '低'],
        textGap: 16,
        textStyle: { color: theme.muted, fontSize: 11 },
        formatter: (value: unknown) => `${Number(value).toFixed(1)}%`,
        inRange: { color: [mixColor(theme.heatmapHigh, theme.heatmapLow, HEATMAP_MIN_STRENGTH / 100), theme.heatmapHigh] },
        outOfRange: { color: theme.heatmapOff },
      },
      tooltip: {
        ...tooltipBase(theme),
        trigger: 'item',
        formatter: (params) => {
          const cell = HEATMAP_DATA[(params as { dataIndex: number }).dataIndex]!;
          return `<b>${heatmapCellLabel(cell)}</b><br/>銷售佔比　${cell.share.toFixed(1)}%<br/>整體排名　第 ${cell.rank} 名`;
        },
      },
      graphic: { elements: [] },
      series: [
        {
          type: 'custom',
          id: 'cells',
          renderItem,
          encode: { x: 0, y: 1, tooltip: 2 },
          data: HEATMAP_DATA.map((cell) => [cell.column, cell.row, cell.share]),
        },
      ],
    };
  }, [theme, selected, preset]);

  const onInit = (chart: ECharts) => {
    chart.on('click', { seriesId: 'cells' }, (params) => setters.current.setSelected(HEATMAP_DATA[params.dataIndex]!));

    // Hover: ZRender reports the raw pointer and convertFromPixel maps it to a cell. A thin ring
    // marks that cell and two chips light its row and column labels, so the grid itself stays calm.
    const zr = chart.getZr();
    const HOVER_IDS = ['hover-ring', 'row-chip', 'column-chip'];
    let current = '';
    const hideBands = () => {
      if (!current) return;
      current = '';
      chart.setOption({ graphic: { elements: HOVER_IDS.map((id) => ({ id, type: 'rect', invisible: true })) } });
    };
    zr.on('mousemove', (event) => {
      const point = [event.offsetX, event.offsetY];
      if (!chart.containPixel({ seriesId: 'cells' }, point)) {
        hideBands();
        return;
      }
      const [column, row] = (chart.convertFromPixel({ seriesId: 'cells' }, point) as number[]).map(Math.round) as [number, number];
      const key = `${column}:${row}`;
      if (key === current) return;
      current = key;
      const [cx, cy] = chart.convertToPixel({ seriesId: 'cells' }, [column, row]) as [number, number];
      const [nx, ny] = chart.convertToPixel({ seriesId: 'cells' }, [column + 1, row + 1]) as [number, number];
      const w = nx - cx - INSET * 2;
      const h = ny - cy - INSET * 2;
      const base = { type: 'rect' as const, silent: true, invisible: false, transition: [] };
      const chip = { ...base, z: 0, style: { fill: resolveColor('var(--chart-hover)') } };
      chart.setOption({
        graphic: {
          elements: [
            { ...base, id: 'hover-ring', z: 10, shape: { x: cx - w / 2 - 3, y: cy - h / 2 - 3, width: w + 6, height: h + 6, r: 13 }, style: { fill: 'none', stroke: resolveColor('var(--ink-muted)'), lineWidth: 1.5 } },
            { ...chip, id: 'row-chip', shape: { x: 4, y: cy - h / 2 - 5, width: chart.getWidth() - GRID.right - 4, height: h + 10, r: 13 } },
            { ...chip, id: 'column-chip', shape: { x: cx - w / 2, y: GRID.top - 28, width: w, height: 26, r: 13 } },
          ],
        },
      });
    });
    zr.on('globalout', hideBands);
  };

  return (
    <DemoCard
      animations={animations}
      title="香味 × 功能銷售組合熱力圖"
      source="2026/07/01–09/30"
    >
      <p className="-mt-2 mb-1 text-xs text-muted-foreground">液面高度與顏色都代表銷售佔比；拖曳上方色階兩端可篩選範圍，選中的格子液面會持續流動。</p>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <EChart
            option={option}
            onInit={onInit}
            style={{ height: 520 }}
          />
          <HeatmapScopeNote />
        </div>
        <HeatmapSidePanel
          selected={selected}
          onSelect={setSelected}
        />
      </div>
    </DemoCard>
  );
}
