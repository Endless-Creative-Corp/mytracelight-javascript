import * as MyTraceLight from '@mytracelight/tanstackstart-react';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/custom-monitor')({
  server: MyTraceLight.createMyTraceLightTunnelRoute({ allowedDsns: ['http://public@localhost:3031/1337'] }),
});
