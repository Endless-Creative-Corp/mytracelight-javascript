import { withMyTraceLightConfig } from '@mytracelight/svelte';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const config = {
  // Consult https://svelte.dev/docs#compile-time-svelte-preprocess
  // for more information about preprocessors
  preprocess: vitePreprocess(),
};

const configWithMyTraceLight = withMyTraceLightConfig(config, {
  componentTracking: { trackComponents: true, trackInit: true },
});

export default configWithMyTraceLight;
