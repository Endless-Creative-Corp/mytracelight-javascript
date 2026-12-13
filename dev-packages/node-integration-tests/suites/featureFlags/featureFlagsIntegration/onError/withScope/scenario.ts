import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

const flagsIntegration = MyTraceLight.featureFlagsIntegration();

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  transport: loggingTransport,
  integrations: [flagsIntegration],
});

async function run(): Promise<void> {
  flagsIntegration.addFeatureFlag('shared', true);

  MyTraceLight.withScope(() => {
    flagsIntegration.addFeatureFlag('forked', true);
    flagsIntegration.addFeatureFlag('shared', false);
    MyTraceLight.captureException(new Error('Error in forked scope'));
  });

  await MyTraceLight.flush();

  flagsIntegration.addFeatureFlag('main', true);

  throw new Error('Error in main scope');
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
