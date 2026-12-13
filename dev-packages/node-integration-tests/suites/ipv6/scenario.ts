import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@[2001:db8::1]/1337',
  defaultIntegrations: false,
  sendClientReports: false,
  release: '1.0',
  transport: loggingTransport,
});

MyTraceLight.captureException(new Error(MyTraceLight.getClient()?.getDsn()?.host));
