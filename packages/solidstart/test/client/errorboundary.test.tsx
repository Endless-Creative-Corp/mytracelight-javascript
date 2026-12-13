/* eslint-disable @typescript-eslint/unbound-method */
import type * as MyTraceLightBrowser from '@mytracelight/browser';
import { createTransport, getCurrentScope, setCurrentClient } from '@mytracelight/core';
import { render } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from 'solid-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserClient, withMyTraceLightErrorBoundary } from '../../src/client';

const mockCaptureException = vi.fn();
vi.mock('@mytracelight/browser', async () => {
  const actual = await vi.importActual<typeof MyTraceLightBrowser>('@mytracelight/browser');
  return {
    ...actual,
    captureException: (...args) => mockCaptureException(...args),
  } as typeof MyTraceLightBrowser;
});

const user = userEvent.setup();
const MyTraceLightErrorBoundary = withMyTraceLightErrorBoundary(ErrorBoundary);

describe('withMyTraceLightErrorBoundary', () => {
  function createMockBrowserClient(): BrowserClient {
    return new BrowserClient({
      integrations: [],
      tracesSampleRate: 1,
      transport: () => createTransport({ recordDroppedEvent: () => undefined }, _ => Promise.resolve({})),
      stackParser: () => [],
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();

    const client = createMockBrowserClient();
    setCurrentClient(client);
  });

  afterEach(() => {
    getCurrentScope().setClient(undefined);
  });

  it('calls `captureException` when an error occurs`', () => {
    render(() => (
      <MyTraceLightErrorBoundary fallback={<div>Ooops, an error occurred.</div>}>
        {/* @ts-expect-error: component doesn't exist on purpose */}
        <NonExistentComponent />
      </MyTraceLightErrorBoundary>
    ));

    expect(mockCaptureException).toHaveBeenCalledTimes(1);
    expect(mockCaptureException).toHaveBeenLastCalledWith(new ReferenceError('NonExistentComponent is not defined'), {
      mechanism: {
        handled: true,
        type: 'auto.function.solid.error_boundary',
      },
    });
  });

  it('renders the fallback component', async () => {
    const { findByText } = render(() => (
      <MyTraceLightErrorBoundary fallback={<div>Ooops, an error occurred.</div>}>
        {/* @ts-expect-error: component doesn't exist on purpose */}
        <NonExistentComponent />
      </MyTraceLightErrorBoundary>
    ));

    expect(await findByText('Ooops, an error occurred.')).toBeInTheDocument();
  });

  it('passes the `error` and `reset` function to the fallback component', () => {
    const mockFallback = vi.fn();

    render(() => (
      <MyTraceLightErrorBoundary fallback={mockFallback}>
        {/* @ts-expect-error: component doesn't exist on purpose */}
        <NonExistentComponent />
      </MyTraceLightErrorBoundary>
    ));

    expect(mockFallback).toHaveBeenCalledTimes(1);
    expect(mockFallback).toHaveBeenCalledWith(
      new ReferenceError('NonExistentComponent is not defined'),
      expect.any(Function),
    );
  });

  it('calls `captureException` again after resetting', async () => {
    const { findByRole } = render(() => (
      <MyTraceLightErrorBoundary fallback={(_, reset) => <button onClick={reset}>Reset</button>}>
        {/* @ts-expect-error: component doesn't exist on purpose */}
        <NonExistentComponent />
      </MyTraceLightErrorBoundary>
    ));

    expect(mockCaptureException).toHaveBeenCalledTimes(1);
    expect(mockCaptureException).toHaveBeenNthCalledWith(1, new ReferenceError('NonExistentComponent is not defined'), {
      mechanism: {
        handled: true,
        type: 'auto.function.solid.error_boundary',
      },
    });

    const button = await findByRole('button');
    await user.click(button);

    expect(mockCaptureException).toHaveBeenCalledTimes(2);
    expect(mockCaptureException).toHaveBeenNthCalledWith(2, new ReferenceError('NonExistentComponent is not defined'), {
      mechanism: {
        handled: true,
        type: 'auto.function.solid.error_boundary',
      },
    });
  });

  it('renders children when there is no error', async () => {
    const { queryByText } = render(() => (
      <MyTraceLightErrorBoundary fallback={<div>Oops, an error occurred.</div>}>
        <div>Adopt a cat</div>
      </MyTraceLightErrorBoundary>
    ));

    expect(await queryByText('Adopt a cat')).toBeInTheDocument();
    expect(await queryByText('Ooops, an error occurred')).not.toBeInTheDocument();
  });
});
