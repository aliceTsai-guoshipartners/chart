import { createFileRoute } from '@tanstack/react-router';

import AgentiqChartDemoPage from '@/app';

export const Route = createFileRoute('/')({
  component: AgentiqChartDemoPage,
});
