import * as MyTraceLight from '@mytracelight/browser';
import { feedbackIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [feedbackIntegration({ colorScheme: 'light' })],
});
