import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

type Circular = {
  self?: Circular;
};

const objCircular: Circular = {};
objCircular.self = objCircular;

MyTraceLight.setContext('non_serializable', objCircular);

MyTraceLight.captureMessage('non_serializable');
