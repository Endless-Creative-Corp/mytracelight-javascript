import * as MyTraceLight from '@mytracelight/browser';
import { httpClientIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [httpClientIntegration()],
  tracesSampleRate: 1,
  dataCollection: {
    cookies: false,
    httpHeaders: { request: false, response: false },
  },
});
