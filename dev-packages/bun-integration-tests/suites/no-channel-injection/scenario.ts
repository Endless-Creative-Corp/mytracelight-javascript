import * as MyTraceLight from '@mytracelight/bun';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  // Bun 1.4.6 and later inject the channels in `bun run`, unless this is `false`.
  enableRuntimeChannelInjection: false,
});
