import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  defaultIntegrations: false,
  integrations: [MyTraceLight.breadcrumbsIntegration(), MyTraceLight.consoleIntegration()],
  sampleRate: 1,
});
