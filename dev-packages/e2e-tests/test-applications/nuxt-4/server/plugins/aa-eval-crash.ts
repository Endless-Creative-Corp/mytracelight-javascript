import { defineNitroPlugin } from 'nitropack/runtime';

// Throws during module evaluation, before any plugin function runs.
// The `aa-` prefix makes this the first scanned plugin.
if (process.env.MYTRACELIGHT_TEST_EVAL_CRASH) {
  throw new Error('eval-crash-test');
}

export default defineNitroPlugin(() => {});
