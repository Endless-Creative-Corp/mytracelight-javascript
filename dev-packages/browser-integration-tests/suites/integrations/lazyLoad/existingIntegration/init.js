import * as MyTraceLight from '@mytracelight/browser';
import { httpClientIntegration } from '@mytracelight/browser';

window.MyTraceLight = {
  ...MyTraceLight,
  // This would be done by the CDN bundle otherwise
  httpClientIntegration: httpClientIntegration,
};

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [],
});
