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
  MyTraceLight.getIsolationScope().setExtra('dd', 'dd');
  scope.setExtra('ee', 'ee');
  MyTraceLight.captureMessage('inner');
});

MyTraceLight.withIsolationScope(() => {
  MyTraceLight.getIsolationScope().setExtra('ff', 'ff');
  MyTraceLight.getCurrentScope().setExtra('gg', 'gg');
  MyTraceLight.captureMessage('inner_async_context');
});

MyTraceLight.captureMessage('outer_after');
