import { makeBaseNPMConfig, makeNPMConfigVariants } from '@mytracelight-internal/rollup-utils';

export default makeNPMConfigVariants(
  makeBaseNPMConfig({
    // packages with bundles have a different build directory structure
    hasBundles: true,
  }),
);
