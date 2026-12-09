import { Popover } from '@base-ui/react/popover';

type CustomCodeRow = { options: string; reason: string };

const RECHARTS_CUSTOM: CustomCodeRow[] = [
  {
    options: '彈性、落地彈跳',
    reason: '範例自行實作 elasticOut 與 bounceOut 緩動公式，再傳給官方的 animationEasing。',
  },
  {
    options: '長條：依序長出、依序＋彈性、依序＋女先男後',
    reason: '用 animationInterpolateFn 計算每根柱子在各幀的尺寸與位置。',
  },
  {
    options: '圓餅：彈出縮放、逐片彈出',
    reason: '用 animationInterpolateFn 計算各幀的扇區外半徑，並套用自訂的回彈公式。',
  },
  {
    options: '熱力圖',
    reason:
      '以 Scatter 搭配自訂 shape 排出熱力圖格子，並把動畫中的 size 換算成縮放與透明度。分批進場另用 animationInterpolateFn 計算各格的動畫進度。色階圖例與佔比範圍橫桿是自訂的 HTML 滑桿，只有拖曳與鍵盤調整。ECharts 版滑鼠移到色階時的「≈ 數值」提示與相近格子標示，這裡沒有，若需要得自行實作。',
  },
  {
    options: '年齡分佈：合計／依性別切換',
    reason:
      '兩種檢視共用同一組女性／男性堆疊長條，切換時讓分界線在長條內移動。合計檢視的男性段不能直接設成 0，否則 Recharts 會略過這段長條，頂端標籤和下次切換的動畫起點也會一起消失，所以改填極小值 1e-6（0.000001），看起來等於 0。',
  },
  {
    options: '長條圖整列反白與右側百分比',
    reason: '用自訂 SVG 圖形畫整列背景，並用 LabelList 的自訂標籤將百分比排在固定欄位。',
  },
];

const ECHARTS_CUSTOM: CustomCodeRow[] = [
  {
    options: '依序長出、依序＋彈性、依序＋女先男後、逐片彈出、熱力圖分批進場',
    reason: '範例自行定義進場順序與延遲公式，再把毫秒數交給官方的 animationDelay。緩動、縮放與淡入由 ECharts 執行。',
  },
  {
    options: '長條圖整列反白與點選',
    reason: '部分圖表用指標座標判斷所在列，再繪製整列反白。可選的圖表也用這個結果更新選取狀態。',
  },
  {
    options: '長條圖右側百分比',
    reason: '用一組透明且停用動畫的堆疊長條，把標籤固定在右側欄位。',
  },
  {
    options: '熱力圖格子外觀',
    reason:
      '色階、圖例與佔比範圍橫桿都用官方 visualMap，格子顏色由 api.visual 取得。範例只設定開啟雙把手（calculable）、把手形狀與框線、兩端文字與數值格式。拖曳時的左右箭頭游標、把手依所在位置的色階上色、滑鼠移到色階時顯示「≈ 數值」並標示數值相近的格子（hoverLink），都是 ECharts 預設行為。格子沒有用內建 heatmap 系列：內建系列沒有進場動畫，格子會填滿整格（間距只能用同背景色的邊框模擬），皇冠標示也畫不出來。因此改用 custom 系列的 renderItem 畫圓角、描邊與文字，並用官方的 enterFrom 設定進場的縮放與透明度。',
  },
];

