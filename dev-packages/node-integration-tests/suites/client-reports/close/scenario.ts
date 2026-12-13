import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

// eslint-disable-next-line @typescript-eslint/no-floating-promises
(async () => {
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    transport: loggingTransport,
    beforeSend() {
      return null;
    },
  });

  // `contextLinesIntegration` processes events with stack frames asynchronously,
  // so the drop is only recorded after `close()` has started.
  MyTraceLight.captureException(new Error('this should get dropped by beforeSend'));

  await MyTraceLight.close();
})();
