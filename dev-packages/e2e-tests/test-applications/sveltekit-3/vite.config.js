import adapter from '@sveltejs/adapter-node';
import { mytracelightSvelteKit } from '@mytracelight/sveltekit/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    mytracelightSvelteKit({
      autoUploadSourceMaps: false,
    }),
    // SvelteKit 3 no longer reads `svelte.config.js` - configuration is passed
    // directly to the `sveltekit()` Vite plugin instead.
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter(),
      // Enable SvelteKit's native server-side OpenTelemetry tracing so the MyTraceLight
      // SDK picks up Kit's spans instead of starting its own `http.server` span.
      // `MyTraceLight.init` consequently lives in `src/instrumentation.server.ts`, which
      // SvelteKit loads automatically (the `experimental.instrumentation` flag was
      // removed in 3.0.0-next.8, and `tracing` was promoted out of `experimental`).
      tracing: {
        server: true,
      },
    }),
  ],
});
