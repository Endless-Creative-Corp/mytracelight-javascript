import * as MyTraceLight from '@mytracelight/tanstackstart-react';

MyTraceLight.init({
  dsn: 'http://public@localhost:3031/1337',
  tracesSampleRate: 1,
});
