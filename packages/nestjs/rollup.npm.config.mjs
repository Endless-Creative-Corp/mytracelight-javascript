import { makeBaseNPMConfig, makeNPMConfigVariants } from '@mytracelight-internal/rollup-utils';

export default makeNPMConfigVariants(
  makeBaseNPMConfig({
    entrypoints: ['src/index.ts', 'src/setup.ts', 'src/bundler-plugin/webpack.ts'],
  }),
);
