import type { ChartConfig } from '@/components/ui/chart';

export const FLAVOR_SERIES = [
  { key: 'fragrance', label: '香氛馨香', color: 'var(--series-brand)' },
  { key: 'floral', label: '花香', color: 'var(--series-peach)' },
  { key: 'fresh', label: '清新自然', color: 'var(--series-bench)' },
  { key: 'citrus', label: '柑橘', color: 'var(--series-gold)' },
  { key: 'unscented', label: '無香', color: 'var(--series-violet)' },
  { key: 'tea', label: '茶香', color: 'var(--series-slate)' },
  { key: 'other', label: '其他香味', color: 'var(--series-other)', dashed: true },
] as const;

export type FlavorKey = (typeof FLAVOR_SERIES)[number]['key'];

export const FLAVOR_WEEKS: Array<{ week: string; range: string } & Record<FlavorKey, number>> = [
  ['06/29', '06/29–07/05', 49.4, 33.3, 19.1, 13.4, 7.8, 5.9, 8.5],
  ['07/06', '07/06–07/12', 46.5, 35.2, 17.7, 13.7, 7.3, 7.0, 9.3],
  ['07/13', '07/13–07/19', 46.4, 35.0, 20.2, 13.0, 9.4, 6.9, 11.0],
  ['07/20', '07/20–07/26', 42.9, 36.1, 22.9, 12.6, 8.8, 6.8, 10.9],
  ['07/27', '07/27–08/02', 41.5, 36.4, 21.2, 12.0, 10.5, 5.9, 10.6],
  ['08/03', '08/03–08/09', 41.8, 37.3, 17.9, 10.8, 10.3, 5.9, 16.6],
  ['08/10', '08/10–08/16', 46.8, 33.1, 19.5, 12.3, 10.6, 6.7, 14.5],
  ['08/17', '08/17–08/23', 44.4, 33.4, 21.5, 11.8, 10.2, 6.4, 12.5],
  ['08/24', '08/24–08/30', 43.2, 37.0, 17.9, 12.7, 9.2, 6.0, 12.2],
  ['08/31', '08/31–09/06', 42.7, 37.0, 20.0, 11.7, 11.9, 7.2, 10.3],
  ['09/07', '09/07–09/13', 44.3, 36.3, 18.1, 11.9, 12.6, 5.8, 11.5],
  ['09/14', '09/14–09/20', 44.7, 32.8, 16.6, 16.3, 9.9, 4.9, 10.4],
  ['09/21', '09/21–09/27', 45.3, 32.7, 17.7, 14.1, 11.0, 5.9, 11.6],
].map(([week, range, ...values]) => ({
  week: week as string,
  range: range as string,
  ...(Object.fromEntries(FLAVOR_SERIES.map((s, i) => [s.key, values[i] as number])) as Record<
    FlavorKey,
    number
  >),
}));

export const flavorConfig = Object.fromEntries(
  FLAVOR_SERIES.map((s) => [s.key, { label: s.label, color: s.color }]),
) satisfies ChartConfig;

export const FLAVOR_SHARES = {
  fragrance: 44.6,
  floral: 34.9,
  fresh: 19.2,
  citrus: 12.7,
  unscented: 10.1,
  tea: 6.2,
  other: 11.6,
} satisfies Record<FlavorKey, number>;

export const FLAVOR_RANKING = FLAVOR_SERIES.map(({ key, label, color }, index) => ({
  label,
  rank: key === 'other' ? '—' : String(index + 1),
  share: FLAVOR_SHARES[key],
  fill: color,
}));

export const flavorRankingConfig = {
  share: { label: '銷售佔比', color: 'var(--series-brand)' },
} satisfies ChartConfig;

