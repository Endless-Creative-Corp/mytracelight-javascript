// Bundles the app with `@mytracelight/bun/plugin`. Under `bun run` the SDK cannot inject diagnostics channels into
// packages, so only a bundled app gets the Hapi spans and error handler.
import { mytracelightBunPlugin } from '@mytracelight/bun/plugin';
import { join } from 'node:path';

await Bun.build({
  entrypoints: [join(import.meta.dir, 'src/main.ts')],
  target: 'bun',
  outdir: join(import.meta.dir, 'dist-bun'),
  plugins: [mytracelightBunPlugin({ telemetry: false })],
});
