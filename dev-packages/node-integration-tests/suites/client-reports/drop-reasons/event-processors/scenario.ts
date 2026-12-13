import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

// eslint-disable-next-line @typescript-eslint/no-floating-promises
(async () => {
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    transport: loggingTransport,
  });

  MyTraceLight.addEventProcessor(event => {
    return !event.type ? null : event;
  });

  MyTraceLight.captureException(new Error('this should get dropped by the event processor'));

  await MyTraceLight.flush();

  MyTraceLight.captureException(new Error('this should get dropped by the event processor'));
  MyTraceLight.captureException(new Error('this should get dropped by the event processor'));

  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  MyTraceLight.flush();
})();
