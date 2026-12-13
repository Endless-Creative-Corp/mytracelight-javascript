import * as MyTraceLight from '@mytracelight/bun';

MyTraceLight.initWithoutDefaultIntegrations({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
});
