/** Canvas renderers and color math need literal colors, so read the CSS tokens defined in index.css. */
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
