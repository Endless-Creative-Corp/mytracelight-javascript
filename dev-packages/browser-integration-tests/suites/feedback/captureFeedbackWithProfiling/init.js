import * as MyTraceLight from '@mytracelight/browser';
// Import these separately so that generatePlugin can handle them for CDN scenarios
// eslint-disable-next-line import/no-duplicates
import { browserProfilingIntegration } from '@mytracelight/browser';
// eslint-disable-next-line import/no-duplicates
import { feedbackIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration(),
    browserProfilingIntegration(),
    feedbackIntegration({
      tags: { from: 'integration init' },
    }),
  ],
  tracesSampleRate: 1.0,
  profileSessionSampleRate: 1,
  profileLifecycle: 'trace',
});
