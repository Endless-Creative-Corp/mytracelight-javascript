import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: integrations => {
    integrations.push(MyTraceLight.browserTracingIntegration());
    return integrations.filter(i => i.name !== 'BrowserSession');
  },
  tracesSampleRate: 0,
});
