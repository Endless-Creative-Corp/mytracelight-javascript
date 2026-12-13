import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport, MAX_FLAGS_PER_SPAN } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [MyTraceLight.featureFlagsIntegration()],
});

const flagsIntegration = MyTraceLight.getClient()?.getIntegrationByName<MyTraceLight.FeatureFlagsIntegration>('FeatureFlags');

MyTraceLight.startSpan({ name: 'test-root-span' }, () => {
  MyTraceLight.startSpan({ name: 'test-span' }, () => {
    MyTraceLight.startSpan({ name: 'test-nested-span' }, () => {
      for (let i = 1; i <= MAX_FLAGS_PER_SPAN; i++) {
        flagsIntegration?.addFeatureFlag(`feat${i}`, false);
      }
      flagsIntegration?.addFeatureFlag(`feat${MAX_FLAGS_PER_SPAN + 1}`, true); // dropped flag
      flagsIntegration?.addFeatureFlag('feat3', true); // update
    });
  });
});
