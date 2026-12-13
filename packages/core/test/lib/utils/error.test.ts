import { describe, expect, it } from 'vitest';
import { MyTraceLightError } from '../../../src/utils/error';

describe('MyTraceLightError', () => {
  it('is an Error with the given message', () => {
    const error = new MyTraceLightError('Invalid MyTraceLight Dsn: https://example.com');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('Invalid MyTraceLight Dsn: https://example.com');
  });

  it('defaults logLevel to warn', () => {
    const error = new MyTraceLightError('Invalid MyTraceLight Dsn: https://example.com');

    expect(error.logLevel).toBe('warn');
  });

  it('uses the given logLevel', () => {
    const error = new MyTraceLightError('Transport failed to send event', 'error');

    expect(error.logLevel).toBe('error');
  });
});
