import { makeBaseBundleConfig, makeBundleConfigVariants } from '@mytracelight-internal/rollup-utils';

const baseBundleConfig = makeBaseBundleConfig({
  bundleType: 'addon',
  entrypoints: ['src/index.ts'],
  licenseTitle: '@mytracelight/replay-canvas',
  outputFileBase: () => 'bundles/replay-canvas',
});

const builds = makeBundleConfigVariants(baseBundleConfig);

export default builds;
