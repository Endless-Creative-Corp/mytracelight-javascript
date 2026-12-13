import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

const client = MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  defaultIntegrations: false,
});

const customScope = new MyTraceLight.Scope();
customScope.setClient(client);
customScope.update({ user: { username: 'h4cktor' } });

async function run(): Promise<void> {
  MyTraceLight.logger.info('test info', { foo: 'bar1' }, { scope: customScope });
  MyTraceLight.logger.info('test info with %d', [1], { foo: 'bar2' }, { scope: customScope });
  MyTraceLight.logger.info(MyTraceLight.logger.fmt`test info with fmt ${1}`, { foo: 'bar3' }, { scope: customScope });

  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
