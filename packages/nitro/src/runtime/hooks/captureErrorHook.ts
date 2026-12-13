import type { Client, ClientOptions } from '@mytracelight/core';
import { getClient } from '@mytracelight/core';
import { captureNitroRequestError } from '@mytracelight/server-utils';
import type { CapturedErrorContext } from 'nitro/types';
import type { NitroOptions } from '../../sdk';

type NitroClientOptions = ClientOptions & Pick<NitroOptions, 'enableNitroErrorHandler'>;

/**
 * Nitro `error` hook that captures the error, unless `enableNitroErrorHandler: false` is set in `MyTraceLight.init()`.
 */
export async function captureErrorHook(error: Error, errorContext: CapturedErrorContext): Promise<void> {
  if (getClient<Client<NitroClientOptions>>()?.getOptions().enableNitroErrorHandler === false) {
    return;
  }

  await captureNitroRequestError(error, errorContext);
}
