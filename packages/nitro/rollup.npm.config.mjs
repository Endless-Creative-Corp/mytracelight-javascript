import { makeBaseNPMConfig, makeNPMConfigVariants, makeOrchestrionLoader } from '@mytracelight-internal/rollup-utils';

export default [
  ...makeNPMConfigVariants(
    makeBaseNPMConfig({
      entrypoints: ['src/index.ts', 'src/runtime/plugins/server.ts'],
      packageSpecificConfig: {
        external: [/^nitro/, /^#nitro\//, /^srvx/, /^@mytracelight\/opentelemetry/],
      },
    }),
    { emitCjs: false },
  ),
  ...makeOrchestrionLoader('./build'),
];
