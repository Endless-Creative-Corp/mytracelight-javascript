import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '0.1',
  integrations: [MyTraceLight.browserSessionIntegration({ lifecycle: 'route' })],
  initialScope: {
    user: {
      id: '1337',
      email: 'user@name.com',
      username: 'user1337',
    },
  },
});
