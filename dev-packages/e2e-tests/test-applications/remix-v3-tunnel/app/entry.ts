import * as MyTraceLight from '@mytracelight/remix/v3/client';

MyTraceLight.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  tracesSampleRate: 1,
});
