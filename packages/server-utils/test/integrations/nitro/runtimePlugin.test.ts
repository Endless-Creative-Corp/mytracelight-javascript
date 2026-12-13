import * as MyTraceLightCore from '@mytracelight/core';
import * as MyTraceLightCoreServer from '@mytracelight/core/server';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import type { NitroTask, NitroTaskRegistry } from '../../../src/integrations/nitro/nitroTypes';
import { setupMyTraceLightNitroApp } from '../../../src/integrations/nitro/runtimePlugin';

const taskEvent = { name: 'db:cleanup', payload: {}, context: {} };

function createNitroApp() {
  const hooks: Record<string, (...args: unknown[]) => unknown> = {};
  return {
    hooks: { hook: vi.fn((name: string, callback: (...args: unknown[]) => unknown) => (hooks[name] = callback)) },
    callHook: (name: string, ...args: unknown[]) => hooks[name]?.(...args),
  };
}

function createTasks(task: NitroTask): NitroTaskRegistry & { 'db:cleanup': { resolve: () => Promise<NitroTask> } } {
  return { 'db:cleanup': { resolve: () => Promise.resolve(task) } };
}

describe('setupMyTraceLightNitroApp', () => {
  let captureExceptionSpy: MockInstance;

  beforeEach(() => {
    captureExceptionSpy = vi.spyOn(MyTraceLightCore, 'captureException').mockImplementation(() => 'id');
    vi.spyOn(MyTraceLightCoreServer, 'flushIfServerless').mockResolvedValue(undefined);
    vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue({
      getOptions: () => ({}),
      getIntegrationByName: () => undefined,
    } as unknown as MyTraceLightCore.Client);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('captures errors that reach the Nitro `error` hook', async () => {
    const nitroApp = createNitroApp();
    const error = new Error('Database unavailable');

    setupMyTraceLightNitroApp(nitroApp, {});
    await nitroApp.callHook('error', error, { event: { req: { method: 'GET', url: 'http://localhost/api' } } });

    expect(captureExceptionSpy).toHaveBeenCalledWith(error, {
      captureContext: { contexts: { nitro: { method: 'GET', path: '/api' } } },
      mechanism: { handled: false, type: 'auto.function.nitro.captureErrorHook' },
    });
  });

  it('captures and rethrows errors thrown by a task', async () => {
    const error = new Error('Task failed');
    const tasks = createTasks({ run: () => Promise.reject(error) });

    setupMyTraceLightNitroApp(createNitroApp(), tasks);
    const handler = await tasks['db:cleanup'].resolve();

    await expect(handler.run(taskEvent)).rejects.toBe(error);
    expect(captureExceptionSpy).toHaveBeenCalledWith(error, {
      captureContext: { contexts: { nitro: { task: 'db:cleanup' } } },
      mechanism: { handled: false, type: 'auto.function.nitro.task' },
    });
  });

  it('returns the task result and keeps the other task fields', async () => {
    const tasks = createTasks({
      meta: { description: 'desc' },
      run: () => Promise.resolve({ result: 'ok' }),
    } as NitroTask);

    setupMyTraceLightNitroApp(createNitroApp(), tasks);
    const handler = (await tasks['db:cleanup'].resolve()) as NitroTask & { meta: unknown };

    await expect(handler.run(taskEvent)).resolves.toEqual({ result: 'ok' });
    expect(handler.meta).toEqual({ description: 'desc' });
    expect(captureExceptionSpy).not.toHaveBeenCalled();
  });

  it('does not wrap the cached task again on repeated resolves', async () => {
    const error = new Error('Task failed');
    const tasks = createTasks({ run: () => Promise.reject(error) });

    setupMyTraceLightNitroApp(createNitroApp(), tasks);
    await tasks['db:cleanup'].resolve();
    const handler = await tasks['db:cleanup'].resolve();

    await expect(handler.run(taskEvent)).rejects.toBe(error);
    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
  });

  it('runs a task outside a span in its own isolation scope and trace', async () => {
    const withIsolationScopeSpy = vi.spyOn(MyTraceLightCore, 'withIsolationScope');
    const startNewTraceSpy = vi.spyOn(MyTraceLightCore, 'startNewTrace');
    const tasks = createTasks({ run: () => Promise.resolve({ result: 'ok' }) });

    setupMyTraceLightNitroApp(createNitroApp(), tasks);
    const handler = await tasks['db:cleanup'].resolve();

    await expect(handler.run(taskEvent)).resolves.toEqual({ result: 'ok' });
    expect(withIsolationScopeSpy).toHaveBeenCalledTimes(1);
    expect(startNewTraceSpy).toHaveBeenCalledTimes(1);
  });

  it('runs a task inside a span in the trace of that span', async () => {
    vi.spyOn(MyTraceLightCore, 'getActiveSpan').mockReturnValue({} as MyTraceLightCore.Span);
    const withIsolationScopeSpy = vi.spyOn(MyTraceLightCore, 'withIsolationScope');
    const startNewTraceSpy = vi.spyOn(MyTraceLightCore, 'startNewTrace');
    const tasks = createTasks({ run: () => Promise.resolve({ result: 'ok' }) });

    setupMyTraceLightNitroApp(createNitroApp(), tasks);
    const handler = await tasks['db:cleanup'].resolve();

    await expect(handler.run(taskEvent)).resolves.toEqual({ result: 'ok' });
    expect(withIsolationScopeSpy).not.toHaveBeenCalled();
    expect(startNewTraceSpy).not.toHaveBeenCalled();
  });

  it('skips tasks without a handler', () => {
    const tasks: NitroTaskRegistry = { 'db:cleanup': { resolve: undefined } };

    expect(() => setupMyTraceLightNitroApp(createNitroApp(), tasks)).not.toThrow();
    expect(tasks['db:cleanup']?.resolve).toBeUndefined();
  });
});
