import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@mytracelight/core';
import type { NodeClient, NodeOptions } from '@mytracelight/node';
import { getDefaultIntegrations as getDefaultNodeIntegrations, init as initNodeSdk } from '@mytracelight/node';
import { rewriteFramesIntegration } from '../server-common/integrations/rewriteFramesIntegration';
import { svelteKitSpansIntegration } from '../server-common/integrations/svelteKitSpans';
import { httpIntegration } from './integrations/http';

/**
 * Initialize the Server-side MyTraceLight SDK
 * @param options
 */
export function init(options: NodeOptions): NodeClient | undefined {
  const defaultIntegrations = [
    ...getDefaultNodeIntegrations(options).filter(integration => integration.name !== 'Http'),
    rewriteFramesIntegration(),
    httpIntegration(),
    svelteKitSpansIntegration(),
  ];

  const opts = {
    defaultIntegrations,
    // SvelteKit emits its own OpenTelemetry spans, so it defaults to registering the MyTraceLight tracer
    // provider (unlike most Node-based SDKs). A user-provided value still overrides this via `...options`.
    enableOpenTelemetrySetup: true,
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'sveltekit', ['sveltekit', 'node']);

  return initNodeSdk(opts);
}
