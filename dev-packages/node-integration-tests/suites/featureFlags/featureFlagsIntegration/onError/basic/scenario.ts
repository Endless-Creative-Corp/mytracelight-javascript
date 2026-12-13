import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport, FLAG_BUFFER_SIZE } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  transport: loggingTransport,
  integrations: [MyTraceLight.featureFlagsIntegration()],
});

const flagsIntegration = MyTraceLight.getClient()?.getIntegrationByName<MyTraceLight.FeatureFlagsIntegration>('FeatureFlags');
for (let i = 1; i <= FLAG_BUFFER_SIZE; i++) {
  flagsIntegration?.addFeatureFlag(`feat${i}`, false);
}
flagsIntegration?.addFeatureFlag(`feat${FLAG_BUFFER_SIZE + 1}`, true); // eviction
flagsIntegration?.addFeatureFlag('feat3', true); // update

throw new Error('Test error');
