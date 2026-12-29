import { MYTRACELIGHT_OP, MYTRACELIGHT_ORIGIN } from '@mytracelight/conventions/attributes';
import { describe, expect, it } from '@effect/vitest';
import * as mytracelightCore from '@mytracelight/core';
import * as mytracelightCoreBrowser from '@mytracelight/core/browser';
import { ServerRuntimeClient } from '@mytracelight/core/server';
import { Effect, Exit } from 'effect';
import { TestClock } from 'effect/testing';
import * as Tracer from 'effect/Tracer';
import { afterEach, beforeEach, vi } from 'vitest';
import { Tracer as clientTracer } from '../src/client/tracer';
import { Tracer as serverTracer } from '../src/server/tracer';
import { layerExternalSpan } from '../src/tracer';

// The two variants differ only in which module they start spans through, so spying on `spanApi` also
// asserts that wiring: the client tracer must go through `@mytracelight/core/browser` (which installs
// `spanStreamingIntegration`) and the server tracer through the plain `@mytracelight/core`.
const VARIANTS = [
  { variant: 'client', tracer: clientTracer, spanApi: mytracelightCoreBrowser as SpanApi },
  { variant: 'server', tracer: serverTracer, spanApi: mytracelightCore as SpanApi },
];

interface SpanApi {
  startInactiveSpan: typeof mytracelightCore.startInactiveSpan;
}

function mockSpan(overrides: Record<string, unknown> = {}): mytracelightCore.Span {
  return {
    spanContext: () => ({ spanId: 'test-span-id', traceId: 'test-trace-id' }),
    isRecording: () => true,
    setAttribute: vi.fn(),
    setStatus: vi.fn(),
    addEvent: vi.fn(),
    end: vi.fn(),
    ...overrides,
  } as unknown as mytracelightCore.Span;
}

