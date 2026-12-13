import { expectTypeOf, it, describe } from 'vitest';
import type { Scope } from '@mytracelight/core';
import type { LoaderMyTraceLight } from '../src/loader-types';

describe('LoaderMyTraceLight', () => {
  it('exposes the APIs supported by the loader', () => {
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('init');
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('addBreadcrumb');
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('captureMessage');
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('captureException');
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('captureEvent');
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('withScope');
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('showReportDialog');
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('onLoad');
    expectTypeOf<LoaderMyTraceLight>().toHaveProperty('forceLoad');
  });

  it('does not expose unsupported APIs', () => {
    expectTypeOf<LoaderMyTraceLight>().not.toHaveProperty('addIntegration');
    expectTypeOf<LoaderMyTraceLight>().not.toHaveProperty('captureFeedback');
    expectTypeOf<LoaderMyTraceLight>().not.toHaveProperty('flush');
    expectTypeOf<LoaderMyTraceLight>().not.toHaveProperty('close');
  });

  it('uses void return types for queued methods', () => {
    expectTypeOf<LoaderMyTraceLight['init']>().returns.toBeVoid();
    expectTypeOf<LoaderMyTraceLight['addBreadcrumb']>().returns.toBeVoid();
    expectTypeOf<LoaderMyTraceLight['captureMessage']>().returns.toBeVoid();
    expectTypeOf<LoaderMyTraceLight['captureException']>().returns.toBeVoid();
    expectTypeOf<LoaderMyTraceLight['captureEvent']>().returns.toBeVoid();
    expectTypeOf<LoaderMyTraceLight['withScope']>().returns.toBeVoid();
    expectTypeOf<LoaderMyTraceLight['showReportDialog']>().returns.toBeVoid();
  });

  it('keeps the parameters of the SDK methods', () => {
    expectTypeOf<LoaderMyTraceLight['init']>().toBeCallableWith({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });
    expectTypeOf<LoaderMyTraceLight['captureException']>().toBeCallableWith(new Error('test'), { tags: { foo: 'bar' } });
    expectTypeOf<LoaderMyTraceLight['captureMessage']>().toBeCallableWith('test', 'warning');
    expectTypeOf<LoaderMyTraceLight['onLoad']>().toBeCallableWith(() => {});
  });

  it('only exposes the callback overload of withScope', () => {
    expectTypeOf<LoaderMyTraceLight['withScope']>().toBeCallableWith(scope => {
      scope.setTag('foo', 'bar');
    });
    expectTypeOf<LoaderMyTraceLight['withScope']>().parameters.toEqualTypeOf<[callback: (scope: Scope) => void]>();
  });
});
