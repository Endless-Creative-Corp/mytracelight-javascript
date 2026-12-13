import { makeBaseNPMConfig, makeNPMConfigVariants } from '@mytracelight-internal/rollup-utils';

export default [
  ...makeNPMConfigVariants(
    makeBaseNPMConfig({
      entrypoints: [
        'src/index.server.ts',
        'src/index.client.ts',
        'src/client/index.ts',
        'src/server/index.ts',
        'src/module.ts',
      ],
      packageSpecificConfig: {
        external: ['nuxt/app'],
      },
    }),
  ),
];
