import { useLayoutEffect, useState } from 'react';

import { buyerConfig, GENDER_GROUPS, maleStripeCss } from '@/chart-data';
import { cn } from '@/lib/utils';

/** Animations collapse to 0 ms when the OS asks for reduced motion. */
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const motion = (duration: number) => (prefersReducedMotion() ? 0 : duration);

/**
 * Width of the element, kept current with a ResizeObserver; 0 until the first layout. The ref is a
 * callback, so a remounted element (a card's replay) is observed again instead of the detached one.
 */
export function useElementWidth<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, width] as const;
}

/**
 * The svg a D3 effect draws into, held in state: a card's replay remounts the svg, and the new
 * element re-runs the effect, which then plays the entrance on the empty svg.
 */
export function useSvgNode() {
  return useState<SVGSVGElement | null>(null);
}

/** Entrance choreography shared by the D3 and ECharts visual pages; each page maps `easing` to its own easing. */
export type EntranceEasing = 'elastic' | 'bounce' | 'linear';
export type EntrancePreset = {
  key: string;
  label: string;
  code: string;
  /** Multiplies every entrance duration and delay; 0 turns the entrance off. */
  speed: number;
  /** Multiplies only the delays, so 0 starts every mark together. */
  stagger: number;
  /** Replaces each chart's own entrance easing. */
  easing?: EntranceEasing;
};

export function entranceTiming(preset: EntrancePreset) {
  return {
    delay: (ms: number) => motion(ms * preset.speed * preset.stagger),
    duration: (ms: number) => motion(ms * preset.speed),
  };
}

/** SVG ids from useId contain colons, which break `url(#…)` references. */
export const svgId = (reactId: string, name: string) => `${reactId.replace(/[^\w-]/g, '')}-${name}`;

export type TooltipRow = { color?: string; label: string; value: string };
export type TooltipState = { x: number; y: number; title: string; rows: TooltipRow[] } | null;

/** Positioned inside a `relative` wrapper; x/y are the anchor point in that wrapper's coordinates. */
export function ChartTooltip({ tip }: { tip: TooltipState }) {
  if (!tip) return null;
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 grid min-w-36 gap-1 rounded-lg border border-border/60 bg-card/95 px-2.5 py-1.5 text-xs text-ink shadow-xl backdrop-blur"
      style={{ left: tip.x, top: tip.y, transform: 'translate(-50%, calc(-100% - 14px))' }}
    >
      <div className="font-medium">{tip.title}</div>
      {tip.rows.map((row) => (
        <div
          key={row.label}
          className="flex items-center gap-2"
        >
          {row.color && (
            <i
              className="block size-2.5 rounded-[2px]"
              style={{ background: row.color }}
            />
          )}
          <span className="text-muted-foreground">{row.label}</span>
          <span className="ml-auto pl-3 font-medium tabular-nums">{row.value}</span>
        </div>
      ))}
    </div>
  );
}

export function Segmented<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ key: K; label: string }>;
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex w-fit rounded-md border border-border bg-card p-0.5 text-xs"
    >
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          role="radio"
          aria-checked={value === option.key}
          onClick={() => onChange(option.key)}
          className={cn(
            'rounded px-3 py-1 text-muted-foreground transition-colors hover:bg-chart-hover focus-visible:outline-2 focus-visible:outline-focus-ring',
            value === option.key && 'bg-chart-selected font-medium text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SeriesKey({ items }: { items: ReadonlyArray<{ label: string; color: string }> }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <span
          key={item.label}
          className="flex items-center gap-1.5"
        >
          <i
            className="block size-2.5 rounded-full"
            style={{ background: item.color }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

/** Overall female/male split per audience, the summary under both age charts. */
export function GenderSummary() {
  const colors = [buyerConfig.brand.color, buyerConfig.bench.color];
  return (
    <dl className="mt-3 grid grid-cols-2 gap-6 text-xs">
      {GENDER_GROUPS.map((group, i) => (
        <div key={group.title}>
          <dt className="mb-1 text-muted-foreground">{group.title}整體性別</dt>
          <dd>
            <div className="flex h-2 overflow-hidden rounded-full">
              <i
                className="block h-full"
                style={{ width: `${group.female}%`, background: colors[i] }}
              />
              <i
                className="block h-full flex-1"
                style={{ background: maleStripeCss(colors[i]!) }}
              />
            </div>
            <p className="mt-1 flex justify-between tabular-nums">
              <span>女 {group.female}%</span>
              <span>男 {group.male}%</span>
            </p>
          </dd>
        </div>
      ))}
    </dl>
  );
}
