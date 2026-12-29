import type { Span } from '@mytracelight/core';
import {
  debug,
  getClient,
  hasSpanStreamingEnabled,
  UI_MOUNT_SPAN_NAME_FALLBACK,
  UI_UPDATE_SPAN_NAME_FALLBACK,
} from '@mytracelight/core';
import { startInactiveSpan } from '@mytracelight/core/browser';
import {
  MYTRACELIGHT_DESCRIPTION,
  MYTRACELIGHT_OP,
  UI_COMPONENT_NAME,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { UI_MOUNT, UI_UPDATE } from '@mytracelight/conventions/op';
import { afterUpdate, beforeUpdate, onMount } from 'svelte';
import { DEBUG_BUILD } from './debug_build';
import type { TrackComponentOptions } from './types';

const defaultTrackComponentOptions: {
  trackInit: boolean;
  trackUpdates: boolean;
  componentName?: string;
} = {
  trackInit: true,
  trackUpdates: false,
};

/**
 * Tracks the Svelte component's initialization and mounting operation as well as
 * updates and records them as spans.
 *
 * This function is injected automatically into your Svelte components' code
 * if you are using the withMyTraceLightConfig wrapper.
 *
 * Alternatively, you can call it yourself if you don't want to use the preprocessor.
 */
export function trackComponent(options?: TrackComponentOptions): void {
  const mergedOptions = { ...defaultTrackComponentOptions, ...options };

  const customComponentName = mergedOptions.componentName;

  const innerName = customComponentName || 'Svelte Component';
  const description = `<${innerName}>`;

  if (mergedOptions.trackInit) {
    recordInitSpan(customComponentName, description);
  }

  if (mergedOptions.trackUpdates) {
    try {
      recordUpdateSpans(customComponentName, description);
    } catch {
      DEBUG_BUILD &&
        debug.warn(
          "Cannot track component updates. This is likely because you're using Svelte 5 in Runes mode. Set `trackUpdates: false` in `withMyTraceLightConfig` or `trackComponent` to disable this warning.",
        );
    }
  }
}

function recordInitSpan(componentName: string | undefined, description: string): void {
  const client = getClient();
  const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);

  const initSpan = startInactiveSpan({
    onlyIfParent: true,
    name: hasSpanStreaming ? componentName || UI_MOUNT_SPAN_NAME_FALLBACK : description,
    attributes: {
      [MYTRACELIGHT_OP]: UI_MOUNT,
      [MYTRACELIGHT_ORIGIN]: 'auto.ui.svelte',
      [UI_COMPONENT_NAME]: componentName || undefined,
      ...(hasSpanStreaming && { [MYTRACELIGHT_DESCRIPTION]: description }),
    },
  });

  onMount(() => {
    initSpan.end();
  });
}

function recordUpdateSpans(componentName: string | undefined, description: string): void {
  let updateSpan: Span | undefined;
  beforeUpdate(() => {
    const client = getClient();
    const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);

    updateSpan = startInactiveSpan({
      onlyIfParent: true,
      name: hasSpanStreaming ? componentName || UI_UPDATE_SPAN_NAME_FALLBACK : description,
      attributes: {
        [MYTRACELIGHT_OP]: UI_UPDATE,
        [MYTRACELIGHT_ORIGIN]: 'auto.ui.svelte',
        [UI_COMPONENT_NAME]: componentName || undefined,
        ...(hasSpanStreaming && { [MYTRACELIGHT_DESCRIPTION]: description }),
      },
    });
  });

  afterUpdate(() => {
    if (!updateSpan) {
      return;
    }
    updateSpan.end();
    updateSpan = undefined;
  });
}
