import { MYTRACELIGHT_SEGMENT_NAME_SOURCE, MYTRACELIGHT_OP } from '@mytracelight/conventions/attributes';
import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracePropagationTargets: [/\/v0/, 'v1'],
  tracesSampleRate: 1,
  integrations: [],
  transport: loggingTransport,
});

MyTraceLight.startSpan(
  {
    name: 'GET /route/1',
    attributes: {
      'http.request.method': 'GET',
      'http.route': '/route',
      [MYTRACELIGHT_OP]: 'http.server',
      [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url',
    },
  },
  () => {
    // noop
  },
);
