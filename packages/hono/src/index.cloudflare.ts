import { earlyPatchHono } from '@mytracelight/server-utils/no-diagnostic-channels';
import { Hono } from 'hono';

earlyPatchHono(Hono);

export { mytracelight } from './cloudflare/middleware';

export * from '@mytracelight/cloudflare';
