import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: loggingTransport,
  clientReportFlushInterval: 5000,
  beforeSend(event) {
    return !event.type ? null : event;
  },
});

MyTraceLight.captureException(new Error('this should get dropped by before send'));
