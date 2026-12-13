import * as MyTraceLight from '@mytracelight/nuxt';
import { defineEventHandler } from '#imports';

export default defineEventHandler(() => {
  MyTraceLight.logger.info('nuxt-4 server log', { 'e2e.attr': 'value' });
  return { ok: true };
});
