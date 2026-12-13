import { describe, expect, it } from '@effect/vitest';
import * as mytracelightCore from '@mytracelight/core';
import * as mytracelightCoreBrowser from '@mytracelight/core/browser';
import type { Log } from '@mytracelight/core';
import { getClient, getMainCarrier, SDK_VERSION } from '@mytracelight/core';
import { Effect, Layer } from 'effect';
import * as References from 'effect/References';
import { afterEach, beforeEach, vi } from 'vitest';
import * as mytracelightClient from '../src/index.client';
import * as mytracelightServer from '../src/index.server';

const TEST_DSN = 'https://username@domain/123';

function getMockTransport() {
  return () => ({
    send: vi.fn().mockResolvedValue({}),
    flush: vi.fn().mockResolvedValue(true),
  });
}

describe.each([
  [
    {
      subSdkName: 'browser',
      MyTraceLight: mytracelightClient,
      startInactiveSpan: mytracelightCoreBrowser as { startInactiveSpan: typeof mytracelightCore.startInactiveSpan },
    },
  ],
  [
    {
      subSdkName: 'node',
      MyTraceLight: mytracelightServer,
      startInactiveSpan: mytracelightCore as { startInactiveSpan: typeof mytracelightCore.startInactiveSpan },
    },
  ],
])('layer ($subSdkName)', ({ subSdkName, MyTraceLight, startInactiveSpan }) => {
  beforeEach(() => {
    getMainCarrier().__MYTRACELIGHT__ = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a valid Effect layer', () => {
    const layer = MyTraceLight.layer({
      dsn: TEST_DSN,
      transport: getMockTransport(),
    });

    expect(layer).toBeDefined();
    expect(Layer.isLayer(layer)).toBe(true);
  });

  it.effect('applies SDK metadata', () =>
    Effect.gen(function* () {
      yield* Effect.void;

      const client = getClient();
      const metadata = client?.getOptions()._metadata?.sdk;

      expect(metadata?.name).toBe('mytracelight.javascript.effect');
      expect(metadata?.packages).toEqual([
        { name: 'npm:@mytracelight/effect', version: SDK_VERSION },
        { name: `npm:@mytracelight/${subSdkName}`, version: SDK_VERSION },
      ]);
    }).pipe(
      Effect.provide(
        MyTraceLight.layer({
          dsn: TEST_DSN,
          transport: getMockTransport(),
        }),
      ),
    ),
  );

  it.effect('layer can be provided to an Effect program', () =>
    Effect.gen(function* () {
      const result = yield* Effect.succeed('test-result');
      expect(result).toBe('test-result');
    }).pipe(
      Effect.provide(
        MyTraceLight.layer({
          dsn: TEST_DSN,
          transport: getMockTransport(),
        }),
      ),
    ),
  );

  it.effect('layer enables tracing when tracer is set', () =>
    Effect.gen(function* () {
      const startInactiveSpanMock = vi.spyOn(startInactiveSpan, 'startInactiveSpan');

      const result = yield* Effect.withSpan('test-span')(Effect.succeed('traced'));
      expect(result).toBe('traced');
      expect(startInactiveSpanMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'test-span' }));
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          MyTraceLight.layer({
            dsn: TEST_DSN,
            transport: getMockTransport(),
          }),
          MyTraceLight.layerTracer,
        ),
      ),
    ),
  );

  it.effect('layer can be composed with tracer', () =>
    Effect.gen(function* () {
      const startInactiveSpanMock = vi.spyOn(startInactiveSpan, 'startInactiveSpan');

      const result = yield* Effect.succeed(42).pipe(
        Effect.map(n => n * 2),
        Effect.withSpan('computation'),
      );
      expect(result).toBe(84);
      expect(startInactiveSpanMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'computation' }));
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          MyTraceLight.layer({
            dsn: TEST_DSN,
            transport: getMockTransport(),
          }),
          MyTraceLight.layerTracer,
        ),
      ),
    ),
  );

  it.effect('layer can be composed with logger', () => {
    const logs: Log[] = [];

    return Effect.gen(function* () {
      yield* Effect.logInfo('test log');
      expect(logs).toEqual([expect.objectContaining({ level: 'info', message: 'test log' })]);
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          MyTraceLight.layer({
            dsn: TEST_DSN,
            enableLogs: true,
            beforeSendLog: log => {
              logs.push(log);
              return log;
            },
            transport: getMockTransport(),
          }),
          MyTraceLight.layerLogger,
        ),
      ),
    );
  });

  it.effect('layer can be composed with all Effect features', () =>
    Effect.gen(function* () {
      const startInactiveSpanMock = vi.spyOn(startInactiveSpan, 'startInactiveSpan');

      yield* Effect.logInfo('starting computation');
      const result = yield* Effect.succeed(42).pipe(
        Effect.map(n => n * 2),
        Effect.withSpan('computation'),
      );
      yield* Effect.logInfo('computation complete');
      expect(result).toBe(84);
      expect(startInactiveSpanMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'computation' }));
    }).pipe(
      Effect.provideService(References.MinimumLogLevel, 'All'),
      Effect.provide(
        Layer.mergeAll(
          MyTraceLight.layer({
            dsn: TEST_DSN,
            transport: getMockTransport(),
          }),
          MyTraceLight.layerTracer,
          MyTraceLight.layerLogger,
        ),
      ),
    ),
  );
});
