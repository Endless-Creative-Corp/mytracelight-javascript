/**
 * @vitest-environment jsdom
 */
import { createTransport, getCurrentScope, setCurrentClient } from '@mytracelight/core';
import {
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  URL_TEMPLATE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { render, waitFor } from '@testing-library/react';
import * as React from 'react';
import { act } from 'react';
import {
  createMemoryRouter,
  createRoutesFromChildren,
  matchRoutes,
  MemoryRouter,
  Navigate,
  Outlet,
  Route,
  RouterProvider,
  Routes,
  useLocation,
  useNavigationType,
  useRoutes,
} from 'react-router-6';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserClient } from '../src';
import { allRoutes } from '../src/reactrouter-compat-utils/instrumentation';
import {
  reactRouterV6BrowserTracingIntegration,
  withMyTraceLightReactRouterV6Routing,
  wrapCreateMemoryRouterV6,
  wrapUseRoutesV6,
} from '../src/reactrouterv6';

// jsdom provides its own AbortSignal, which the undici `Request` of Node >= 24 rejects
// in `RequestInit`. React Router only reads the signal back off the request, so keep it
// as an own property instead of handing it to undici.
const NativeRequest = globalThis.Request;
vi.stubGlobal(
  'Request',
  class extends NativeRequest {
    public constructor(input: RequestInfo | URL, init: RequestInit = {}) {
      const { signal, ...rest } = init;
      super(input, rest);
      if (signal) {
        Object.defineProperty(this, 'signal', { value: signal, configurable: true });
      }
    }
  },
);

const mockStartBrowserTracingPageLoadSpan = vi.fn();
const mockStartBrowserTracingNavigationSpan = vi.fn();

const mockNavigationSpan = { updateName: vi.fn(), setAttribute: vi.fn() };

const mockRootSpan = {
  updateName: vi.fn(),
  setAttribute: vi.fn(),
  getSpanJSON() {
    return { attributes: { 'mytracelight.op': 'pageload' } };
  },
  getStaticSpanJSON() {
    return { op: 'pageload' };
  },
};

vi.mock('@mytracelight/browser', async requireActual => {
  const actual = (await requireActual()) as any;
  return {
    ...actual,
    startBrowserTracingNavigationSpan: (...args: unknown[]) => {
      mockStartBrowserTracingNavigationSpan(...args);
      return actual.startBrowserTracingNavigationSpan(...args);
    },
    startBrowserTracingPageLoadSpan: (...args: unknown[]) => {
      mockStartBrowserTracingPageLoadSpan(...args);
      return actual.startBrowserTracingPageLoadSpan(...args);
    },
  };
});

async function coreMock(requireActual: () => Promise<any>) {
  const actual = (await requireActual()) as any;
  return {
    ...actual,
    getRootSpan: () => {
      return mockRootSpan;
    },
    getActiveSpan: () => {
      const span = actual.getActiveSpan();

      if (!span) return undefined;

      span.updateName = mockNavigationSpan.updateName;
      span.setAttribute = mockNavigationSpan.setAttribute;

      return span;
    },
  };
}

vi.mock('@mytracelight/core', coreMock);
vi.mock('@mytracelight/core/browser', coreMock);

