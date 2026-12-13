import * as MyTraceLight from '@mytracelight/solidstart';
import { definePlugin } from 'nitro';

export default definePlugin(() => {
  MyTraceLight.init({
    dsn: 'http://public@localhost:3031/1337',
    integrations: [MyTraceLight.serveTunnelIntegration()],
    tracesSampleRate: 1,
  });
});
