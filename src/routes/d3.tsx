import { createFileRoute } from '@tanstack/react-router';

import D3DemoPage from '@/d3/page';

export const Route = createFileRoute('/d3')({
  component: D3DemoPage,
});
