import { captureException } from '@mytracelight/core';
import { captureReactException } from '@mytracelight/react';

/**
 * A handler function for React Router's `onError` prop on `HydratedRouter`.
 *
 * Reports errors to MyTraceLight.
 *
 * @example (entry.client.tsx)
 * ```tsx
 * import { mytracelightOnError } from '@mytracelight/react-router';
 *
 * startTransition(() => {
 *   hydrateRoot(
 *     document,
 *     <HydratedRouter onError={mytracelightOnError} />
 *   );
 * });
 * ```
 */
export function mytracelightOnError(
  error: unknown,
  {
    errorInfo,
  }: {
    errorInfo?: React.ErrorInfo;
  },
): void {
  const mechanism = { handled: false, type: 'auto.function.react_router.on_error' };

  if (errorInfo) {
    captureReactException(error, errorInfo, { mechanism });
  } else {
    captureException(error, { mechanism });
  }
}
