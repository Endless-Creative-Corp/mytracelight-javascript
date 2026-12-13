import { describe, expect, it } from 'vitest';
import { withMyTraceLightConfig } from '../src/config';
import { componentTrackingPreprocessor, FIRST_PASS_COMPONENT_TRACKING_PREPROC_ID } from '../src/preprocessors';
import type { MyTraceLightPreprocessorGroup, MyTraceLightSvelteConfigOptions, SvelteConfig } from '../src/types';

describe('withMyTraceLightConfig', () => {
  it.each([
    [
      'no preprocessors specified',
      {
        compilerOptions: {
          enableSourcemap: true,
        },
      },
    ],
    [
      'a single preprocessor specified',
      {
        compilerOptions: {
          enableSourcemap: true,
        },
        preprocess: {},
      },
    ],
    [
      'an array of preprocessors specified',
      {
        compilerOptions: {
          enableSourcemap: true,
        },
        preprocess: [{}, {}, {}],
      },
    ],
  ])('adds our preprocessors by default to the provided svelte config with %s', (_, originalConfig: SvelteConfig) => {
    const wrappedConfig = withMyTraceLightConfig(originalConfig);
    const originalPreprocs = originalConfig.preprocess;
    const originalNumberOfPreprocs = originalPreprocs
      ? Array.isArray(originalPreprocs)
        ? originalPreprocs.length
        : 1
      : 0;

    expect(Array.isArray(wrappedConfig.preprocess)).toBe(true);
    expect(wrappedConfig).toEqual({ ...originalConfig, preprocess: expect.any(Array) });
    expect(wrappedConfig.preprocess).toHaveLength(originalNumberOfPreprocs + 1);
    expect((wrappedConfig.preprocess as MyTraceLightPreprocessorGroup[])[0]?.mytracelightId).toEqual(
      FIRST_PASS_COMPONENT_TRACKING_PREPROC_ID,
    );
  });

  it("doesn't add MyTraceLight preprocessors that were already added by the users", () => {
    const mytracelightPreproc = componentTrackingPreprocessor();
    const originalConfig = {
      compilerOptions: {
        enableSourcemap: true,
      },
      preprocess: mytracelightPreproc,
    };

    const wrappedConfig = withMyTraceLightConfig(originalConfig);

    expect(wrappedConfig).toEqual({ ...originalConfig });
  });

  it('handles multiple wraps correctly by only adding our preprocessors once', () => {
    const originalConfig = {
      compilerOptions: {
        enableSourcemap: true,
      },
    };

    const wrappedConfig = withMyTraceLightConfig(withMyTraceLightConfig(withMyTraceLightConfig(originalConfig)));

    expect(wrappedConfig).toEqual({ ...originalConfig, preprocess: expect.any(Array) });
    expect(wrappedConfig.preprocess).toHaveLength(1);
  });

  it("doesn't add component tracking preprocessors if the feature is deactivated", () => {
    const originalConfig = {
      compilerOptions: {
        enableSourcemap: true,
      },
      preprocess: [{}],
    };

    const mytracelightOptions: MyTraceLightSvelteConfigOptions = { componentTracking: { trackComponents: false } };
    const wrappedConfig = withMyTraceLightConfig(originalConfig, mytracelightOptions);

    expect(wrappedConfig).toEqual(originalConfig);
  });
});
