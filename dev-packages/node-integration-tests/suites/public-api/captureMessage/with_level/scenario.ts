import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  attachStacktrace: false,
});

MyTraceLight.captureMessage('debug_message', 'debug');
MyTraceLight.captureMessage('info_message', 'info');
MyTraceLight.captureMessage('warning_message', 'warning');
MyTraceLight.captureMessage('error_message', 'error');
MyTraceLight.captureMessage('fatal_message', 'fatal');
MyTraceLight.captureMessage('log_message', 'log');
