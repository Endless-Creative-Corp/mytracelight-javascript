import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getDeleteSourceMapsOption,
  getSourceMapFeatureOptions,
  mergeFilesToDeleteAfterUpload,
  mytracelightEnablesSourceMaps,
  setSdkDeletesSourceMaps,
} from '../../src/config/sourceMapOptions';
import type { NextConfigObject, MyTraceLightBuildOptions } from '../../src/config/types';
import type { BundlerInfo } from '../../src/config/withMyTraceLightConfig/getFinalConfigObjectBundlerUtils';
import { maybeEnableTurbopackSourcemaps } from '../../src/config/withMyTraceLightConfig/getFinalConfigObjectBundlerUtils';

const TURBOPACK_SUPPORTED: BundlerInfo = { isTurbopack: true, isWebpack: false, isTurbopackSupported: true };
const CREDENTIALS = { authToken: 'token', org: 'org', project: 'project' };

beforeEach(() => {
  vi.stubEnv('MYTRACELIGHT_AUTH_TOKEN', '');
  vi.stubEnv('MYTRACELIGHT_ORG', '');
  vi.stubEnv('MYTRACELIGHT_PROJECT', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('mytracelightEnablesSourceMaps', () => {
  it.each([
    [undefined, true],
    [{ upload: false }, false],
    [{ injectDebugIds: false }, false],
    [{ upload: false, delete: false }, true],
    [{ upload: false, delete: true }, false],
    [{ injectDebugIds: false, delete: false }, false],
    [{ disable: true }, false],
    [{ disable: 'disable-upload' }, false],
    [{ disable: 'disable-upload', delete: false }, true],
    [{ disable: true, upload: true }, true],
  ] as const)('with %j it returns %s', (sourcemaps, expected) => {
    expect(mytracelightEnablesSourceMaps({ ...CREDENTIALS, sourcemaps }, true)).toBe(expected);
  });

  it.each([
    [undefined, false],
    [{ delete: false }, true],
  ] as const)('without upload credentials, with %j it returns %s', (sourcemaps, expected) => {
    expect(mytracelightEnablesSourceMaps({ sourcemaps }, true)).toBe(expected);
  });

  it.each([
    [undefined, false],
    [{ upload: true }, false],
    [{ delete: false }, true],
  ] as const)('without an upload step, with %j it returns %s', (sourcemaps, expected) => {
    expect(mytracelightEnablesSourceMaps({ ...CREDENTIALS, sourcemaps }, false)).toBe(expected);
  });
});

describe('getDeleteSourceMapsOption', () => {
  it.each([
    [undefined, undefined],
    [{ deleteSourcemapsAfterUpload: true }, true],
    [{ delete: false, deleteSourcemapsAfterUpload: true }, false],
    [{ delete: true, deleteSourcemapsAfterUpload: false }, true],
  ] as const)('with %j it returns %s', (sourcemaps, expected) => {
    expect(getDeleteSourceMapsOption({ sourcemaps })).toBe(expected);
  });

  it.each([
    [undefined, true],
    [{ deleteSourcemapsAfterUpload: false }, false],
    [{ delete: false }, false],
  ] as const)('after `setSdkDeletesSourceMaps`, with %j it returns %s', (sourcemaps, expected) => {
    const options: MyTraceLightBuildOptions = { sourcemaps };
    setSdkDeletesSourceMaps(options);

    expect(getDeleteSourceMapsOption(options)).toBe(expected);
    expect(options.sourcemaps).toEqual(sourcemaps);
  });

  it('reads the SDK default only for the options object it was set on', () => {
    setSdkDeletesSourceMaps({});

    expect(getDeleteSourceMapsOption({})).toBeUndefined();
  });
});

describe('getSourceMapFeatureOptions', () => {
  it.each([
    [undefined, {}],
    [{ disable: 'disable-upload' }, { disable: 'disable-upload' }],
    [{ upload: false }, { disable: undefined, upload: false }],
    [{ injectDebugIds: false }, { disable: undefined, injectDebugIds: false }],
    // The bundler plugin warns about this combination.
    [
      { disable: true, upload: true },
      { disable: true, upload: true },
    ],
  ] as const)('with %j it returns %j', (sourcemaps, expected) => {
    expect(getSourceMapFeatureOptions(sourcemaps, false)).toEqual(expected);
  });

  it.each([
    [{ upload: true, injectDebugIds: true }, true],
    [undefined, true],
    [{ injectDebugIds: false }, false],
    [{ disable: true }, false],
  ] as const)(
    'injects without uploading when the upload runs after the compile (%j, injectDebugIds: %s)',
    (sourcemaps, injectDebugIds) => {
      expect(getSourceMapFeatureOptions(sourcemaps, true)).toEqual({ upload: false, injectDebugIds });
    },
  );
});

describe('mergeFilesToDeleteAfterUpload', () => {
  it.each([
    [['default'], undefined, true, ['default']],
    [undefined, undefined, true, undefined],
    [['default'], 'user', true, ['user']],
    [['default'], ['user'], false, ['default', 'user']],
    [undefined, ['user'], false, ['user']],
  ] as const)('with the defaults %j and the user files %j', (defaults, userFiles, replace, expected) => {
    expect(
      mergeFilesToDeleteAfterUpload(defaults && [...defaults], userFiles && ([userFiles].flat() as string[]), replace),
    ).toEqual(expected);
  });
});

describe('maybeEnableTurbopackSourcemaps with the new source map options', () => {
  function run(sourcemaps: NonNullable<MyTraceLightBuildOptions['sourcemaps']>, nextConfig: NextConfigObject = {}) {
    const userMyTraceLightOptions: MyTraceLightBuildOptions = { ...CREDENTIALS, sourcemaps };
    maybeEnableTurbopackSourcemaps(nextConfig, userMyTraceLightOptions, TURBOPACK_SUPPORTED, true);
    return {
      nextConfig,
      sourcemaps: userMyTraceLightOptions.sourcemaps,
      deleteSourceMaps: getDeleteSourceMapsOption(userMyTraceLightOptions),
    };
  }

  it.each([{ upload: false }, { injectDebugIds: false }, { upload: false, delete: true }])(
    'turns no source maps on with %j',
    sourcemaps => {
      const result = run(sourcemaps);

      expect(result.nextConfig.productionBrowserSourceMaps).toBeUndefined();
      expect(result.sourcemaps).toEqual(sourcemaps);
    },
  );

  it.each([{ delete: false }, { upload: false, delete: false }, { delete: true }])(
    'turns source maps on and keeps the user-set `delete` with %j',
    sourcemaps => {
      const result = run(sourcemaps);

      expect(result.nextConfig.productionBrowserSourceMaps).toBe(true);
      expect(result.sourcemaps).toEqual(sourcemaps);
    },
  );

  it('defaults to deletion when it turns source maps on for `upload: true`', () => {
    const result = run({ upload: true });

    expect(result.nextConfig.productionBrowserSourceMaps).toBe(true);
    expect(result.sourcemaps).toEqual({ upload: true });
    expect(result.deleteSourceMaps).toBe(true);
  });

  it('turns no source maps on without upload credentials', () => {
    const nextConfig: NextConfigObject = {};
    maybeEnableTurbopackSourcemaps(nextConfig, { sourcemaps: {} }, TURBOPACK_SUPPORTED, true);

    expect(nextConfig.productionBrowserSourceMaps).toBeUndefined();
  });
});
