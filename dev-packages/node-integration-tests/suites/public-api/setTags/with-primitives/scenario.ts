import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

MyTraceLight.setTag('tag_1', 'foo');
MyTraceLight.setTag('tag_2', Math.PI);
MyTraceLight.setTag('tag_3', false);
MyTraceLight.setTag('tag_4', null);
MyTraceLight.setTag('tag_5', undefined);
MyTraceLight.setTag('tag_6', -1);

MyTraceLight.captureMessage('primitive_tags');
