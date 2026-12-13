import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0.0',
  environment: 'test',
  transport: loggingTransport,
});

async function run(): Promise<void> {
  // only log attribute
  MyTraceLight.logger.info('log_before_any_scope', { log_attr: 'log_attr_1' }, {});

  MyTraceLight.getGlobalScope().setAttribute('global_scope_attr', true);

  MyTraceLight.getGlobalScope().setAttributes({ array_attr: [1, 2, 3] });

  // global scope, log attribute
  MyTraceLight.logger.info('log_after_global_scope', { log_attr: 'log_attr_2' }, {});

  MyTraceLight.withIsolationScope(() => {
    MyTraceLight.setAttribute('isolation_scope_1_attr', { value: 100, unit: 'millisecond' });

    // global scope, isolation scope, log attribute
    MyTraceLight.logger.info('log_with_isolation_scope', { log_attr: 'log_attr_3' }, {});

    MyTraceLight.withScope(scope => {
      scope.setAttribute('scope_attr', { value: 200, unit: 'millisecond' });

      // global scope, isolation scope, current scope attribute, log attribute
      MyTraceLight.logger.info('log_with_scope', { log_attr: 'log_attr_4' }, {});
    });

    MyTraceLight.withScope(scope2 => {
      scope2.setAttribute('scope_2_attr', { value: 300, unit: 'millisecond' });

      // global scope, isolation scope, current scope attribute, log attribute
      MyTraceLight.logger.info('log_with_scope_2', { log_attr: 'log_attr_5' }, {});
    });
  });

  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
