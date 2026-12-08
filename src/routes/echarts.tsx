import { createFileRoute } from '@tanstack/react-router';

import EchartsDemoPage from '@/echarts-page';

export const Route = createFileRoute('/echarts')({
  component: EchartsDemoPage,
});
