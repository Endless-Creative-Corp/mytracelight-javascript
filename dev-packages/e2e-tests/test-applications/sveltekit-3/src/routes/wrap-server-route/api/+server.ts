import { wrapServerRouteWithMyTraceLight } from '@mytracelight/sveltekit';
import { error } from '@sveltejs/kit';

export const GET = wrapServerRouteWithMyTraceLight(async () => {
  error(500, 'error() error');
});
