import { createRootRoute, Outlet } from '@tanstack/react-router';

import { ChartNotesPopover } from '@/components/chart-notes-popover';

export const Route = createRootRoute({
  // body has no page background, so keep it painted while a route chunk is still loading.
  component: () => (
    <div className="min-h-dvh bg-page">
      <Outlet />
      <ChartNotesPopover />
    </div>
  ),
});
