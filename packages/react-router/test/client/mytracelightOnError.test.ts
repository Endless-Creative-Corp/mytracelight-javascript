import * as MyTraceLightCore from '@mytracelight/core';
import * as MyTraceLightReact from '@mytracelight/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mytracelightOnError } from '../../src/client/mytracelightOnError';

const captureReactExceptionSpy = vi.spyOn(MyTraceLightReact, 'captureReactException').mockReturnValue('mock-event-id');
const captureExceptionSpy = vi.spyOn(MyTraceLightCore, 'captureException').mockReturnValue('mock-event-id');

describe('mytracelightOnError', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('calls captureReactException when errorInfo is provided', () => {
    const error = new Error('test error');
    const errorInfo = { componentStack: '<TestComponent>\n<App>' };

    mytracelightOnError(error, {
      errorInfo,
    });

    expect(captureReactExceptionSpy).toHaveBeenCalledWith(error, errorInfo, {
      mechanism: { handled: false, type: 'auto.function.react_router.on_error' },
    });
    expect(captureExceptionSpy).not.toHaveBeenCalled();
  });

  it('calls captureException when errorInfo is undefined', () => {
    const error = new Error('loader error');

    mytracelightOnError(error, {});

    expect(captureExceptionSpy).toHaveBeenCalledWith(error, {
      mechanism: { handled: false, type: 'auto.function.react_router.on_error' },
    });
    expect(captureReactExceptionSpy).not.toHaveBeenCalled();
  });
});
