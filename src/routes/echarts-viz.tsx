import { createFileRoute } from '@tanstack/react-router';

import EchartsVizPage from '@/echarts-viz/page';

export const Route = createFileRoute('/echarts-viz')({
  component: EchartsVizPage,
});
