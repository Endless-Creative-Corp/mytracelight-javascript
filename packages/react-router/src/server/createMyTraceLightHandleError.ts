import { captureException } from '@mytracelight/core';
import { flushIfServerless } from '@mytracelight/core/server';
import type { HandleErrorFunction } from 'react-router';

export type MyTraceLightHandleErrorOptions = {
  logErrors?: boolean;
};

/**
 * A complete MyTraceLight-instrumented handleError implementation that handles error reporting
 *
 * @returns A MyTraceLight-instrumented handleError function
 */
export function createMyTraceLightHandleError({ logErrors = false }: MyTraceLightHandleErrorOptions): HandleErrorFunction {
  const handleError: HandleErrorFunction = async function handleError(error, args): Promise<void> {
    // React Router may abort some interrupted requests, don't report those
    if (!args.request.signal.aborted) {
      captureException(error, {
        mechanism: {
          type: 'react-router',
          handled: false,
        },
      });
      if (logErrors) {
        // oxlint-disable-next-line sdk/no-unsandboxed-console -- mirrors React Router's default error logging
        console.error(error);
      }
      try {
        await flushIfServerless();
      } catch {
        // Ignore flush errors to ensure error handling completes gracefully
      }
    }
  };

  return handleError;
}
