import * as MyTraceLight from '@mytracelight/browser';
// Import this separately so that generatePlugin can handle it for CDN scenarios
import { feedbackIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration(), feedbackIntegration()],
  tracePropagationTargets: ['http://mytracelight-test-site.example'],
  tracesSampleRate: 1,
});