export const HEATMAP_FUNCTIONS = [
  '抗菌',
  '強效潔淨',
  '溫和低敏',
  '除臭消臭',
  '天然成分',
  '室內晾衣',
  '其他功能',
];
export const HEATMAP_SHARES = [
  [22.4, 18.2, 5.0, 8.5, 15.4, 8.0, 10.6],
  [9.6, 7.8, 5.8, 4.2, 7.6, 3.2, 6.8],
  [12.1, 6.9, 5.5, 1.8, 3.5, 0.1, 2.4],
  [6.3, 1.3, 2.9, 5.7, 4.2, 1.3, 0.8],
  [15.6, 7.1, 2.2, 2.5, 7.4, 0.1, 0.4],
  [4.7, 3.6, 1.0, 1.3, 3.3, 0.1, 1.6],
  [5.7, 3.5, 3.4, 1.6, 7.0, 1.1, 4.3],
];
export const HEATMAP_RANKS = [
  [1, 2, 22, 8, 4, 9, 6],
  [7, 10, 18, 26, 11, 32, 16],
  [5, 15, 21, 37, 28, 48, 35],
  [17, 42, 33, 19, 25, 40, 45],
  [3, 13, 36, 34, 12, 47, 46],
  [23, 27, 44, 41, 31, 49, 38],
  [20, 29, 30, 39, 14, 43, 24],
];
export const HEATMAP_DATA = HEATMAP_SHARES.flatMap((shares, row) =>
  shares.map((share, column) => {
    const rank = HEATMAP_RANKS[row]?.[column];
    if (rank === undefined) throw new Error('Missing heatmap rank');
    return { row, column, share, rank };
  }),
);
export type HeatmapCell = (typeof HEATMAP_DATA)[number];

export const HEATMAP_RANKING = [...HEATMAP_DATA].sort((first, second) => first.rank - second.rank);

/** 某格在同香味（列）或同功能（欄）中的名次（1 起算）與該列／欄的第一名。 */
export function heatmapRankWithin(cell: HeatmapCell, dimension: 'row' | 'column') {
  const group = HEATMAP_RANKING.filter((other) => other[dimension] === cell[dimension]);
  return { rank: group.indexOf(cell) + 1, leader: group[0]! };
}


export function heatmapCellLabel(cell: HeatmapCell) {
  return `${FLAVOR_SERIES[cell.row]?.label} × ${HEATMAP_FUNCTIONS[cell.column]}`;
}

export const HEATMAP_TICKS = HEATMAP_FUNCTIONS.map((_, index) => index);
export const HEATMAP_DOMAIN = [-0.5, HEATMAP_TICKS.length - 0.5];
export const HEATMAP_MAX = Math.ceil(Math.max(...HEATMAP_DATA.map(({ share }) => share)));

/** Share range a cell must fall in to keep its color; outside it the cell turns --heatmap-off. */
export type HeatmapRange = readonly [number, number];
export const HEATMAP_FULL_RANGE: HeatmapRange = [0, HEATMAP_MAX];
export const isInHeatmapRange = (share: number, [low, high]: HeatmapRange) => share >= low && share <= high;

/** Percent of --heatmap-high mixed into --heatmap-low: HEATMAP_MIN_STRENGTH at 0%, 100 at HEATMAP_MAX. */
export const HEATMAP_MIN_STRENGTH = 12;
export const heatmapStrength = (share: number) =>
  Math.round(HEATMAP_MIN_STRENGTH + (share / HEATMAP_MAX) * (100 - HEATMAP_MIN_STRENGTH));

export type BuyerKey = 'brand' | 'bench';

/** `female` is the female share inside each age group; weighted by age share it matches GENDER_GROUPS. */
export const AGE_DATA = [
  { group: '15–17 歲', brand: 1, bench: 1, female: { brand: 55, bench: 58 } },
  { group: '18–24 歲', brand: 7, bench: 15, female: { brand: 70, bench: 72 } },
  { group: '25–34 歲', brand: 23, bench: 24, female: { brand: 66, bench: 68 } },
  { group: '35–44 歲', brand: 34, bench: 30, female: { brand: 62, bench: 63 } },
  { group: '45–54 歲', brand: 26, bench: 24, female: { brand: 58, bench: 60 } },
  { group: '55 歲以上', brand: 10, bench: 7, female: { brand: 56, bench: 55 } },
];
export type AgeRow = (typeof AGE_DATA)[number];

