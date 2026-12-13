import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0.0',
  environment: 'test',
  transport: loggingTransport,
});

async function run(): Promise<void> {
  MyTraceLight.metrics.count('test.counter', 1, { attributes: { endpoint: '/api/test' } });

  MyTraceLight.metrics.gauge('test.gauge', 42, { unit: 'millisecond', attributes: { server: 'test-1' } });

  MyTraceLight.metrics.distribution('test.distribution', 200, { unit: 'second', attributes: { priority: 'high' } });

  await MyTraceLight.startSpan({ name: 'test-span', op: 'test' }, async () => {
    MyTraceLight.metrics.count('test.span.counter', 1, { attributes: { operation: 'test' } });
  });

  MyTraceLight.setUser({ id: 'user-123', email: 'test@example.com', username: 'testuser' });
  MyTraceLight.metrics.count('test.user.counter', 1, { attributes: { action: 'click' } });

  MyTraceLight.setAttribute('scope_attribute_1', 1);
  MyTraceLight.setAttributes({ scope_attribute_2: { value: 'test' }, scope_attribute_3: { value: 38, unit: 'gigabyte' } });
  MyTraceLight.metrics.count('test.scope.attributes.counter', 1, { attributes: { action: 'click' } });

  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
