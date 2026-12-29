/**
 * @vitest-environment jsdom
 *
 * Tests for the `@mytracelight/react/react-router` entry point, which pulls the required React Router hooks
 * directly from `react` / `react-router` so `reactRouterBrowserTracingIntegration()` can be used
 * without passing them in.
 */
import { createTransport, getCurrentScope, setCurrentClient } from '@mytracelight/core';
import {
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  URL_TEMPLATE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { fireEvent, render } from '@testing-library/react';
import * as React from 'react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserClient } from '../src';
import { allRoutes } from '../src/reactrouter-compat-utils/instrumentation';
import { reactRouterBrowserTracingIntegration, wrapReactRouterRouting } from '../src/react-router';

const mockStartBrowserTracingPageLoadSpan = vi.fn();
const mockStartBrowserTracingNavigationSpan = vi.fn();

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

function createMockBrowserClient(): BrowserClient {
  return new BrowserClient({
    integrations: [],
    tracesSampleRate: 1,
    transport: () => createTransport({ recordDroppedEvent: () => undefined }, _ => Promise.resolve({})),
    stackParser: () => [],
  });
}

describe('@mytracelight/react/react-router', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentScope().setClient(undefined);
    allRoutes.clear();
  });

  it('reactRouterBrowserTracingIntegration() instruments a pageload without passing router hooks', () => {
    const client = createMockBrowserClient();
    setCurrentClient(client);

    // No arguments - the hooks are pulled from `react` / `react-router` by the entry point.
    client.addIntegration(reactRouterBrowserTracingIntegration());

    const MyTraceLightRoutes = wrapReactRouterRouting(Routes);

    render(
      <MemoryRouter initialEntries={['/about']}>
        <MyTraceLightRoutes>
          <Route path="/" element={<div>Home</div>} />
          <Route path="/about" element={<div>About</div>} />
        </MyTraceLightRoutes>
      </MemoryRouter>,
    );

    expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
    expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
      name: 'Pageload',
      attributes: {
        [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url',
        [MYTRACELIGHT_OP]: 'pageload',
        // version-agnostic origin (no `_v6`/`_v7` suffix)
        [MYTRACELIGHT_ORIGIN]: 'auto.pageload.react.reactrouter',
      },
    });
    expect(getCurrentScope().getScopeData().transactionName).toEqual('/about');
  });

  it.each([
    ['/clubs/%ED%95%9C%EA%B8%80', 'non-ASCII, what a browser holds for `/clubs/한글`'],
    ['/clubs/%2541', 'still looks percent-encoded after decoding (`%41`)'],
    ['/clubs/100%25', 'not valid percent-encoding after decoding (`100%`)'],
  ])('parameterizes a pageload whose pathname has a percent-encoded parameter (%s: %s)', pathname => {
    const client = createMockBrowserClient();
    setCurrentClient(client);

    client.addIntegration(reactRouterBrowserTracingIntegration());

    const MyTraceLightRoutes = wrapReactRouterRouting(Routes);

    render(
      <MemoryRouter initialEntries={[pathname]}>
        <MyTraceLightRoutes>
          <Route path="/" element={<div>Home</div>} />
          <Route path="/clubs/:clubId" element={<div>Club</div>} />
        </MyTraceLightRoutes>
      </MemoryRouter>,
    );

    expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
    expect(getCurrentScope().getScopeData().transactionName).toEqual('/clubs/:clubId');
  });

  it('parameterizes a navigation whose pathname has a percent-encoded parameter', () => {
    const client = createMockBrowserClient();
    setCurrentClient(client);

    client.addIntegration(reactRouterBrowserTracingIntegration());

    const MyTraceLightRoutes = wrapReactRouterRouting(Routes);

    function Home(): React.ReactElement {
      const navigate = useNavigate();
      return (
        <button type="button" onClick={() => navigate('/clubs/%ED%95%9C%EA%B8%80')}>
          to club
        </button>
      );
    }

    const { getByText } = render(
      <MemoryRouter initialEntries={['/']}>
        <MyTraceLightRoutes>
          <Route path="/" element={<Home />} />
          <Route path="/clubs/:clubId" element={<div>Club</div>} />
        </MyTraceLightRoutes>
      </MemoryRouter>,
    );

    fireEvent.click(getByText('to club'));

    expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
    expect(mockStartBrowserTracingNavigationSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
      name: '/clubs/:clubId',
      attributes: {
        [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
        [URL_TEMPLATE]: '/clubs/:clubId',
        [MYTRACELIGHT_OP]: 'navigation',
        [MYTRACELIGHT_ORIGIN]: 'auto.navigation.react.reactrouter',
      },
    });
  });

  it('reactRouterBrowserTracingIntegration() instruments a navigation without passing router hooks', () => {
    const client = createMockBrowserClient();
    setCurrentClient(client);

    client.addIntegration(reactRouterBrowserTracingIntegration());

    const MyTraceLightRoutes = wrapReactRouterRouting(Routes);

    function Home(): React.ReactElement {
      const navigate = useNavigate();
      return (
        <button type="button" onClick={() => navigate('/about')}>
          to about
        </button>
      );
    }

    const { getByText } = render(
      <MemoryRouter initialEntries={['/']}>
        <MyTraceLightRoutes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<div>About</div>} />
        </MyTraceLightRoutes>
      </MemoryRouter>,
    );

    fireEvent.click(getByText('to about'));

    expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
    expect(mockStartBrowserTracingNavigationSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
      name: '/about',
      attributes: {
        [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
        [URL_TEMPLATE]: '/about',
        [MYTRACELIGHT_OP]: 'navigation',
        [MYTRACELIGHT_ORIGIN]: 'auto.navigation.react.reactrouter',
      },
    });
  });

  it('forwards options, e.g. `instrumentPageLoad: false`', () => {
    const client = createMockBrowserClient();
    setCurrentClient(client);

    client.addIntegration(reactRouterBrowserTracingIntegration({ instrumentPageLoad: false }));

    const MyTraceLightRoutes = wrapReactRouterRouting(Routes);

    render(
      <MemoryRouter initialEntries={['/']}>
        <MyTraceLightRoutes>
          <Route path="/" element={<div>Home</div>} />
        </MyTraceLightRoutes>
      </MemoryRouter>,
    );

    expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(0);
  });

  it('renders uninstrumented (no spans, no crash) when the integration is not set up', () => {
    // No client / integration - the wrapper has no client config to read, so it must fall back to
    // rendering the plain routes without instrumenting.
    const MyTraceLightRoutes = wrapReactRouterRouting(Routes);

    const { getByText } = render(
      <MemoryRouter initialEntries={['/']}>
        <MyTraceLightRoutes>
          <Route path="/" element={<div>Home</div>} />
        </MyTraceLightRoutes>
      </MemoryRouter>,
    );

    expect(getByText('Home')).toBeDefined();
    expect(mockStartBrowserTracingPageLoadSpan).not.toHaveBeenCalled();
    expect(mockStartBrowserTracingNavigationSpan).not.toHaveBeenCalled();
  });
});