describe.each(VARIANTS)('Tracer ($variant)', ({ variant, tracer, spanApi }) => {
  const withMyTraceLightTracer = <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.withTracer(effect, tracer);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.effect('traces Effect spans to MyTraceLight', () =>
    Effect.gen(function* () {
      let capturedSpanName: string | undefined;

      yield* Effect.withSpan('test-parent-span')(
        Effect.gen(function* () {
          yield* Effect.annotateCurrentSpan('test-attribute', 'test-value');
          capturedSpanName = 'effect-span-executed';
        }),
      );

      expect(capturedSpanName).toBe('effect-span-executed');
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('creates spans with correct attributes', () =>
    Effect.gen(function* () {
      const result = yield* Effect.withSpan('my-operation')(Effect.succeed('success'));

      expect(result).toBe('success');
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('handles nested spans', () =>
    Effect.gen(function* () {
      const result = yield* Effect.withSpan('outer')(
        Effect.gen(function* () {
          const inner = yield* Effect.withSpan('inner')(Effect.succeed('inner-result'));
          return `outer-${inner}`;
        }),
      );

      expect(result).toBe('outer-inner-result');
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('propagates span context through Effect fibers', () =>
    Effect.gen(function* () {
      const results: string[] = [];

      yield* Effect.withSpan('parent')(
        Effect.gen(function* () {
          results.push('parent-start');
          yield* Effect.withSpan('child-1')(Effect.sync(() => results.push('child-1')));
          yield* Effect.withSpan('child-2')(Effect.sync(() => results.push('child-2')));
        }),
      );

      expect(results).toEqual(['parent-start', 'child-1', 'child-2']);
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('handles concurrent spans', () =>
    Effect.gen(function* () {
      const results = yield* Effect.all(
        [
          Effect.withSpan('concurrent-1')(Effect.succeed(1)),
          Effect.withSpan('concurrent-2')(Effect.succeed(2)),
          Effect.withSpan('concurrent-3')(Effect.succeed(3)),
        ],
        { concurrency: 'unbounded' },
      );

      expect(results).toEqual([1, 2, 3]);
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('supports span annotations', () =>
    Effect.gen(function* () {
      const result = yield* Effect.succeed('annotated').pipe(
        Effect.withSpan('annotated-span'),
        Effect.tap(() => Effect.annotateCurrentSpan('custom-key', 'custom-value')),
      );

      expect(result).toBe('annotated');
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('sets span status to ok on success', () =>
    Effect.gen(function* () {
      const setStatusCalls: Array<{ code: number; message?: string }> = [];

      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(() =>
        mockSpan({ setStatus: (status: { code: number; message?: string }) => setStatusCalls.push(status) }),
      );

      yield* Effect.withSpan('success-span')(Effect.succeed('ok'));

      expect(setStatusCalls).toContainEqual({ code: 1 });
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('sets span status to error on failure', () =>
    Effect.gen(function* () {
      const setStatusCalls: Array<{ code: number; message?: string }> = [];

      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(() =>
        mockSpan({ setStatus: (status: { code: number; message?: string }) => setStatusCalls.push(status) }),
      );

      yield* Effect.withSpan('error-span')(Effect.fail('test-error')).pipe(Effect.catchCause(() => Effect.void));

      expect(setStatusCalls).toContainEqual({ code: 2, message: 'test-error' });
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('sets span status to error on defect', () =>
    Effect.gen(function* () {
      const setStatusCalls: Array<{ code: number; message?: string }> = [];

      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(() =>
        mockSpan({ setStatus: (status: { code: number; message?: string }) => setStatusCalls.push(status) }),
      );

      yield* Effect.withSpan('defect-span')(Effect.die('fatal-defect')).pipe(Effect.catchDefect(() => Effect.void));

      expect(setStatusCalls).toContainEqual({ code: 2, message: 'fatal-defect' });
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('propagates MyTraceLight span context via withActiveSpan', () =>
    Effect.gen(function* () {
      const withActiveSpanCalls: mytracelightCore.Span[] = [];

      vi.spyOn(mytracelightCore, 'withActiveSpan').mockImplementation(
        <T>(span: mytracelightCore.Span | null, callback: (scope: mytracelightCore.Scope) => T): T => {
          if (span) {
            withActiveSpanCalls.push(span);
          }
          return callback({} as mytracelightCore.Scope);
        },
      );

      yield* Effect.withSpan('context-span')(Effect.succeed('done'));

      expect(withActiveSpanCalls.length).toBeGreaterThan(0);
    }).pipe(withMyTraceLightTracer),
  );

  /** Captures the attributes the tracer passes to `startInactiveSpan` for a given Effect span name. */
  const attributesFor = (spanName: string, kind?: Tracer.SpanKind) =>
    Effect.gen(function* () {
      let capturedAttributes: Record<string, unknown> | undefined;

      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(options => {
        capturedAttributes = options.attributes;
        return mockSpan();
      });

      yield* Effect.withSpan(spanName, { kind })(Effect.succeed('ok'));

      return capturedAttributes;
    }).pipe(withMyTraceLightTracer);

  // A name we cannot map belongs to user code or a third-party library. Leaving op and origin unset
  // keeps the core defaults (no op, `manual` origin) rather than claiming we instrumented the span.
  it.effect("starts spans on MyTraceLight's clock and keeps Effect's duration for an explicit end time", () =>
    Effect.gen(function* () {
      const end = vi.fn();
      const addEvent = vi.fn();
      let mytracelightStartTime: number | undefined;
      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(options => {
        mytracelightStartTime = options.startTime as number;
        return mockSpan({ end, addEvent });
      });

      // `it.effect` runs on Effect's `TestClock`, which is far from the wall clock.
      yield* TestClock.adjust('1 hour');
      const before = mytracelightCore.timestampInSeconds();
      const span = yield* Effect.makeSpan('manual-span');
      const after = mytracelightCore.timestampInSeconds();
      span.event('my-event', span.status.startTime + BigInt(1_000_000_000));
      span.end(span.status.startTime + BigInt(2_500_000_000), Exit.void);

      expect(mytracelightStartTime).toBeGreaterThanOrEqual(before);
      expect(mytracelightStartTime).toBeLessThanOrEqual(after);
      expect(addEvent).toHaveBeenCalledWith('my-event', undefined, mytracelightStartTime! + 1);
      expect(end).toHaveBeenCalledWith(mytracelightStartTime! + 2.5);
    }).pipe(withMyTraceLightTracer),
  );

  it.effect("uses MyTraceLight's clock for the end time if Effect's tracer timing is disabled", () =>
    Effect.gen(function* () {
      const end = vi.fn();
      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(() => mockSpan({ end }));

      yield* TestClock.adjust('1 hour');
      yield* Effect.withSpan('untimed-span')(Effect.succeed('ok')).pipe(Effect.withTracerTiming(false));

      expect(end).toHaveBeenCalledWith(undefined);
    }).pipe(withMyTraceLightTracer),
  );

  it.effect('leaves origin and op unset for spans it cannot map', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('my-operation');

      expect(attributes?.[MYTRACELIGHT_ORIGIN]).toBeUndefined();
      expect(attributes?.[MYTRACELIGHT_OP]).toBeUndefined();
      expect(attributes).not.toHaveProperty(MYTRACELIGHT_ORIGIN);
      expect(attributes).not.toHaveProperty(MYTRACELIGHT_OP);
    }),
  );

  it.effect('sets origin and op for http.server spans', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('http.server GET /api/users');

      expect(attributes?.[MYTRACELIGHT_ORIGIN]).toBe('auto.http.effect');
      expect(attributes?.[MYTRACELIGHT_OP]).toBe('http.server');
    }),
  );

  it.effect('sets origin and op for http.client spans', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('http.client GET https://api.example.com');

      expect(attributes?.[MYTRACELIGHT_ORIGIN]).toBe('auto.http.effect');
      expect(attributes?.[MYTRACELIGHT_OP]).toBe('http.client');
    }),
  );

  it.effect('sets origin and op for server spans named after the request method', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('GET', 'server');

      expect(attributes?.[MYTRACELIGHT_ORIGIN]).toBe('auto.http.effect');
      expect(attributes?.[MYTRACELIGHT_OP]).toBe('http.server');
    }),
  );

  it.effect('sets origin and op for client spans named after the request method', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('POST', 'client');

      expect(attributes?.[MYTRACELIGHT_ORIGIN]).toBe('auto.http.effect');
      expect(attributes?.[MYTRACELIGHT_OP]).toBe('http.client');
    }),
  );

  it.effect('leaves origin and op unset for internal spans named after a request method', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('GET');

      expect(attributes).not.toHaveProperty(MYTRACELIGHT_ORIGIN);
      expect(attributes).not.toHaveProperty(MYTRACELIGHT_OP);
    }),
  );

  it.effect('can be used with Effect.withTracer', () =>
    Effect.gen(function* () {
      const result = yield* Effect.withSpan('inline-tracer-span')(Effect.succeed('with-tracer'));
      expect(result).toBe('with-tracer');
    }).pipe(Effect.withTracer(tracer)),
  );

  describe('trace structure', () => {
    const traceId = 'a'.repeat(32);
    const spanId = 'b'.repeat(16);

    beforeEach(() => {
      const client = new ServerRuntimeClient({
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
        integrations: [],
        transport: () =>
          mytracelightCore.createTransport({ recordDroppedEvent: () => undefined }, () => Promise.resolve({})),
        stackParser: () => [],
        tracesSampleRate: 1,
        traceLifecycle: 'static',
      });
      mytracelightCore.getCurrentScope().setClient(client);
      client.init();
    });

    afterEach(() => {
      mytracelightCore.getCurrentScope().setClient(undefined);
    });

    const currentMyTraceLightSpan = Effect.map(
      Effect.currentSpan,
      span => (span as unknown as { mytracelightSpan: mytracelightCore.Span }).mytracelightSpan,
    );

    const run = <A, E>(effect: Effect.Effect<A, E>): A => Effect.runSync(Effect.withTracer(effect, tracer));

    it('treats an external parent as no parent without the external span layer', () => {
      const parent = Tracer.externalSpan({ traceId, spanId, sampled: true });
      const span = run(Effect.withSpan('reactor', { parent })(currentMyTraceLightSpan));

      expect(mytracelightCore.spanToJSON(span).trace_id).not.toBe(traceId);
      expect(mytracelightCore.spanToJSON(span).parent_span_id).toBeUndefined();
    });

    it('nests a span with an ignored external parent under the enclosing Effect span', () => {
      const parent = Tracer.externalSpan({ traceId, spanId, sampled: true });
      const [outer, inner] = run(
        Effect.withSpan('outer')(
          Effect.all([currentMyTraceLightSpan, Effect.withSpan('inner', { parent })(currentMyTraceLightSpan)]),
        ),
      );

      expect(mytracelightCore.spanToJSON(inner)).toMatchObject({
        trace_id: mytracelightCore.spanToJSON(outer).trace_id,
        parent_span_id: outer.spanContext().spanId,
      });
    });

    it('continues the trace of an external parent as a new root span with the external span layer', () => {
      const parent = Tracer.externalSpan({ traceId, spanId, sampled: true });
      const span = run(
        Effect.withSpan('reactor', { parent })(currentMyTraceLightSpan).pipe(Effect.provide(layerExternalSpan)),
      );

      expect(mytracelightCore.spanToJSON(span)).toMatchObject({ trace_id: traceId, parent_span_id: spanId });
      expect(mytracelightCore.spanIsSampled(span)).toBe(true);
      expect(mytracelightCore.getDynamicSamplingContextFromSpan(span)).toMatchObject({
        trace_id: traceId,
        public_key: 'public',
        sampled: 'true',
      });
    });

    it('honors the sampling decision of an external parent', () => {
      const parent = Tracer.externalSpan({ traceId, spanId, sampled: false });
      const span = run(
        Effect.withSpan('reactor', { parent })(currentMyTraceLightSpan).pipe(Effect.provide(layerExternalSpan)),
      );

      expect(mytracelightCore.spanToJSON(span).trace_id).toBe(traceId);
      expect(mytracelightCore.spanIsSampled(span)).toBe(false);
    });

    it('does not nest a root: true span under the enclosing Effect span', () => {
      const [outer, inner] = run(
        Effect.withSpan('outer')(
          Effect.all([currentMyTraceLightSpan, Effect.withSpan('inner', { root: true })(currentMyTraceLightSpan)]),
        ),
      );

      expect(mytracelightCore.spanToJSON(inner).parent_span_id).toBeUndefined();
      if (variant === 'server') {
        expect(mytracelightCore.spanToJSON(inner).trace_id).not.toBe(mytracelightCore.spanToJSON(outer).trace_id);
      } else {
        expect(mytracelightCore.spanToJSON(inner).trace_id).toBe(mytracelightCore.spanToJSON(outer).trace_id);
      }
    });

    it('nests a parentless Effect span under a foreign active MyTraceLight span', () => {
      mytracelightCore.startSpan({ name: 'http.server' }, request => {
        const span = run(Effect.withSpan('handler')(currentMyTraceLightSpan));

        expect(mytracelightCore.spanToJSON(span).parent_span_id).toBe(request.spanContext().spanId);
        expect(mytracelightCore.spanToJSON(span).trace_id).toBe(request.spanContext().traceId);
      });
    });

    it('does not parent a parentless Effect span on a span leaked from another fiber', () => {
      const leaked = run(Effect.withSpan('other-fiber')(currentMyTraceLightSpan));

      mytracelightCore.withActiveSpan(leaked, () => {
        const span = run(Effect.withSpan('root')(currentMyTraceLightSpan));

        expect(mytracelightCore.spanToJSON(span).parent_span_id).toBeUndefined();
      });
    });

    it('does not parent a parentless Effect span on an unsampled span leaked from another fiber', () => {
      const leaked = mytracelightCore.withScope(scope => {
        scope.setPropagationContext({ traceId, sampled: false, sampleRand: 0.5 });
        return run(Effect.withSpan('unsampled-fiber')(currentMyTraceLightSpan));
      });
      expect(mytracelightCore.spanIsSampled(leaked)).toBe(false);

      mytracelightCore.withActiveSpan(leaked, () => {
        const span = run(Effect.withSpan('root')(currentMyTraceLightSpan));

        expect(mytracelightCore.spanIsSampled(span)).toBe(true);
        expect(mytracelightCore.spanToJSON(span).parent_span_id).toBeUndefined();
      });
    });

    it('keeps a parentless Effect span in a trace the user continued', () => {
      mytracelightCore.continueTrace({ mytracelightTrace: `${traceId}-${spanId}-1`, baggage: undefined }, () => {
        const span = run(Effect.withSpan('handler')(currentMyTraceLightSpan));

        expect(mytracelightCore.spanToJSON(span)).toMatchObject({ trace_id: traceId, parent_span_id: spanId });
      });
    });

    if (variant === 'server') {
      it('starts a new trace for every parentless Effect span', () => {
        const processTraceId = mytracelightCore.getCurrentScope().getPropagationContext().traceId;
        const first = run(Effect.withSpan('first')(currentMyTraceLightSpan));
        const second = run(Effect.withSpan('second')(currentMyTraceLightSpan));

        expect(mytracelightCore.spanToJSON(first).trace_id).not.toBe(processTraceId);
        expect(mytracelightCore.spanToJSON(second).trace_id).not.toBe(processTraceId);
        expect(mytracelightCore.spanToJSON(first).trace_id).not.toBe(mytracelightCore.spanToJSON(second).trace_id);
      });
    } else {
      it('keeps parentless Effect spans in the page trace', () => {
        const pageTraceId = mytracelightCore.getCurrentScope().getPropagationContext().traceId;
        const first = run(Effect.withSpan('first')(currentMyTraceLightSpan));
        const second = run(Effect.withSpan('second')(currentMyTraceLightSpan));

        expect(mytracelightCore.spanToJSON(first).trace_id).toBe(pageTraceId);
        expect(mytracelightCore.spanToJSON(second).trace_id).toBe(pageTraceId);
      });
    }
  });
});