export function ageGenderText(row: AgeRow, key: BuyerKey) {
  return `女 ${row.female[key]}% · 男 ${100 - row.female[key]}%`;
}

/** Splits one audience's age share into female and male parts for a stacked bar. */
export function ageGenderSplit(row: AgeRow, key: BuyerKey) {
  const female = (row[key] * row.female[key]) / 100;
  return { female, male: row[key] - female };
}

/** Male segments reuse the audience color mixed toward the card, so color still means audience. */
export const MALE_SHADE_WEIGHT = 0.45;
export function maleShade(color: string) {
  return `color-mix(in srgb, ${color} ${MALE_SHADE_WEIGHT * 100}%, var(--card))`;
}

/** Male segments also get diagonal stripes in the audience color, so gender doesn't rest on shade alone. */
export const MALE_STRIPE = { width: 1.5, gap: 2.5 } as const;
export const MALE_STRIPE_PERIOD = MALE_STRIPE.width + MALE_STRIPE.gap;
export function maleStripeCss(color: string) {
  return `repeating-linear-gradient(-45deg, ${color} 0 ${MALE_STRIPE.width}px, ${maleShade(color)} ${MALE_STRIPE.width}px ${MALE_STRIPE_PERIOD}px)`;
}

export const buyerConfig = {
  brand: { label: '橘子工坊買家', color: 'var(--series-brand)' },
  bench: { label: '同品類買家', color: 'var(--series-bench)' },
} satisfies ChartConfig;

export const GENDER_GROUPS = [
  { title: '橘子工坊', female: 62, male: 38 },
  { title: '同品類', female: 64, male: 36 },
];

export const genderConfig = {
  female: { label: '女性', color: 'var(--series-brand)' },
  male: { label: '男性', color: 'var(--series-bench)' },
} satisfies ChartConfig;

export const BRAND_SPLIT_COLORS = [
  'var(--series-brand)',
  'var(--series-peach)',
  'var(--series-rest)',
] as const;
export const BRAND_SPLIT_LABELS = ['橘子工坊', '他牌 TOP 3', '其他'] as const;

/** 品類分析「品牌銷售佔比分佈」：分析期間內洗衣精品類金額的品牌拆分。`note` 是 tooltip 與圖例的補充說明。 */
export type BrandShare = { key: string; label: string; share: number; fill: string; note?: string };
export const BRAND_SALES_METRIC = '洗衣精品類金額佔比';
export const BRAND_SALES_SHARE: readonly BrandShare[] = [
  { key: 'brand', label: BRAND_SPLIT_LABELS[0], share: 4.1, fill: BRAND_SPLIT_COLORS[0] },
  {
    key: 'top3',
    label: BRAND_SPLIT_LABELS[1],
    share: 24.5,
    fill: BRAND_SPLIT_COLORS[1],
    note: '橘子工坊在洗衣精品類中銷售佔比前三大競品（3 個品牌）的合計，不揭露個別品牌',
  },
  {
    key: 'rest',
    label: BRAND_SPLIT_LABELS[2],
    share: 71.4,
    fill: BRAND_SPLIT_COLORS[2],
    note: '其餘 7 個已識別品牌與未分類品項的合計',
  },
];
export const BRAND_SALES_PERIOD = '2026/07/01–09/30';

