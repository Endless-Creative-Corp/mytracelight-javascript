import * as MyTraceLightNode from '@mytracelight/node';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpIntegration as svelteKitHttpIntegration } from '../../../src/server/integrations/http';

describe('httpIntegration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls the original httpIntegration with incoming request span recording disabled', () => {
    const mytracelightNodeHttpIntegration = vi.spyOn(MyTraceLightNode, 'httpIntegration');
    svelteKitHttpIntegration({ breadcrumbs: false });

    expect(mytracelightNodeHttpIntegration).toHaveBeenCalledTimes(1);
    expect(mytracelightNodeHttpIntegration).toHaveBeenCalledWith({
      breadcrumbs: false, // leaves other options untouched
      disableIncomingRequestSpans: true,
    });
  });

  it('allows users to override incoming request span recording', () => {
    const mytracelightNodeHttpIntegration = vi.spyOn(MyTraceLightNode, 'httpIntegration');
    svelteKitHttpIntegration({ breadcrumbs: false, disableIncomingRequestSpans: false });

    expect(mytracelightNodeHttpIntegration).toHaveBeenCalledTimes(1);
    expect(mytracelightNodeHttpIntegration).toHaveBeenCalledWith({
      breadcrumbs: false,
      disableIncomingRequestSpans: false,
    });
  });
});