describe('React Router cross usage of wrappers', () => {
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
    getCurrentScope().setClient(undefined);
    allRoutes.clear();
  });

  describe('wrapCreateBrowserRouter and wrapUseRoutes', () => {
    it('works with descendant wildcard routes - pageload', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const mytracelightUseRoutes = wrapUseRoutesV6(useRoutes);

      const ThirdLevel = () => <div>Details</div>;

      const ThirdLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: '/', element: <div /> },
          { path: ':id', element: <ThirdLevel /> },
        ]);

      const SecondLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'third-level/*', element: <ThirdLevelRoutes /> },
          { path: '/', element: <div /> },
          { path: '*', element: <div /> },
        ]);

      const TopLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'second-level/:id/*', element: <SecondLevelRoutes /> },
          { path: '/', element: <div /> },
          { path: '*', element: <div /> },
        ]);

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);

      const router = createMyTraceLightMemoryRouter([{ children: [{ path: '/*', element: <TopLevelRoutes /> }] }], {
        initialEntries: ['/second-level/321/third-level/123'],
      });

      const { container } = render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      expect(container.innerHTML).toContain('Details');

      expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
      expect(mockRootSpan.updateName).toHaveBeenLastCalledWith('/second-level/:id/third-level/:id');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(URL_TEMPLATE, '/second-level/:id/third-level/:id');
    });

    it('works with descendant wildcard routes - navigation', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const mytracelightUseRoutes = wrapUseRoutesV6(useRoutes);

      const ThirdLevel = () => <div>Details</div>;

      const ThirdLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: '/', element: <div /> },
          { path: ':id', element: <ThirdLevel /> },
        ]);

      const SecondLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'third-level/*', element: <ThirdLevelRoutes /> },
          { path: '/', element: <div /> },
          { path: '*', element: <div /> },
        ]);

      const TopLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'second-level/:id/*', element: <SecondLevelRoutes /> },
          { path: '*', element: <div /> },
        ]);

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);

      const router = createMyTraceLightMemoryRouter(
        [
          {
            children: [
              { path: '/*', element: <TopLevelRoutes /> },
              { path: '/navigate', element: <Navigate to="/second-level/321/third-level/123" /> },
            ],
          },
        ],
        { initialEntries: ['/navigate'] },
      );

      const { container } = render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      expect(container.innerHTML).toContain('Details');

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
      // In cross-usage scenarios, the first wrapper creates the span and the second updates it
      expect(mockNavigationSpan.updateName).toHaveBeenCalledWith('/second-level/:id/third-level/:id');
      expect(mockNavigationSpan.setAttribute).toHaveBeenCalledWith(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');
    });
  });

  describe('withMyTraceLightReactRouterRouting and wrapUseRoutes', () => {
    it('works with descendant wildcard routes - pageload', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const mytracelightUseRoutes = wrapUseRoutesV6(useRoutes);

      const ThirdLevel = () => <div>Details</div>;

      const ThirdLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: '/', element: <div /> },
          { path: ':id', element: <ThirdLevel /> },
        ]);

      const SecondLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'third-level/*', element: <ThirdLevelRoutes /> },
          { path: '/', element: <div /> },
          { path: '*', element: <div /> },
        ]);

      const TopLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'second-level/:id/*', element: <SecondLevelRoutes /> },
          { path: '/', element: <div /> },
          { path: '*', element: <div /> },
        ]);

      const MyTraceLightRoutes = withMyTraceLightReactRouterV6Routing(Routes);

      const { container } = render(
        <React.StrictMode>
          <MemoryRouter initialEntries={['/second-level/321/third-level/123']}>
            <MyTraceLightRoutes>
              <Route path="/*" element={<TopLevelRoutes />} />
            </MyTraceLightRoutes>
          </MemoryRouter>
        </React.StrictMode>,
      );

      expect(container.innerHTML).toContain('Details');

      expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
      expect(mockRootSpan.updateName).toHaveBeenLastCalledWith('/second-level/:id/third-level/:id');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(URL_TEMPLATE, '/second-level/:id/third-level/:id');
    });

    it('works with descendant wildcard routes - navigation', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const mytracelightUseRoutes = wrapUseRoutesV6(useRoutes);

      const ThirdLevel = () => <div>Details</div>;

      const ThirdLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: '/', element: <div /> },
          { path: ':id', element: <ThirdLevel /> },
        ]);

      const SecondLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'third-level/*', element: <ThirdLevelRoutes /> },
          { path: '/', element: <div /> },
          { path: '*', element: <div /> },
        ]);

      const TopLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'second-level/:id/*', element: <SecondLevelRoutes /> },
          { path: '*', element: <div /> },
        ]);

      const MyTraceLightRoutes = withMyTraceLightReactRouterV6Routing(Routes);

      const { container } = render(
        <React.StrictMode>
          <MemoryRouter initialEntries={['/navigate']}>
            <MyTraceLightRoutes>
              <Route path="/*" element={<TopLevelRoutes />} />
              <Route path="/navigate" element={<Navigate to="/second-level/321/third-level/123" />} />
            </MyTraceLightRoutes>
          </MemoryRouter>
        </React.StrictMode>,
      );

      expect(container.innerHTML).toContain('Details');

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
    });
  });

  describe('withMyTraceLightReactRouterRouting and wrapCreateBrowserRouter', () => {
    it('works with descendant wildcard routes - pageload', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);
      const MyTraceLightRoutes = withMyTraceLightReactRouterV6Routing(Routes);

      const ThirdLevel = () => <div>Details</div>;

      const ThirdLevelRoutes: React.FC = () => (
        <MyTraceLightRoutes>
          <Route path="/" element={<div />} />
          <Route path=":id" element={<ThirdLevel />} />
        </MyTraceLightRoutes>
      );

      const SecondLevelRoutes: React.FC = () => (
        <MyTraceLightRoutes>
          <Route path="third-level/*" element={<ThirdLevelRoutes />} />
          <Route path="/" element={<div />} />
          <Route path="*" element={<div />} />
        </MyTraceLightRoutes>
      );

      const TopLevelRoutes: React.FC = () => (
        <MyTraceLightRoutes>
          <Route path="second-level/:id/*" element={<SecondLevelRoutes />} />
          <Route path="/" element={<div />} />
          <Route path="*" element={<div />} />
        </MyTraceLightRoutes>
      );

      const router = createMyTraceLightMemoryRouter([{ children: [{ path: '/*', element: <TopLevelRoutes /> }] }], {
        initialEntries: ['/second-level/321/third-level/123'],
      });

      const { container } = render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      expect(container.innerHTML).toContain('Details');

      expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
      expect(mockRootSpan.updateName).toHaveBeenLastCalledWith('/second-level/:id/third-level/:id');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(URL_TEMPLATE, '/second-level/:id/third-level/:id');
    });

    it('works with descendant wildcard routes - navigation', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);
      const MyTraceLightRoutes = withMyTraceLightReactRouterV6Routing(Routes);

      const ThirdLevel = () => <div>Details</div>;

      const ThirdLevelRoutes: React.FC = () => (
        <MyTraceLightRoutes>
          <Route path="/" element={<div />} />
          <Route path=":id" element={<ThirdLevel />} />
        </MyTraceLightRoutes>
      );

      const SecondLevelRoutes: React.FC = () => (
        <MyTraceLightRoutes>
          <Route path="third-level/*" element={<ThirdLevelRoutes />} />
          <Route path="/" element={<div />} />
          <Route path="*" element={<div />} />
        </MyTraceLightRoutes>
      );

      const TopLevelRoutes: React.FC = () => (
        <MyTraceLightRoutes>
          <Route path="second-level/:id/*" element={<SecondLevelRoutes />} />
          <Route path="*" element={<div />} />
        </MyTraceLightRoutes>
      );

      const router = createMyTraceLightMemoryRouter(
        [
          {
            children: [
              { path: '/*', element: <TopLevelRoutes /> },
              { path: '/navigate', element: <Navigate to="/second-level/321/third-level/123" /> },
            ],
          },
        ],
        { initialEntries: ['/navigate'] },
      );

      const { container } = render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      expect(container.innerHTML).toContain('Details');

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);

      // Cross-usage deduplication: Span created once with initial route name
      // With nested lazy routes, initial name may be raw path, updated to parameterized by later wrapper
      expect(mockNavigationSpan.updateName).toHaveBeenCalledWith('/second-level/:id/third-level/:id');
      expect(mockNavigationSpan.setAttribute).toHaveBeenCalledWith(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');
    });
  });

  describe('withMyTraceLightReactRouterRouting and wrapUseRoutes and wrapCreateBrowserRouter', () => {
    it('works with descendant wildcard routes - pageload', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const mytracelightUseRoutes = wrapUseRoutesV6(useRoutes);
      const MyTraceLightRoutes = withMyTraceLightReactRouterV6Routing(Routes);

      const ThirdLevel = () => <div>Details</div>;

      const ThirdLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: '/', element: <div /> },
          { path: ':id', element: <ThirdLevel /> },
        ]);

      const SecondLevelRoutes: React.FC = () => (
        <MyTraceLightRoutes>
          <Route path="third-level/*" element={<ThirdLevelRoutes />} />
          <Route path="/" element={<div />} />
          <Route path="*" element={<div />} />
        </MyTraceLightRoutes>
      );

      const TopLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'second-level/:id/*', element: <SecondLevelRoutes /> },
          { path: '*', element: <div /> },
        ]);

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);

      const router = createMyTraceLightMemoryRouter([{ children: [{ path: '/*', element: <TopLevelRoutes /> }] }], {
        initialEntries: ['/second-level/321/third-level/123'],
      });

      const { container } = render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      expect(container.innerHTML).toContain('Details');

      expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
      expect(mockRootSpan.updateName).toHaveBeenLastCalledWith('/second-level/:id/third-level/:id');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(URL_TEMPLATE, '/second-level/:id/third-level/:id');
    });

    it('works with descendant wildcard routes - navigation', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const mytracelightUseRoutes = wrapUseRoutesV6(useRoutes);
      const MyTraceLightRoutes = withMyTraceLightReactRouterV6Routing(Routes);

      const ThirdLevel = () => <div>Details</div>;

      const ThirdLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: '/', element: <div /> },
          { path: ':id', element: <ThirdLevel /> },
        ]);

      const SecondLevelRoutes: React.FC = () => (
        <MyTraceLightRoutes>
          <Route path="third-level/*" element={<ThirdLevelRoutes />} />
          <Route path="/" element={<div />} />
          <Route path="*" element={<div />} />
        </MyTraceLightRoutes>
      );

      const TopLevelRoutes: React.FC = () =>
        mytracelightUseRoutes([
          { path: 'second-level/:id/*', element: <SecondLevelRoutes /> },
          { path: '*', element: <div /> },
        ]);

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);

      const router = createMyTraceLightMemoryRouter(
        [
          {
            children: [
              { path: '/*', element: <TopLevelRoutes /> },
              { path: '/navigate', element: <Navigate to="/second-level/321/third-level/123" /> },
            ],
          },
        ],
        { initialEntries: ['/navigate'] },
      );

      const { container } = render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      expect(container.innerHTML).toContain('Details');
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
      // Cross-usage with all three wrappers: span created once, then updated
      expect(mockNavigationSpan.updateName).toHaveBeenCalledWith('/second-level/:id/third-level/:id');
      expect(mockNavigationSpan.setAttribute).toHaveBeenCalledWith(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');
    });
  });

  describe('consecutive navigations to different routes', () => {
    it('should create separate transactions for consecutive navigations to different routes', async () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);

      const router = createMyTraceLightMemoryRouter(
        [
          {
            children: [
              { path: '/users', element: <div>Users</div> },
              { path: '/settings', element: <div>Settings</div> },
              { path: '/profile', element: <div>Profile</div> },
            ],
          },
        ],
        { initialEntries: ['/users'] },
      );

      render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      expect(mockStartBrowserTracingNavigationSpan).not.toHaveBeenCalled();

      await act(async () => {
        router.navigate('/settings');
      });

      await waitFor(() => {
        expect(router.state.navigation.state).toBe('idle');
        expect(router.state.location.pathname).toBe('/settings');
      });
      await waitFor(() => expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1));

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
        name: '/settings',
        attributes: {
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
          [URL_TEMPLATE]: '/settings',
          [MYTRACELIGHT_OP]: 'navigation',
          [MYTRACELIGHT_ORIGIN]: 'auto.navigation.react.reactrouter_v6',
        },
      });

      await act(async () => {
        router.navigate('/profile');
      });

      await waitFor(() => {
        expect(router.state.navigation.state).toBe('idle');
        expect(router.state.location.pathname).toBe('/profile');
      });
      await waitFor(() => expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(2));

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(2);

      const calls = mockStartBrowserTracingNavigationSpan.mock.calls;
      expect(calls[0]![1].name).toBe('/settings');
      expect(calls[1]![1].name).toBe('/profile');
      expect(calls[0]![1].attributes[MYTRACELIGHT_OP]).toBe('navigation');
      expect(calls[1]![1].attributes[MYTRACELIGHT_OP]).toBe('navigation');
    });

    it('should create separate transactions for rapid consecutive navigations', async () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);

      const router = createMyTraceLightMemoryRouter(
        [
          {
            children: [
              { path: '/a', element: <div>A</div> },
              { path: '/b', element: <div>B</div> },
              { path: '/c', element: <div>C</div> },
            ],
          },
        ],
        { initialEntries: ['/a'] },
      );

      render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      await act(async () => {
        router.navigate('/b');
        router.navigate('/c');
        await waitFor(() => expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(2));
      });

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(2);

      const calls = mockStartBrowserTracingNavigationSpan.mock.calls;
      expect(calls[0]![1].name).toBe('/b');
      expect(calls[1]![1].name).toBe('/c');
    });

    it('should create separate spans for same route with different params', async () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);

      const router = createMyTraceLightMemoryRouter(
        [
          {
            children: [{ path: '/user/:id', element: <div>User</div> }],
          },
        ],
        { initialEntries: ['/user/1'] },
      );

      render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      await act(async () => {
        router.navigate('/user/2');
      });

      await waitFor(() => {
        expect(router.state.navigation.state).toBe('idle');
        expect(router.state.location.pathname).toBe('/user/2');
      });
      await waitFor(() => expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1));

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledWith(expect.any(BrowserClient), {
        name: '/user/:id',
        attributes: {
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
          [URL_TEMPLATE]: '/user/:id',
          [MYTRACELIGHT_OP]: 'navigation',
          [MYTRACELIGHT_ORIGIN]: 'auto.navigation.react.reactrouter_v6',
        },
      });

      await act(async () => {
        router.navigate('/user/3');
      });

      await waitFor(() => {
        expect(router.state.navigation.state).toBe('idle');
        expect(router.state.location.pathname).toBe('/user/3');
      });
      await waitFor(() => expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(2));

      // Should create 2 spans - different concrete paths are different user actions
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(2);
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenNthCalledWith(2, expect.any(BrowserClient), {
        name: '/user/:id',
        attributes: {
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
          [URL_TEMPLATE]: '/user/:id',
          [MYTRACELIGHT_OP]: 'navigation',
          [MYTRACELIGHT_ORIGIN]: 'auto.navigation.react.reactrouter_v6',
        },
      });
    });

    it('should handle mixed cross-usage and consecutive navigations correctly', async () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);
      const mytracelightUseRoutes = wrapUseRoutesV6(useRoutes);

      const UsersRoute: React.FC = () => mytracelightUseRoutes([{ path: '/', element: <div>Users</div> }]);

      const SettingsRoute: React.FC = () => mytracelightUseRoutes([{ path: '/', element: <div>Settings</div> }]);

      const router = createMyTraceLightMemoryRouter(
        [
          {
            children: [
              { path: '/users/*', element: <UsersRoute /> },
              { path: '/settings/*', element: <SettingsRoute /> },
            ],
          },
        ],
        { initialEntries: ['/users'] },
      );

      render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      expect(mockStartBrowserTracingNavigationSpan).not.toHaveBeenCalled();

      await act(async () => {
        router.navigate('/settings');
        await waitFor(() => expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1));
      });

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
        name: '/settings/*',
        attributes: expect.objectContaining({
          [MYTRACELIGHT_OP]: 'navigation',
        }),
      });
    });

    it('should not create duplicate spans for cross-usage on same route', async () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);
      const mytracelightUseRoutes = wrapUseRoutesV6(useRoutes);

      const NestedRoute: React.FC = () => mytracelightUseRoutes([{ path: '/', element: <div>Details</div> }]);

      const router = createMyTraceLightMemoryRouter(
        [
          {
            children: [{ path: '/details/*', element: <NestedRoute /> }],
          },
        ],
        { initialEntries: ['/home'] },
      );

      render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>,
      );

      await act(async () => {
        router.navigate('/details');
        await waitFor(() => expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalled());
      });

      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledWith(expect.any(BrowserClient), {
        name: '/details/*',
        attributes: expect.objectContaining({
          [MYTRACELIGHT_OP]: 'navigation',
        }),
      });
    });
  });

  describe('nested route matching', () => {
    it('should name navigations after the route the router renders, not a nested route matched on its own', async () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const createMyTraceLightMemoryRouter = wrapCreateMemoryRouterV6(createMemoryRouter);

      const router = createMyTraceLightMemoryRouter([
        {
          path: '/',
          element: <Outlet />,
          children: [
            { path: ':orgId', element: <div>Org</div> },
            {
              path: 'settings',
              element: <Outlet />,
              children: [{ path: 'account', element: <div>Account settings</div> }],
            },
          ],
        },
      ]);

      render(<RouterProvider router={router} />);

      await act(async () => {
        router.navigate('/account');
      });

      await waitFor(() => expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1));

      expect(router.state.matches.map(match => match.route.path)).toEqual(['/', ':orgId']);
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
        name: '/:orgId',
        attributes: {
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
          [URL_TEMPLATE]: '/:orgId',
          [MYTRACELIGHT_OP]: 'navigation',
          [MYTRACELIGHT_ORIGIN]: 'auto.navigation.react.reactrouter_v6',
        },
      });
    });
  });
});