function CustomCodeTable({ rows }: { rows: CustomCodeRow[] }) {
  return (
    <table className="mt-2 w-full border-collapse text-left">
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.options}
            className="border-t border-grid align-top"
          >
            <th
              scope="row"
              className="w-56 py-2 pr-3 font-medium"
            >
              {row.options}
            </th>
            <td className="py-2 text-muted-foreground">{row.reason}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ChartNotesPopover() {
  return (
    <Popover.Root>
      <Popover.Trigger className="fixed right-6 bottom-6 z-40 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-ink shadow-md hover:bg-chart-hover focus-visible:outline-2 focus-visible:outline-focus-ring data-[popup-open]:bg-chart-selected">
        總結：Recharts vs ECharts
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="top"
          align="end"
          sideOffset={8}
          collisionPadding={24}
          className="z-50"
        >
          <Popover.Popup className="max-h-[calc(100dvh-7rem)] w-[760px] max-w-[calc(100vw-3rem)] overflow-y-auto rounded-lg border border-border bg-card p-5 text-sm text-ink shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <Popover.Title className="text-base font-bold">總結：Recharts vs ECharts</Popover.Title>
              <Popover.Close
                aria-label="關閉"
                className="-mt-1 -mr-1 rounded px-2 text-lg leading-7 text-muted-foreground hover:bg-chart-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                ×
              </Popover.Close>
            </div>

            <p className="mt-3 text-muted-foreground">
              兩套件都提供動畫引擎。下表列出這個範例需要自己實作的動畫計算、圖形與互動。兩邊共用的重播按鈕，以及圖表與側欄的選取同步，也由範例管理。
            </p>

            <section className="mt-4">
              <h3 className="font-semibold">Recharts</h3>
              <CustomCodeTable rows={RECHARTS_CUSTOM} />
              <p className="mt-2 text-muted-foreground">
                長條圖的百分比使用 LabelList，動畫完成後才會顯示。若要讓固定在右側的百分比從一開始就可讀，可用獨立的標籤層。若要讓文字跟著長條移動，可用自訂 shape 依動畫中的長條位置繪製文字。
              </p>
            </section>

            <section className="mt-4">
              <h3 className="font-semibold">ECharts</h3>
              <CustomCodeTable rows={ECHARTS_CUSTOM} />
            </section>

            <section className="mt-4">
              <h3 className="font-semibold">選型建議</h3>
              <p className="mt-2 text-muted-foreground">
                <strong className="text-ink">目前較傾向 ECharts。</strong>
                {' '}主要差異在長條動畫期間的百分比可讀性，以及熱力圖的原生支援。依目前預期的顯示天數，資料量對選型的影響較小。分批進場的正式需求仍待確認。
              </p>
              <div className="mt-2 overflow-x-auto">
                <table aria-label="Recharts 與 ECharts 選型比較" className="w-full min-w-[480px] table-fixed border-collapse text-left">
                  <thead>
                    <tr>
                      <th scope="col" className="w-28 pb-2 pr-3 font-medium">比較項目</th>
                      <th scope="col" className="px-3 pb-2 font-medium">Recharts</th>
                      <th scope="col" className="pl-3 pb-2 font-medium">ECharts</th>
                    </tr>
                  </thead>
                  <tbody className="align-top text-muted-foreground">
                    <tr className="border-t border-grid">
                      <th scope="row" className="py-2 pr-3 font-medium text-ink">動畫期間的百分比</th>
                      <td className="px-3 py-2">內建長條標籤在動畫結束後才顯示。若要提前顯示，需額外維護自訂標籤。</td>
                      <td className="py-2 pl-3">目前範例可在長條動畫期間顯示百分比，也有額外的標籤配置。</td>
                    </tr>
                    <tr className="border-t border-grid">
                      <th scope="row" className="py-2 pr-3 font-medium text-ink">熱力圖</th>
                      <td className="px-3 py-2">沒有內建格狀熱力圖，格子、色階、圖例與範圍篩選都需自行維護。</td>
                      <td className="py-2 pl-3">色階、圖例與範圍篩選可直接用 visualMap。內建 heatmap 系列適合不需進場動畫的基本需求；要動畫或自訂格子外觀時仍需 custom 系列。</td>
                    </tr>
                    <tr className="border-t border-grid">
                      <th scope="row" className="py-2 pr-3 font-medium text-ink">沿用現有 React 元件</th>
                      <td className="px-3 py-2">可直接沿用專案的 shadcn chart，新增一般圖表較貼近團隊現有寫法。</td>
                      <td className="py-2 pl-3">需熟悉 ECharts 的設定方式。專案已有共用元件，可重用 React 整合。</td>
                    </tr>
                    <tr className="border-t border-grid">
                      <th scope="row" className="py-2 pr-3 font-medium text-ink">首次開頁的 JavaScript</th>
                      <td className="px-3 py-2">約 1.02 MB，gzip 後約 307 kB。</td>
                      <td className="py-2 pl-3">約 1.15 MB，gzip 後約 384 kB，比 Recharts 頁面多約 77 kB。</td>
                    </tr>
                    <tr className="border-t border-grid">
                      <th scope="row" className="py-2 pr-3 font-medium text-ink">大量圖形的渲染</th>
                      <td className="px-3 py-2">使用 SVG。向量圖形放大仍清晰，格子、標記等 DOM 元素越多，更新成本通常越高。</td>
                      <td className="py-2 pl-3">本範例使用 Canvas。圖形畫入畫布，可避免為每個格子或標記建立 DOM 元素，通常較適合大量圖形同時更新。</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-muted-foreground">
                JavaScript 大小依本專案的正式建置計算，包含頁面和共用依賴。渲染差異取決於同時顯示的圖形數量與更新頻率。依目前預期的顯示天數，大量資料的渲染優勢權重較低。
              </p>
            </section>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
