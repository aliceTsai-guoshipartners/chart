import { useState } from 'react';

import { PageHeader } from '@/chart-ui';
import { AgePyramidCard } from '@/d3/age-pyramid';
import { BrandWaffleCard } from '@/d3/brand-waffle';
import { ChannelBubblesCard } from '@/d3/channel-bubbles';
import { ChannelDumbbellCard } from '@/d3/channel-dumbbell';
import { FlavorRadialCard } from '@/d3/flavor-radial';
import { FlavorRidgelineCard } from '@/d3/flavor-ridgeline';
import { HeatmapBubbleCard } from '@/d3/heatmap-bubbles';
import { InterestOrbitCard } from '@/d3/interest-orbit';

export default function D3DemoPage() {
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="h-dvh overflow-y-auto bg-page p-8 text-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <PageHeader
          title="AgentIQ 圖表雛形（D3 客製）"
          onReplay={() => setReplayKey((k) => k + 1)}
        />
        <div
          key={replayKey}
          className="flex flex-col gap-6"
        >
          <ChannelDumbbellCard />
          <FlavorRadialCard />
          <InterestOrbitCard />
          <div className="grid gap-6 lg:grid-cols-2">
            <AgePyramidCard />
            <BrandWaffleCard />
          </div>
          <ChannelBubblesCard />
          <FlavorRidgelineCard />
          <HeatmapBubbleCard />
        </div>
      </div>
    </div>
  );
}
