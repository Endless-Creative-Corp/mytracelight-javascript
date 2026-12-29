import * as fs from 'node:fs';

// Nuxt 4 defaults `sourcemap.client` to `false`, which the SDK respects as a deliberate opt-out, so
// an app that never mentions `sourcemap`, uploads nothing client-side. `'hidden'` is what the SDK's
// own warning tells users to set, which makes it the setup worth regression-testing.
const keepClientSourceMaps = process.env.E2E_KEEP_CLIENT_SOURCEMAPS === 'true';

// Without an auth token nothing is uploaded, but MyTraceLight still removes the client maps it enabled.
const noUpload = process.env.E2E_NO_UPLOAD === 'true';

// With `sourcemap.client` unset, MyTraceLight enables the client maps and removes them from the build output itself. The
// output directories differ per Nitro preset.
const nitroPreset = process.env.NITRO_PRESET;

// `manual-upload`: with `sourcemap.client` unset, MyTraceLight uploads nothing and keeps the maps it enabled, for an upload
// with the CLI.
// `delete-all`: MyTraceLight removes the client maps the app enabled and the server maps Nuxt enables.
const variant = process.env.E2E_VARIANT;

// The static variant adds `nuxt-security` SRI, so the prerendered pages carry integrity hashes of the client files.
const sri = process.env.NUXT_COMMAND === 'generate';

// The experimental Vite server runs no Nitro, so the MyTraceLight Vite plugin uploads and removes the server maps too.
const viteServer = process.env.E2E_VITE_SERVER === 'true';

type OutputBundle = Record<string, { type: string; fileName: string; code?: string }>;

// The bundler emits no map for a chunk without mappable source, such as Vue's export helper, so its debug ID
// cannot be uploaded.
// Recorded before the MyTraceLight plugin removes the maps it enabled from the bundle.
function recordChunksWithoutSourceMap() {
  return {
    name: 'record-chunks-without-source-map',
    apply: 'build' as const,
    generateBundle(_options: unknown, bundle: OutputBundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk' || !output.code || bundle[`${output.fileName}.map`]) {
          continue;
        }
        for (const match of output.code.matchAll(/mytracelight-dbid-([\da-f-]{36})/gi)) {
          fs.appendFileSync('.tmp_debug_ids_without_source_map', `${match[1]!.toLowerCase()}\n`);
        }
      }
    },
  };
}

export default defineNuxtConfig({
  compatibilityDate: '2025-06-06',
  imports: { autoImport: false },

  sourcemap: { client: nitroPreset || noUpload || viteServer || variant === 'manual-upload' ? undefined : 'hidden' },

  ...(viteServer && { server: { builder: 'vite' } }),

  nitro: { preset: nitroPreset },

  vite: { plugins: [recordChunksWithoutSourceMap()] },

  modules: sri ? ['nuxt-security', '@mytracelight/nuxt/module'] : ['@mytracelight/nuxt/module'],

  ...(sri && { security: { sri: true } }),

  runtimeConfig: {
    public: {
      mytracelight: {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      },
    },
  },

  mytracelight: {
    mytracelightUrl: 'http://localhost:3032',
    authToken: noUpload ? undefined : 'fake-auth-token',
    org: 'test-org',
    project: 'test-project',
    release: { name: 'test-release' },
    // Dropping `filesToDeleteAfterUpload` is the whole point of the "kept" variant: MyTraceLight should
    // upload the maps and leave the emitted files alone.
    sourcemaps:
      variant === 'manual-upload'
        ? { upload: false, delete: false }
        : variant === 'delete-all' || viteServer
          ? { delete: true }
          : keepClientSourceMaps || nitroPreset || noUpload
            ? {}
            : { filesToDeleteAfterUpload: ['.output/public/**/*.map'] },
    debug: true,
  },
});
