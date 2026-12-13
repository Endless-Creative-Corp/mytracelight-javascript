import { GLOBAL_OBJ } from '@mytracelight/core';

const CLOUDFLARE_ENTRY_WRAPPED_FLAG = '__MYTRACELIGHT_NUXT_CLOUDFLARE_ENTRY_WRAPPED__';

type GlobalWithCloudflareEntryFlag = typeof GLOBAL_OBJ & { [CLOUDFLARE_ENTRY_WRAPPED_FLAG]?: boolean };

/** Records that the MyTraceLight Nuxt module wrapped the Worker entry with `withMyTraceLight`. */
export function markCloudflareEntryWrapped(): void {
  (GLOBAL_OBJ as GlobalWithCloudflareEntryFlag)[CLOUDFLARE_ENTRY_WRAPPED_FLAG] = true;
}

/** Whether the MyTraceLight Nuxt module wrapped the Worker entry with `withMyTraceLight`. */
export function isCloudflareEntryWrapped(): boolean {
  return (GLOBAL_OBJ as GlobalWithCloudflareEntryFlag)[CLOUDFLARE_ENTRY_WRAPPED_FLAG] === true;
}
