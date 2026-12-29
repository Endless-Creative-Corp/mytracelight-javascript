import { getCapturedScopesOnSpan, getCurrentScope, getClient } from '@mytracelight/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as MyTraceLight from '../../src/';
import type { NodeClient } from '../../src/sdk/client';
import { cleanupOtel, mockSdkInit, resetGlobals } from '../helpers/mockSdkInit';

describe('Integration | Scope', () => {
  afterEach(() => {
    cleanupOtel();
  });

  describe.each([
    ['with tracing', true],
    ['without tracing', false],
  ])('%s', (_name, tracingEnabled) => {
    it('correctly syncs OTEL context & MyTraceLight hub/scope', async () => {
      const beforeSend = vi.fn(() => null);
      const beforeSendTransaction = vi.fn(() => null);

      mockSdkInit({ tracesSampleRate: tracingEnabled ? 1 : 0, beforeSend, beforeSendTransaction });

      const client = getClient() as NodeClient;

      const rootScope = getCurrentScope();

      const error = new Error('test error');
      let spanId: string | undefined;
      let traceId: string | undefined;

      rootScope.setTag('tag1', 'val1');

      MyTraceLight.withScope(scope1 => {
        scope1.setTag('tag2', 'val2');

        MyTraceLight.withScope(scope2b => {
          scope2b.setTag('tag3-b', 'val3-b');
        });

        MyTraceLight.withScope(scope2 => {
          scope2.setTag('tag3', 'val3');

          MyTraceLight.startSpan({ name: 'outer' }, span => {
            // The MyTraceLightTracerProvider captures a snapshot (clone) of the active scope at span
            // start — for both sampled and non-recording spans — rather than the live instance, so
            // assert the captured scope's data instead of instance identity.
            expect(getCapturedScopesOnSpan(span).scope?.getScopeData().tags).toEqual({
              tag1: 'val1',
              tag2: 'val2',
              tag3: 'val3',
            });

            spanId = span.spanContext().spanId;
            traceId = span.spanContext().traceId;

            MyTraceLight.setTag('tag4', 'val4');

            MyTraceLight.captureException(error);
          });
        });
      });

      await client.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);

      if (spanId) {
        expect(beforeSend).toHaveBeenCalledWith(
          expect.objectContaining({
            contexts: expect.objectContaining({
              trace: {
                span_id: spanId,
                trace_id: traceId,
              },
            }),
          }),
          {
            event_id: expect.any(String),
            originalException: error,
            syntheticException: expect.any(Error),
          },
        );
      }

      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
            tag3: 'val3',
            tag4: 'val4',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );

      if (tracingEnabled) {
        expect(beforeSendTransaction).toHaveBeenCalledTimes(1);
        // Note: Scope for transaction is taken at `start` time, not `finish` time
        expect(beforeSendTransaction).toHaveBeenCalledWith(
          expect.objectContaining({
            contexts: expect.objectContaining({
              trace: {
                data: {
                  'mytracelight.origin': 'manual',
                  'mytracelight.segment.name.source': 'custom',
                  'mytracelight.sample_rate': 1,
                },
                span_id: spanId,
                status: 'ok',
                trace_id: traceId,
                origin: 'manual',
              },
            }),
            spans: [],
            start_timestamp: expect.any(Number),
            tags: {
              tag1: 'val1',
              tag2: 'val2',
              tag3: 'val3',
              tag4: 'val4',
            },
            timestamp: expect.any(Number),
            transaction_info: { source: 'custom' },
            type: 'transaction',
          }),
          {
            event_id: expect.any(String),
          },
        );
      }
    });

    it('isolates parallel root scopes', async () => {
      const beforeSend = vi.fn(() => null);
      const beforeSendTransaction = vi.fn(() => null);

      mockSdkInit({ tracesSampleRate: tracingEnabled ? 1 : 0, beforeSend, beforeSendTransaction });

      const client = getClient() as NodeClient;
      const rootScope = getCurrentScope();

      const error1 = new Error('test error 1');
      const error2 = new Error('test error 2');
      let spanId1: string | undefined;
      let spanId2: string | undefined;
      let traceId1: string | undefined;
      let traceId2: string | undefined;

      rootScope.setTag('tag1', 'val1');

      MyTraceLight.withScope(scope1 => {
        scope1.setTag('tag2', 'val2a');

        MyTraceLight.withScope(scope2 => {
          scope2.setTag('tag3', 'val3a');

          MyTraceLight.startSpan({ name: 'outer' }, span => {
            spanId1 = span.spanContext().spanId;
            traceId1 = span.spanContext().traceId;

            MyTraceLight.setTag('tag4', 'val4a');

            MyTraceLight.captureException(error1);
          });
        });
      });

      MyTraceLight.withScope(scope1 => {
        scope1.setTag('tag2', 'val2b');

        MyTraceLight.withScope(scope2 => {
          scope2.setTag('tag3', 'val3b');

          MyTraceLight.startSpan({ name: 'outer' }, span => {
            spanId2 = span.spanContext().spanId;
            traceId2 = span.spanContext().traceId;

            MyTraceLight.setTag('tag4', 'val4b');

            MyTraceLight.captureException(error2);
          });
        });
      });

      await client.flush();

      expect(beforeSend).toHaveBeenCalledTimes(2);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          contexts: expect.objectContaining({
            trace: spanId1
              ? {
                  span_id: spanId1,
                  trace_id: traceId1,
                }
              : expect.any(Object),
          }),
          tags: {
            tag1: 'val1',
            tag2: 'val2a',
            tag3: 'val3a',
            tag4: 'val4a',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error1,
          syntheticException: expect.any(Error),
        },
      );

      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          contexts: expect.objectContaining({
            trace: spanId2
              ? {
                  span_id: spanId2,
                  trace_id: traceId2,
                }
              : expect.any(Object),
          }),
          tags: {
            tag1: 'val1',
            tag2: 'val2b',
            tag3: 'val3b',
            tag4: 'val4b',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error2,
          syntheticException: expect.any(Error),
        },
      );

      if (tracingEnabled) {
        expect(beforeSendTransaction).toHaveBeenCalledTimes(2);
      }
    });
  });

  describe('global scope', () => {
    beforeEach(() => {
      resetGlobals();
    });

    it('works before calling init', () => {
      const globalScope = MyTraceLight.getGlobalScope();
      expect(globalScope).toBeDefined();
      // No client attached
      expect(globalScope.getClient()).toBeUndefined();
      // Repeatedly returns the same instance
      expect(MyTraceLight.getGlobalScope()).toBe(globalScope);

      globalScope.setTag('tag1', 'val1');
      globalScope.setTag('tag2', 'val2');

      expect(globalScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });

      // Now when we call init, the global scope remains intact
      MyTraceLight.init({ traceLifecycle: 'static', dsn: 'https://username@domain/123', defaultIntegrations: false });

      expect(globalScope.getClient()).toBeUndefined();
      expect(MyTraceLight.getGlobalScope()).toBe(globalScope);
      expect(globalScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });
    });

    it('is applied to events', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      const globalScope = MyTraceLight.getGlobalScope();
      globalScope.setTag('tag1', 'val1');
      globalScope.setTag('tag2', 'val2');

      const error = new Error('test error');
      MyTraceLight.captureException(error);

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });
  });

  describe('isolation scope', () => {
    beforeEach(() => {
      resetGlobals();
    });

    it('works before calling init', () => {
      const isolationScope = MyTraceLight.getIsolationScope();
      expect(isolationScope).toBeDefined();
      // No client attached
      expect(isolationScope.getClient()).toBeUndefined();
      // Repeatedly returns the same instance
      expect(MyTraceLight.getIsolationScope()).toBe(isolationScope);

      isolationScope.setTag('tag1', 'val1');
      isolationScope.setTag('tag2', 'val2');

      expect(isolationScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });

      // Now when we call init, the isolation scope remains intact
      MyTraceLight.init({ traceLifecycle: 'static', dsn: 'https://username@domain/123', defaultIntegrations: false });

      // client is only attached to global scope by default
      expect(isolationScope.getClient()).toBeUndefined();
      expect(MyTraceLight.getIsolationScope()).toBe(isolationScope);
      expect(isolationScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });
    });

    it('is applied to events', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      const isolationScope = MyTraceLight.getIsolationScope();
      isolationScope.setTag('tag1', 'val1');
      isolationScope.setTag('tag2', 'val2');

      const error = new Error('test error');
      MyTraceLight.captureException(error);

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });

    it('withIsolationScope works', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      const initialIsolationScope = MyTraceLight.getIsolationScope();
      initialIsolationScope.setTag('tag1', 'val1');
      initialIsolationScope.setTag('tag2', 'val2');

      const initialCurrentScope = MyTraceLight.getCurrentScope();

      const error = new Error('test error');

      MyTraceLight.withIsolationScope(newIsolationScope => {
        newIsolationScope.setTag('tag4', 'val4');
      });

      MyTraceLight.withIsolationScope(newIsolationScope => {
        expect(MyTraceLight.getCurrentScope()).not.toBe(initialCurrentScope);
        expect(MyTraceLight.getIsolationScope()).toBe(newIsolationScope);
        expect(newIsolationScope).not.toBe(initialIsolationScope);

        // Data is forked off original isolation scope
        expect(newIsolationScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });
        newIsolationScope.setTag('tag3', 'val3');

        MyTraceLight.captureException(error);
      });

      expect(initialIsolationScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
            tag3: 'val3',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });

    it('can be deeply nested', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      const initialIsolationScope = MyTraceLight.getIsolationScope();
      initialIsolationScope.setTag('tag1', 'val1');

      const error = new Error('test error');

      MyTraceLight.withIsolationScope(newIsolationScope => {
        newIsolationScope.setTag('tag2', 'val2');

        MyTraceLight.withIsolationScope(newIsolationScope => {
          newIsolationScope.setTag('tag3', 'val3');

          MyTraceLight.withIsolationScope(newIsolationScope => {
            newIsolationScope.setTag('tag4', 'val4');
          });

          MyTraceLight.captureException(error);
        });
      });

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
            tag3: 'val3',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });
  });

  describe('current scope', () => {
    beforeEach(() => {
      resetGlobals();
    });

    it('works before calling init', () => {
      const currentScope = MyTraceLight.getCurrentScope();
      expect(currentScope).toBeDefined();
      // No client attached
      expect(currentScope.getClient()).toBeUndefined();
      // Repeatedly returns the same instance
      expect(MyTraceLight.getCurrentScope()).toBe(currentScope);

      currentScope.setTag('tag1', 'val1');
      currentScope.setTag('tag2', 'val2');

      expect(currentScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });

      // Now when we call init, the current scope remains intact
      MyTraceLight.init({ traceLifecycle: 'static', dsn: 'https://username@domain/123', defaultIntegrations: false });

      // client is attached to current scope
      expect(currentScope.getClient()).toBeDefined();

      expect(MyTraceLight.getCurrentScope()).toBe(currentScope);
      expect(currentScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });
    });

    it('is applied to events', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      const currentScope = MyTraceLight.getCurrentScope();
      currentScope.setTag('tag1', 'val1');
      currentScope.setTag('tag2', 'val2');

      const error = new Error('test error');
      MyTraceLight.captureException(error);

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });

    it('withScope works', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      const isolationScope = MyTraceLight.getIsolationScope();
      const initialCurrentScope = MyTraceLight.getCurrentScope();
      initialCurrentScope.setTag('tag1', 'val1');
      initialCurrentScope.setTag('tag2', 'val2');

      const error = new Error('test error');

      MyTraceLight.withScope(newCurrentScope => {
        newCurrentScope.setTag('tag4', 'val4');
      });

      MyTraceLight.withScope(newCurrentScope => {
        expect(MyTraceLight.getCurrentScope()).toBe(newCurrentScope);
        expect(MyTraceLight.getIsolationScope()).toBe(isolationScope);
        expect(newCurrentScope).not.toBe(initialCurrentScope);

        // Data is forked off original isolation scope
        expect(newCurrentScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });
        newCurrentScope.setTag('tag3', 'val3');

        MyTraceLight.captureException(error);
      });

      expect(initialCurrentScope.getScopeData().tags).toEqual({ tag1: 'val1', tag2: 'val2' });

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
            tag3: 'val3',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });

    it('can be deeply nested', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      const initialCurrentScope = MyTraceLight.getCurrentScope();
      initialCurrentScope.setTag('tag1', 'val1');

      const error = new Error('test error');

      MyTraceLight.withScope(currentScope => {
        currentScope.setTag('tag2', 'val2');
        expect(MyTraceLight.getCurrentScope()).toBe(currentScope);

        MyTraceLight.withScope(currentScope => {
          currentScope.setTag('tag3', 'val3');
          expect(MyTraceLight.getCurrentScope()).toBe(currentScope);

          MyTraceLight.withScope(currentScope => {
            currentScope.setTag('tag4', 'val4');
            expect(MyTraceLight.getCurrentScope()).toBe(currentScope);
          });

          MyTraceLight.captureException(error);
        });
      });

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
            tag3: 'val3',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });

    it('automatically forks with OTEL context', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      const initialCurrentScope = MyTraceLight.getCurrentScope();
      initialCurrentScope.setTag('tag1', 'val1');

      const error = new Error('test error');

      MyTraceLight.startSpan({ name: 'outer' }, () => {
        MyTraceLight.getCurrentScope().setTag('tag2', 'val2');

        MyTraceLight.startSpan({ name: 'inner 1' }, () => {
          MyTraceLight.getCurrentScope().setTag('tag3', 'val3');

          MyTraceLight.startSpan({ name: 'inner 2' }, () => {
            MyTraceLight.getCurrentScope().setTag('tag4', 'val4');
          });

          MyTraceLight.captureException(error);
        });
      });

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2',
            tag3: 'val3',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });
  });

  describe('scope merging', () => {
    beforeEach(() => {
      resetGlobals();
    });

    it('merges data from global, isolation and current scope', async () => {
      const beforeSend = vi.fn();
      mockSdkInit({ beforeSend });
      const client = MyTraceLight.getClient();

      MyTraceLight.getGlobalScope().setTag('tag1', 'val1');

      const error = new Error('test error');

      MyTraceLight.withIsolationScope(isolationScope => {
        MyTraceLight.getCurrentScope().setTag('tag2', 'val2a');
        isolationScope.setTag('tag2', 'val2b');
        isolationScope.setTag('tag3', 'val3');

        MyTraceLight.withScope(currentScope => {
          currentScope.setTag('tag4', 'val4');

          MyTraceLight.captureException(error);
        });
      });

      await client?.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: {
            tag1: 'val1',
            tag2: 'val2a',
            tag3: 'val3',
            tag4: 'val4',
          },
        }),
        {
          event_id: expect.any(String),
          originalException: error,
          syntheticException: expect.any(Error),
        },
      );
    });
  });
});
