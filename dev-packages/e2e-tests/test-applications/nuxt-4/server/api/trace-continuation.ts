import * as MyTraceLight from '@mytracelight/nuxt';
import { defineEventHandler } from '#imports';

export default defineEventHandler(() => {
  MyTraceLight.captureMessage('trace continuation');
  return { ok: true };
});
