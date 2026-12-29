import type { Client, Event as MyTraceLightEvent, IntegrationFn } from '@mytracelight/core';
import { addBreadcrumb, consoleSandbox, defineIntegration, getClient, getEventDescription } from '@mytracelight/core';

interface BreadcrumbsOptions {
  mytracelight: boolean;

  /**
   * @deprecated Fetch breadcrumbs are recorded by `fetchIntegration`. Disable them with
   * `fetchIntegration({ breadcrumbs: false })` instead. This option no longer has any effect and
   * will be removed in a future major version.
   */
  fetch: boolean;
}

const INTEGRATION_NAME = 'Breadcrumbs' as const;

/**
 * Note: This `breadcrumbsIntegration` is almost the same as the one from @mytracelight/browser.
 * The Deno-version does not support browser-specific APIs like dom, xhr and history.
 */
const _breadcrumbsIntegration = ((options: Partial<BreadcrumbsOptions> = {}) => {
  if ('fetch' in options) {
    consoleSandbox(() => {
      console.warn(
        '[MyTraceLight] `breadcrumbsIntegration({ fetch })` is deprecated and no longer has any effect. Fetch breadcrumbs are recorded by `fetchIntegration`; disable them with `fetchIntegration({ breadcrumbs: false })`.',
      );
    });
  }

  const _options = {
    mytracelight: true,
    ...options,
  };

  return {
    name: INTEGRATION_NAME,
    setup(client) {
      if (_options.mytracelight) {
        client.on('beforeSendEvent', _getMyTraceLightBreadcrumbHandler(client));
      }
    },
  };
}) satisfies IntegrationFn;

/**
 * Adds breadcrumbs for mytracelight events.
 *
 * Fetch breadcrumbs come from `fetchIntegration`.
 *
 * Enabled by default in the Deno SDK.
 *
 * ```js
 * MyTraceLight.init({
 *   integrations: [
 *     MyTraceLight.breadcrumbsIntegration(),
 *   ],
 * })
 * ```
 */
export const breadcrumbsIntegration = defineIntegration(_breadcrumbsIntegration);

/**
 * Adds a breadcrumb for MyTraceLight events or transactions if this option is enabled.
 *
 */
function _getMyTraceLightBreadcrumbHandler(client: Client): (event: MyTraceLightEvent) => void {
  return function addMyTraceLightBreadcrumb(event: MyTraceLightEvent): void {
    if (getClient() !== client) {
      return;
    }

    addBreadcrumb(
      {
        category: `mytracelight.${event.type === 'transaction' ? 'transaction' : 'event'}`,
        event_id: event.event_id,
        level: event.level,
        message: getEventDescription(event),
      },
      {
        event,
      },
    );
  };
}
