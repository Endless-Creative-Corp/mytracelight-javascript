import type { CloudflareOptions } from '@mytracelight/cloudflare';
import type { Handle } from '../server-common/handleTypes';
import { init } from './sdk';

/**
 * Actual implementation in ../worker/handle.ts
 *
 * This handler initializes the MyTraceLight Node(!) SDK with the passed options. This is necessary to get
 * the SDK configured for cloudflare working in dev mode.
 *
 * @return version of initCLoudflareMyTraceLightHandle that is called via node/server entry point
 */
export function initCloudflareMyTraceLightHandle(options: CloudflareOptions): Handle {
  let mytracelightInitialized = false;

  return ({ event, resolve }) => {
    if (!mytracelightInitialized) {
      mytracelightInitialized = true;
      init(options);
    }

    return resolve(event);
  };
}