export const CHANNEL_SHARE = [
  { key: 'ecommerce', label: '電商平台', share: 48.9, fill: 'var(--channel-1)', brands: [2.6, 25.6, 71.9] },
  { key: 'hypermarket', label: '量販店', share: 21.2, fill: 'var(--channel-2)', brands: [12.0, 27.3, 60.7] },
  { key: 'supermarket', label: '超級市場', share: 7.8, fill: 'var(--channel-3)', brands: [2.6, 38.7, 58.6] },
  { key: 'drugstore', label: '藥妝店', share: 3.3, fill: 'var(--channel-4)', brands: [0.8, 61.1, 38.1] },
  { key: 'convenience', label: '便利商店', share: 1.5, fill: 'var(--channel-5)', brands: [0.2, 22.0, 77.8] },
  { key: 'department', label: '百貨公司', share: 1.2, fill: 'var(--channel-6)', brands: [1.7, 31.7, 66.5] },
  { key: 'pharmacy', label: '藥局', share: 0.2, fill: 'var(--channel-7)', brands: [1.1, 13.0, 85.9] },
  { key: 'other', label: '其他通路分類', share: 15.9, fill: 'var(--channel-8)', brands: [0.3, 2.8, 96.9] },
];

export const channelShareConfig = Object.fromEntries(
  CHANNEL_SHARE.map((d) => [d.key, { label: d.label, color: d.fill }]),
) satisfies ChartConfig;

export const BUYER_INTEREST = [
  { name: '消費生活', share: 85, index: 1.1, topics: [
    ['百貨公司', 54, 0.99], ['折扣', 54, 1.03], ['夜市與傳統市場', 51, 0.91],
    ['精打細算', 49, 0.96], ['春節', 44, 0.85],
  ] },
  { name: '新聞時事', share: 77, index: 0.86, topics: [
    ['商業與經濟新聞', 54, 0.78], ['國際新聞', 53, 0.79], ['環境議題', 52, 0.89],
    ['政治', 48, 0.77], ['天氣', 46, 0.71],
  ] },
  { name: '旅遊美食', share: 70, index: 1, topics: [
    ['早餐', 44, 0.81], ['甜點冰品', 43, 0.84], ['美食推薦', 41, 0.75],
    ['乳製品', 41, 0.78], ['速食迷', 35, 0.73],
  ] },
  { name: '家庭生活', share: 68, index: 0.96, topics: [
    ['衛浴用品', 47, 0.88], ['餐廚用具', 45, 0.8], ['嬰幼兒餵食', 45, 0.83],
    ['嬰幼兒與兒童用品', 45, 0.87], ['休閒零食', 45, 0.83],
  ] },
  { name: '健康保健', share: 67, index: 0.94, topics: [
    ['心理健康', 43, 0.76], ['失禁照護', 41, 0.76], ['中醫', 41, 0.77],
    ['腸胃保健', 40, 0.7], ['過敏', 37, 0.75],
  ] },
] as const;

export const CHANNEL_CATEGORIES = [
  { label: '量販店', buyerCount: { brand: 7688, bench: 110993 }, brand: 54.6, bench: 27.6, index: 198, brandAov: 773, benchAov: 424 },
  { label: '電商平台', buyerCount: { brand: 4442, bench: 139684 }, brand: 31.5, bench: 34.7, index: 91, brandAov: 629, benchAov: 675 },
  { label: '超級市場', buyerCount: { brand: 1490, bench: 86115 }, brand: 10.6, bench: 21.4, index: 49, brandAov: 294, benchAov: 191 },
  { label: '藥妝店', buyerCount: { brand: 218, bench: 38292 }, brand: 1.5, bench: 9.5, index: 16, brandAov: 292, benchAov: 196 },
  { label: '百貨公司', buyerCount: { brand: 152, bench: 7655 }, brand: 1.1, bench: 1.9, index: 57, brandAov: 313, benchAov: 359 },
  { label: '藥局', buyerCount: { brand: 20, bench: 2616 }, brand: 0.2, bench: 1.0, index: 22, brandAov: 297, benchAov: 206 },
  { label: '便利商店', buyerCount: { brand: 5, bench: 11009 }, brand: 0.0, bench: 3.0, index: 1, brandAov: 858, benchAov: 312 },
];
