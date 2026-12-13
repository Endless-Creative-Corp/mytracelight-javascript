import * as MyTraceLight from '@mytracelight/sveltekit';
import { setupSidecar } from '@spotlightjs/spotlight/sidecar';
import { sequence } from '@sveltejs/kit/hooks';

// not logging anything to console to avoid noise in the test output
export const handleError = MyTraceLight.handleErrorWithMyTraceLight(() => {});

export const handle = sequence(MyTraceLight.mytracelightHandle());

if (import.meta.env.DEV) {
  setupSidecar();
}
