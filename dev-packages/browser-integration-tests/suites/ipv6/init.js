import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@[2001:db8::1]/1337',
  sendClientReports: false,
  defaultIntegrations: false,
});
