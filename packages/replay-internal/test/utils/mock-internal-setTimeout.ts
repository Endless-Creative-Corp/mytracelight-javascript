import { vi } from 'vitest';

vi.mock('@mytracelight/browser-utils', async () => ({
  ...(await vi.importActual('@mytracelight/browser-utils')),
  setTimeout: (...args: any[]) => {
    return setTimeout.call(global, ...args);
  },
}));
