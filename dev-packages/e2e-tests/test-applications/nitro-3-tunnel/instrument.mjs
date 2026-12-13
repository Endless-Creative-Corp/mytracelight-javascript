import * as MyTraceLight from '@mytracelight/nitro';

MyTraceLight.init({
  dsn: 'http://public@localhost:3031/1337',
  integrations: [MyTraceLight.serveTunnelIntegration()],
  tracesSampleRate: 1,
});
