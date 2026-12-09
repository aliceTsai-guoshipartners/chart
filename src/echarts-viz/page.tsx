import { useState } from 'react';

import { PageHeader } from '@/chart-ui';
import '@/echarts-viz/register';
import { AgeColumnsCard } from '@/echarts-viz/age-columns';
import { BrandMorphCard } from '@/echarts-viz/brand-morph';
import { ChannelCapsulesCard } from '@/echarts-viz/channel-capsules';
import { ChannelSankeyCard } from '@/echarts-viz/channel-sankey';
import { FlavorDropletsCard } from '@/echarts-viz/flavor-droplets';
import { FlavorRaceCard } from '@/echarts-viz/flavor-race';
import { HeatmapLiquidCard } from '@/echarts-viz/heatmap-liquid';
import { InterestDrilldownCard } from '@/echarts-viz/interest-drilldown';

export default function EchartsVizPage() {
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="h-dvh overflow-y-auto bg-page p-8 text-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <PageHeader
          title="AgentIQ 圖表雛形（ECharts 視覺）"
          onReplay={() => setReplayKey((k) => k + 1)}
        />
        <div
          key={replayKey}
          className="flex flex-col gap-6"
        >
          <ChannelCapsulesCard />
          <FlavorDropletsCard />
          <InterestDrilldownCard />
          <div className="grid gap-6 lg:grid-cols-2">
            <AgeColumnsCard />
            <BrandMorphCard />
          </div>
          <ChannelSankeyCard />
          <FlavorRaceCard />
          <HeatmapLiquidCard />
        </div>
      </div>
    </div>
  );
}
