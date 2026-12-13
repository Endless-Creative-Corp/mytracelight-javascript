import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  attachStacktrace: false,
});

const globalScope = MyTraceLight.getGlobalScope();
const isolationScope = MyTraceLight.getIsolationScope();
const currentScope = MyTraceLight.getCurrentScope();

globalScope.setExtra('aa', 'aa');
isolationScope.setExtra('bb', 'bb');
currentScope.setExtra('cc', 'cc');

MyTraceLight.captureMessage('outer_before');

MyTraceLight.withScope(scope => {
  scope.setExtra('dd', 'dd');
  MyTraceLight.captureMessage('inner');
});

MyTraceLight.captureMessage('outer_after');
