import { getClient, getEnvelopeEndpointWithUrlEncodedAuth, suppressTracing } from '@mytracelight/core';

/**
 * A function to diagnose why the SDK might not be successfully sending data.
 *
 * Possible return values wrapped in a Promise:
 * - `"no-client-active"` - There was no active client when the function was called. This possibly means that the SDK was not initialized yet.
 * - `"mytracelight-unreachable"` - The configured MyTraceLight server was not reachable. This likely means that there is an ad blocker active on the page or that there are other connection issues.
 *
 * If the function doesn't detect an issue it resolves to `undefined`.
 */
export async function diagnoseSdkConnectivity(): Promise<
  'no-client-active' | 'mytracelight-unreachable' | 'no-dsn-configured' | void
> {
  const client = getClient();

  if (!client) {
    return 'no-client-active';
  }

  const dsn = client.getDsn();
  if (!dsn) {
    return 'no-dsn-configured';
  }

  // Check if a tunnel is configured and use it if available
  const tunnel = client.getOptions().tunnel;

  // An empty body is rejected by the server, but the request still shows whether it is reachable.
  const defaultUrl = getEnvelopeEndpointWithUrlEncodedAuth(dsn);

  const url = tunnel || defaultUrl;

  try {
    await suppressTracing(() =>
      // If fetch throws, there is likely an ad blocker active or there are other connective issues.
      fetch(url, {
        body: '{}',
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
      }),
    );
  } catch {
    return 'mytracelight-unreachable';
  }
}
