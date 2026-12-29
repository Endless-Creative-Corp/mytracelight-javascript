import {
  isObjectLike,
  addNonEnumerableProperty,
  captureException,
  extractTraceparentData,
  getCurrentScope,
  withIsolationScope,
} from '@mytracelight/core';

interface FunctionComponent {
  (...args: unknown[]): unknown;
}

interface ClassComponent {
  new (...args: unknown[]): {
    props?: unknown;
    render(...args: unknown[]): unknown;
  };
}

function storeCapturedEventIdOnError(error: unknown, eventId: string | undefined): void {
  if (isObjectLike(error)) {
    addNonEnumerableProperty(error, '__mytracelight_event_id__', eventId);
  }
}

function isReactClassComponent(target: unknown): target is ClassComponent {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  return typeof target === 'function' && target?.prototype?.isReactComponent;
}

/**
 * Wraps a page component with MyTraceLight error instrumentation.
 */
export function wrapPageComponentWithMyTraceLight(pageComponent: FunctionComponent | ClassComponent): unknown {
  if (isReactClassComponent(pageComponent)) {
    return class MyTraceLightWrappedPageComponent extends pageComponent {
      public render(...args: unknown[]): unknown {
        return withIsolationScope(() => {
          const scope = getCurrentScope();
          // We extract the mytracelight trace data that is put in the component props by datafetcher wrappers
          const mytracelightTraceData =
            isObjectLike(this.props) &&
            '_mytracelightTraceData' in this.props &&
            typeof this.props._mytracelightTraceData === 'string'
              ? this.props._mytracelightTraceData
              : undefined;

          if (mytracelightTraceData) {
            const traceparentData = extractTraceparentData(mytracelightTraceData);
            scope.setContext('trace', {
              span_id: traceparentData?.parentSpanId,
              trace_id: traceparentData?.traceId,
            });
          }

          try {
            return super.render(...args);
          } catch (e) {
            const eventId = captureException(e, {
              mechanism: {
                handled: false,
                type: 'auto.function.nextjs.page_class',
              },
            });
            storeCapturedEventIdOnError(e, eventId);
            throw e;
          }
        });
      }
    };
  } else if (typeof pageComponent === 'function') {
    return new Proxy(pageComponent, {
      apply(target, thisArg, argArray: [{ _mytracelightTraceData?: string } | undefined]) {
        return withIsolationScope(() => {
          const scope = getCurrentScope();
          // We extract the mytracelight trace data that is put in the component props by datafetcher wrappers
          const mytracelightTraceData = argArray?.[0]?._mytracelightTraceData;

          if (mytracelightTraceData) {
            const traceparentData = extractTraceparentData(mytracelightTraceData);
            scope.setContext('trace', {
              span_id: traceparentData?.parentSpanId,
              trace_id: traceparentData?.traceId,
            });
          }

          try {
            return target.apply(thisArg, argArray);
          } catch (e) {
            const eventId = captureException(e, {
              mechanism: {
                handled: false,
                type: 'auto.function.nextjs.page_function',
              },
            });
            storeCapturedEventIdOnError(e, eventId);
            throw e;
          }
        });
      },
    });
  } else {
    return pageComponent;
  }
}
