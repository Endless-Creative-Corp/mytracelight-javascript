import {
  CLIENT_ADDRESS,
  CLIENT_PORT,
  NETWORK_PEER_ADDRESS,
  NETWORK_PEER_PORT,
  NETWORK_TRANSPORT,
  NETWORK_TYPE,
} from '@mytracelight/conventions/attributes';
import * as MyTraceLightCore from '@mytracelight/core';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { mytracelight } from '../../src/node/middleware';
import { init } from '../../src/node/sdk';
import { requestConnInfoAttributes } from '../shared/requestConnInfoAttributes';

vi.mock('@mytracelight/node', () => ({
  init: vi.fn(),
}));

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
const { init: initNodeMock } = await vi.importMock<typeof import('@mytracelight/node')>('@mytracelight/node');

vi.mock('@mytracelight/core', async () => {
  const actual = await vi.importActual('@mytracelight/core');
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    applySdkMetadata: vi.fn(actual.applySdkMetadata),
  };
});

const applySdkMetadataMock = MyTraceLightCore.applySdkMetadata as Mock;

describe('Hono Node Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('mytracelight middleware (external init)', () => {
    it('does not call init', () => {
      const app = new Hono();
      mytracelight(app);

      expect(initNodeMock).not.toHaveBeenCalled();
    });

    it('accepts Hono with custom env types without requiring a cast', () => {
      type CustomEnv = { Bindings: { DATABASE_URL: string }; Variables: { userId: string } };
      const app = new Hono<CustomEnv>();

      const middleware = mytracelight(app);

      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2);
    });

    it('returns a middleware handler function', () => {
      const app = new Hono();
      const middleware = mytracelight(app);

      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2);
    });

    it('returns an async middleware handler', () => {
      const app = new Hono();
      const middleware = mytracelight(app);

      expect(middleware.constructor.name).toBe('AsyncFunction');
    });

    it('emits a console.warn when MyTraceLight is not initialized', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(undefined);

      const app = new Hono();
      mytracelight(app);

      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('MyTraceLight is not initialized'));
      consoleWarnSpy.mockRestore();
    });

    it('does not emit a warning when MyTraceLight is already initialized with @mytracelight/hono/node', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fakeClient = {
        getOptions: () => ({
          debug: false,
          _metadata: { sdk: { name: 'mytracelight.javascript.hono' } },
        }),
      };
      vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      const app = new Hono();
      mytracelight(app);

      expect(consoleWarnSpy).not.toHaveBeenCalled();
      consoleWarnSpy.mockRestore();
    });

    it('emits a console.warn when MyTraceLight is initialized with @mytracelight/node instead of @mytracelight/hono/node', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fakeClient = {
        getOptions: () => ({
          debug: false,
          _metadata: { sdk: { name: 'mytracelight.javascript.node' } },
        }),
      };
      vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      const app = new Hono();
      mytracelight(app);

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('not initialized with `@mytracelight/hono/node`'),
      );
      consoleWarnSpy.mockRestore();
    });

    it('emits a console.warn when MyTraceLight is initialized without any SDK metadata', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fakeClient = { getOptions: () => ({ debug: false }) };
      vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      const app = new Hono();
      mytracelight(app);

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('not initialized with `@mytracelight/hono/node`'),
      );
      consoleWarnSpy.mockRestore();
    });
  });

  describe('double-init guard', () => {
    it('skips re-initialization when a client already exists', () => {
      const fakeClient = { getOptions: () => ({}) };
      const getClientSpy = vi
        .spyOn(MyTraceLightCore, 'getClient')
        .mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      const result = init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(result).toBe(fakeClient);
      expect(initNodeMock).not.toHaveBeenCalled();

      getClientSpy.mockRestore();
    });

    it('initializes normally when no client exists yet', () => {
      const getClientSpy = vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(undefined);

      init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(initNodeMock).toHaveBeenCalledTimes(1);

      getClientSpy.mockRestore();
    });
  });

  describe('mytracelight middleware without options (external init)', () => {
    it('does not call init when no options are provided', () => {
      const app = new Hono();
      mytracelight(app);

      expect(initNodeMock).not.toHaveBeenCalled();
      expect(applySdkMetadataMock).not.toHaveBeenCalled();
    });

    it('returns a middleware handler function', () => {
      const app = new Hono();
      const middleware = mytracelight(app);

      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2);
    });

    it('returns an async middleware handler', () => {
      const app = new Hono();
      const middleware = mytracelight(app);

      expect(middleware.constructor.name).toBe('AsyncFunction');
    });

    it('emits a console.warn when MyTraceLight is not initialized', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(undefined);

      const app = new Hono();
      mytracelight(app);

      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('MyTraceLight is not initialized'));
      consoleWarnSpy.mockRestore();
    });

    it('does not emit a warning when MyTraceLight is already initialized with @mytracelight/hono/node', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fakeClient = {
        getOptions: () => ({
          debug: false,
          _metadata: { sdk: { name: 'mytracelight.javascript.hono' } },
        }),
      };
      vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      const app = new Hono();
      const middleware = mytracelight(app);

      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(middleware.constructor.name).toBe('AsyncFunction');
      consoleWarnSpy.mockRestore();
    });
  });

  describe('double-init guard', () => {
    it('skips re-initialization when a client already exists', () => {
      const fakeClient = { getOptions: () => ({}) };
      const getClientSpy = vi
        .spyOn(MyTraceLightCore, 'getClient')
        .mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      const result = init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(result).toBe(fakeClient);
      expect(initNodeMock).not.toHaveBeenCalled();
      expect(applySdkMetadataMock).not.toHaveBeenCalled();

      getClientSpy.mockRestore();
    });

    it('initializes normally when no client exists yet', () => {
      const getClientSpy = vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(undefined);

      init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(initNodeMock).toHaveBeenCalledTimes(1);

      getClientSpy.mockRestore();
    });
  });
});

describe('Hono Node Middleware — connection info', () => {
  it('reads the socket of the incoming message', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const middleware = mytracelight(new Hono());
    consoleWarnSpy.mockRestore();
    // The `env` that `@hono/node-server` passes to `app.fetch`.
    const env = { incoming: { socket: { remoteAddress: '203.0.113.5', remotePort: 54321, remoteFamily: 'IPv4' } } };

    const attributes = await requestConnInfoAttributes(middleware, { env });

    expect(attributes[CLIENT_ADDRESS]).toBe('203.0.113.5');
    expect(attributes[CLIENT_PORT]).toBe(54321);
    expect(attributes[NETWORK_PEER_ADDRESS]).toBe('203.0.113.5');
    expect(attributes[NETWORK_PEER_PORT]).toBe(54321);
    expect(attributes[NETWORK_TYPE]).toBe('ipv4');
    expect(attributes).not.toHaveProperty(NETWORK_TRANSPORT);
  });
});
