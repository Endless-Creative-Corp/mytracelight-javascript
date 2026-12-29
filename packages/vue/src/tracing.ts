import { getActiveSpan, getClient, startInactiveSpan } from '@mytracelight/browser';
import type { Span } from '@mytracelight/core';
import {
  debug,
  hasSpanStreamingEnabled,
  timestampInSeconds,
  UI_MOUNT_SPAN_NAME_FALLBACK,
  UI_RENDER_SPAN_NAME_FALLBACK,
  UI_UNMOUNT_SPAN_NAME_FALLBACK,
  UI_UPDATE_SPAN_NAME_FALLBACK,
  uniq,
} from '@mytracelight/core';
import {
  MYTRACELIGHT_DESCRIPTION,
  MYTRACELIGHT_OP,
  UI_COMPONENT_NAME,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { UI_MOUNT, UI_RENDER, UI_UNMOUNT, UI_UPDATE } from '@mytracelight/conventions/op';
import { DEFAULT_HOOKS, DEFAULT_ROOT_SPAN_TIMEOUT } from './constants';
import { DEBUG_BUILD } from './debug-build';
import type { Hook, Operation, TracingOptions, ViewModel, Vue } from './types';
import { formatComponentName } from './vendor/components';

// Maps each Vue lifecycle operation to a cross-framework span op.
const VUE_OPERATION_TO_SPAN_OP: Record<Operation, string> = {
  activate: UI_MOUNT,
  create: UI_MOUNT,
  mount: UI_MOUNT,
  update: UI_UPDATE,
  unmount: UI_UNMOUNT,
  destroy: UI_UNMOUNT,
};

const VUE_OPERATION_TO_SPAN_NAME_FALLBACK: Record<Operation, string> = {
  activate: UI_MOUNT_SPAN_NAME_FALLBACK,
  create: UI_MOUNT_SPAN_NAME_FALLBACK,
  mount: UI_MOUNT_SPAN_NAME_FALLBACK,
  update: UI_UPDATE_SPAN_NAME_FALLBACK,
  unmount: UI_UNMOUNT_SPAN_NAME_FALLBACK,
  destroy: UI_UNMOUNT_SPAN_NAME_FALLBACK,
};

export type Mixins = Parameters<Vue['mixin']>[0];

export interface VueMyTraceLight extends ViewModel {
  readonly $root: VueMyTraceLight;
  $_mytracelightComponentSpans?: {
    [key: string]: Span | undefined;
  };
  $_mytracelightRootComponentSpan?: Span;
  $_mytracelightRootComponentSpanTimer?: ReturnType<typeof setTimeout>;
  $_mytracelightRootComponentSpanActivity?: number;
}

// Mappings from operation to corresponding lifecycle hook.
const HOOKS: { [key in Operation]: Hook[] } = {
  activate: ['activated', 'deactivated'],
  create: ['beforeCreate', 'created'],
  // Vue 3
  unmount: ['beforeUnmount', 'unmounted'],
  // Vue 2
  destroy: ['beforeDestroy', 'destroyed'],
  mount: ['beforeMount', 'mounted'],
  update: ['beforeUpdate', 'updated'],
};

/**
 * End the root component span once no render activity happened for `timeout` (a debounce).
 *
 * All debounce state lives on `$root`, so hooks from every component share one timer. Each component
 * only writes a timestamp (no new timer is created). So mounting any number of components uses a single timer.
 */
function maybeEndRootComponentSpan(vm: VueMyTraceLight, timestamp: number, timeout: number): void {
  const root = vm.$root;
  root.$_mytracelightRootComponentSpanActivity = timestamp;

  if (!root.$_mytracelightRootComponentSpanTimer) {
    scheduleRootComponentSpanEnd(root, timestamp, timeout);
  }
}

/**
 * Fires `delayMs` after the activity that scheduled it. Activity recorded in the meantime pushes
 * the deadline out by the recorded gap, so the span always ends at the last activity timestamp.
 */
function scheduleRootComponentSpanEnd(root: VueMyTraceLight, activityWhenScheduled: number, delayMs: number): void {
  root.$_mytracelightRootComponentSpanTimer = setTimeout(() => {
    root.$_mytracelightRootComponentSpanTimer = undefined;

    const lastActivity = root.$_mytracelightRootComponentSpanActivity ?? activityWhenScheduled;
    if (lastActivity > activityWhenScheduled) {
      // activity happened after this timer was scheduled: push the deadline out
      scheduleRootComponentSpanEnd(root, lastActivity, (lastActivity - activityWhenScheduled) * 1000);
      return;
    }

    if (root.$_mytracelightRootComponentSpan) {
      root.$_mytracelightRootComponentSpan.end(lastActivity);
      root.$_mytracelightRootComponentSpan = undefined;
    }
  }, delayMs);
}

/** Find if the current component exists in the provided `TracingOptions.trackComponents` array option. */
export function findTrackComponent(trackComponents: string[], formattedName: string): boolean {
  function extractComponentName(name: string): string {
    return name.replace(/^<([^\s]*)>(?: at [^\s]*)?$/, '$1');
  }

  const isMatched = trackComponents.some(compo => {
    return extractComponentName(formattedName) === extractComponentName(compo);
  });

  return isMatched;
}

export const createTracingMixins = (options: Partial<TracingOptions> = {}): Mixins => {
  const hooks = uniq((options.hooks || []).concat(DEFAULT_HOOKS));

  const mixins: Mixins = {};

  const rootComponentSpanFinalTimeout = options.timeout || DEFAULT_ROOT_SPAN_TIMEOUT;

  for (const operation of hooks) {
    // Retrieve corresponding hooks from Vue lifecycle.
    // eg. mount => ['beforeMount', 'mounted']
    const internalHooks = HOOKS[operation];
    if (!internalHooks) {
      DEBUG_BUILD && debug.warn(`Unknown hook: ${operation}`);
      continue;
    }

    for (const internalHook of internalHooks) {
      mixins[internalHook] = function (this: VueMyTraceLight) {
        const isRootComponent = this.$root === this;
        const client = getClient();
        const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
        const componentName = formatComponentName(this, false);
        const match = componentName.match(/^<([^\s]*)>(?: at [^\s]*)?$/);
        const innerName = match?.[1] ?? componentName;
        const conventionComponentName = innerName === 'Anonymous' ? undefined : innerName;

        // 1. Root Component span creation
        if (isRootComponent) {
          const description = 'Application Render';
          this.$_mytracelightRootComponentSpan =
            this.$_mytracelightRootComponentSpan ||
            startInactiveSpan({
              name: hasSpanStreaming ? conventionComponentName || UI_RENDER_SPAN_NAME_FALLBACK : description,
              attributes: {
                [MYTRACELIGHT_OP]: UI_RENDER,
                [MYTRACELIGHT_ORIGIN]: 'auto.ui.vue',
                [UI_COMPONENT_NAME]: conventionComponentName || undefined,
                ...(hasSpanStreaming && { [MYTRACELIGHT_DESCRIPTION]: description }),
              },
              onlyIfParent: true,
            });

          // call debounced end function once directly, just in case no child components call it
          maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
        }

        // 2. Component tracking filter
        const shouldTrack =
          isRootComponent || // We always want to track the root component
          (Array.isArray(options.trackComponents)
            ? findTrackComponent(options.trackComponents, componentName)
            : options.trackComponents);

        // We always want to track root component
        if (!shouldTrack) {
          // even if we don't track `this` component, we still want to end the root span eventually
          maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
          return;
        }

        this.$_mytracelightComponentSpans = this.$_mytracelightComponentSpans || {};

        // 3. Span lifecycle management based on the hook type
        const isBeforeHook = internalHook === internalHooks[0];
        const activeSpan = this.$root?.$_mytracelightRootComponentSpan || getActiveSpan();

        if (isBeforeHook) {
          // Starting a new span in the "before" hook
          if (activeSpan) {
            // Cancel any existing span for this operation (safety measure)
            // We're actually not sure if it will ever be the case that cleanup hooks were not called.
            // However, we had users report that spans didn't end, so we end the span before
            // starting a new one, just to be sure.
            const oldSpan = this.$_mytracelightComponentSpans[operation];
            if (oldSpan) {
              oldSpan.end();
            }

            const description = `Vue ${componentName}`;

            this.$_mytracelightComponentSpans[operation] = startInactiveSpan({
              name: hasSpanStreaming
                ? conventionComponentName || VUE_OPERATION_TO_SPAN_NAME_FALLBACK[operation]
                : description,
              attributes: {
                [MYTRACELIGHT_OP]: VUE_OPERATION_TO_SPAN_OP[operation],
                [MYTRACELIGHT_ORIGIN]: 'auto.ui.vue',
                [UI_COMPONENT_NAME]: conventionComponentName || undefined,
                ...(hasSpanStreaming && { [MYTRACELIGHT_DESCRIPTION]: description }),
              },
              // UI spans should only be created if there is an active root span (transaction)
              onlyIfParent: true,
            });
          }
        } else {
          // The span should already be added via the first handler call (in the 'before' hook)
          const span = this.$_mytracelightComponentSpans[operation];
          // The before hook did not start the tracking span, so the span was not added.
          // This is probably because it happened before there is an active transaction
          if (!span) return; // Skip if no span was created in the "before" hook
          span.end();

          // For any "after" hook, also schedule the root component span to end
          maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
        }
      };
    }
  }

  return mixins;
};
