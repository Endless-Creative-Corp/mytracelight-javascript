import type { MemoryHistory } from '@solidjs/router';
import { createMemoryHistory, MemoryRouter, Route } from '@solidjs/router';
import { render } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { withMyTraceLightRouterRouting as withMyTraceLightClientRouterRouting } from '../../src/client/solidrouter';
import { withMyTraceLightRouterRouting as withMyTraceLightServerRouterRouting } from '../../src/server/solidrouter';

// solid router uses `window.scrollTo` when navigating
vi.spyOn(global, 'scrollTo').mockImplementation(() => {});

const renderRouter = (MyTraceLightRouter: typeof MemoryRouter, history: MemoryHistory) =>
  render(() => (
    <MyTraceLightRouter root={() => <div>Root</div>} history={history}>
      <Route path="/" component={() => <div>Home</div>} />
    </MyTraceLightRouter>
  ));

describe('withMyTraceLightRouterRouting', () => {
  it('should render the same output as on client', () => {
    const MyTraceLightClientRouter = withMyTraceLightClientRouterRouting(MemoryRouter);
    const MyTraceLightServerRouter = withMyTraceLightServerRouterRouting(MemoryRouter);

    const history = createMemoryHistory();
    history.set({ value: '/' });

    const { asFragment: asClientFragment } = renderRouter(MyTraceLightClientRouter, history);
    const { asFragment: asServerFragment } = renderRouter(MyTraceLightServerRouter, history);

    expect(asClientFragment()).toEqual(asServerFragment());
  });
});
