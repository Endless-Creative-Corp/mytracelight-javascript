import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: window._testTraceLifecycle,
  dsn: 'https://public@o42.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracePropagationTargets: ['http://mytracelight-test-site.example'],
  tracesSampleRate: 0.5,
  release: '1.0.0',
  environment: 'staging',
});
