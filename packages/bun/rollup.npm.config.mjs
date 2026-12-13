import { defineConfig } from 'rolldown';
import { makeBaseNPMConfig, makeNPMConfigVariants } from '@mytracelight-internal/rollup-utils';

// The `@mytracelight/bun/import` entry (`bun --preload @mytracelight/bun/import app.ts`), which registers
// the orchestrion diagnostics-channel injection before the app loads.
const orchestrionRuntimeHook = defineConfig({
  input: 'src/import.mjs',
  external: /.*/,
  output: { format: 'esm', file: 'build/import.mjs' },
});

export default [
  orchestrionRuntimeHook,
  ...makeNPMConfigVariants(
    makeBaseNPMConfig({
      // `src/plugin.ts` backs the `@mytracelight/bun/plugin` subpath (the orchestrion
      // `bun build` plugin). It isn't reachable from `src/index.ts`, so we list it
      // as a separate entrypoint to get both ESM and CJS builds.
      entrypoints: ['src/index.ts', 'src/plugin.ts'],
    }),
  ),
];
