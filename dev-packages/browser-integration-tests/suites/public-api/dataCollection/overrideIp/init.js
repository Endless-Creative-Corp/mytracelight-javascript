import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1,
  dataCollection: { userInfo: false },
  _metadata: {
    sdk: {
      settings: {
        infer_ip: 'auto',
      },
    },
  },
});
