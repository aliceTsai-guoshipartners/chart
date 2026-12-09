# AgentIQ 圖表雛形

用同一組資料，分別以 Recharts 與 ECharts 實作 AgentIQ 的圖表與進場動畫，比較兩個套件的寫法、動畫參數與需要自行實作的部分，作為選型依據。另有 D3 客製版與 ECharts 視覺版，比較兩種技術在設計自由度與視覺表現上的差異。

畫面右下角的「總結：Recharts vs ECharts」整理了比較結果與選型建議。

## 頁面

| 路徑 | 內容 |
| --- | --- |
| `/` | Recharts 版 |
| `/echarts` | ECharts 版 |
| `/d3` | D3 客製版：重新設計圖形，例如啞鈴圖、同心環、環繞泡泡、方格圖、通路泡泡（規模／滲透兩種排列）、山脊圖、泡泡矩陣 |
| `/echarts-viz` | ECharts 視覺版：Custom Series、Graphic、VisualMap、Universal Transition、ZRender 的進階用法 |

四頁使用相同資料，前兩頁的圖表相同：香味銷售趨勢、香味銷售佔比、香味 × 功能熱力圖、買家網海興趣、品牌銷售佔比、年齡分佈、全品類通路分類銷售分析與通路分類分析。圖表可以切換動畫預設並重播。

圖表資料是寫死的靜態資料，沒有串接 API，放在 `src/chart-data.ts`。

## 技術

- React 19、TypeScript、Vite
- TanStack Router（檔案式路由，`src/routes/`）
- Tailwind CSS v4，色彩 token 定義在 `src/index.css`
- Recharts 3、ECharts 6、D3 7
- Base UI（Slider、Popover）

## 開發

需要 Node.js 22 以上與 pnpm。

```bash
pnpm install
pnpm run dev      # http://localhost:5022
pnpm run build    # 型別檢查並建置到 dist/
pnpm run preview  # 預覽建置結果
```

## 部署

推送到 `main` 時，`.github/workflows/deploy-pages.yml` 會建置並部署到 GitHub Pages，也可以在 Actions 頁手動執行。

- 建置時以 `--base` 帶入 Pages 的子路徑（例如 `/chart/`），路由也會依 `import.meta.env.BASE_URL` 設定 basepath。
- GitHub Pages 不支援 SPA 改寫，所以會把 `index.html` 複製成 `404.html`，直接開啟或重新整理 `/echarts` 時才能正常載入。
- 第一次使用前，要在 repo 的 Settings → Pages 把 Source 設為「GitHub Actions」。
