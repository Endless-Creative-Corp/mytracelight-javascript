import * as MyTraceLight from '@mytracelight/tanstackstart-react';
import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
  });

  if (!router.isServer) {
    MyTraceLight.addIntegration(MyTraceLight.tanstackRouterBrowserTracingIntegration(router));
  }

  return router;
};
