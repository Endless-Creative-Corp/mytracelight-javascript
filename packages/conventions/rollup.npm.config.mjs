import { makeBaseNPMConfig, makeNPMConfigVariants } from '@mytracelight-internal/rollup-utils';

export default makeNPMConfigVariants(
  makeBaseNPMConfig({
    entrypoints: ['src/attributes.ts', 'src/metrics.ts', 'src/op.ts'],
  }),
);
