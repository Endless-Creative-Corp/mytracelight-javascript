import * as MyTraceLight from '@mytracelight/nextjs';

export const dynamic = 'force-dynamic';

export default async function FeatureFlagServerComponent() {
  MyTraceLight.buildLaunchDarklyFlagUsedHandler();
  MyTraceLight.launchDarklyIntegration();
  MyTraceLight.openFeatureIntegration();
  new MyTraceLight.OpenFeatureIntegrationHook();
  // @ts-ignore - we just want to test that the statsigIntegration is imported
  MyTraceLight.statsigIntegration();
  // @ts-ignore - we just want to test that the unleashIntegration is imported
  MyTraceLight.unleashIntegration();

  return <div>FeatureFlagServerComponent</div>;
}
