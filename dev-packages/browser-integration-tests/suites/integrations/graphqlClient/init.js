import * as MyTraceLight from '@mytracelight/browser';
// Must import this like this to ensure the test transformation for CDN bundles works
import { graphqlClientIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration(),
    graphqlClientIntegration({
      endpoints: ['http://mytracelight-test.io/foo', 'http://mytracelight-test.io/graphql'],
    }),
  ],
  tracesSampleRate: 1,
});
