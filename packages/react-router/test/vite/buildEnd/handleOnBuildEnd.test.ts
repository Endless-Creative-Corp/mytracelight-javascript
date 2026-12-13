import { rm } from 'node:fs/promises';
import type * as path from 'node:path';
import { createMyTraceLightSDK, globFiles } from '@mytracelight/bundler-plugins/core';
import type { ResolvedConfig } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mytracelightOnBuildEnd } from '../../../src/vite/buildEnd/handleOnBuildEnd';
import { SDK_ENABLED_SOURCE_MAPS_KEY } from '../../../src/vite/makeEnableSourceMapsPlugin';
import type { MyTraceLightReactRouterBuildOptions } from '../../../src/vite/types';

vi.mock('node:fs/promises', () => {
  const rm = vi.fn().mockResolvedValue(undefined);
  return { rm, default: { rm } };
});
vi.mock('@mytracelight/bundler-plugins/core', () => ({ globFiles: vi.fn(), createMyTraceLightSDK: vi.fn() }));

type TestConfig = ResolvedConfig & {
  mytracelightConfig: MyTraceLightReactRouterBuildOptions;
};

describe('mytracelightOnBuildEnd', () => {
  const mockMyTraceLightSdkInstance = {
    release: {
      create: vi.fn(),
    },
    sourcemap: {
      upload: vi.fn(),
      inject: vi.fn(),
    },
  };

  const defaultConfig = {
    buildManifest: undefined,
    reactRouterConfig: {
      appDirectory: '/app',
      basename: '/',
      buildDirectory: '/build',
      future: {
        unstable_optimizeDeps: false,
      },
      prerender: undefined,
      routes: {},
      serverBuildFile: 'server.js',
      serverModuleFormat: 'esm' as const,
      ssr: true,
    },
    viteConfig: {
      build: {
        sourcemap: true,
      },
      mytracelightConfig: {
        authToken: 'test-token',
        org: 'test-org',
        project: 'test-project',
        debug: false,
      },
    } as unknown as TestConfig,
  };

  const sdkEnabledConfig = {
    ...defaultConfig,
    viteConfig: {
      ...defaultConfig.viteConfig,
      build: { sourcemap: 'hidden' },
      [SDK_ENABLED_SOURCE_MAPS_KEY]: true,
    } as unknown as TestConfig,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockMyTraceLightSdkInstance.sourcemap.upload.mockReset();
    vi.mocked(createMyTraceLightSDK)
      .mockReset()
      .mockReturnValue(mockMyTraceLightSdkInstance as unknown as ReturnType<typeof createMyTraceLightSDK>);
    vi.mocked(globFiles).mockResolvedValue(['/build/file1.map', '/build/file2.map']);
    vi.mocked(rm).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('should create a new MyTraceLight release when release name is provided', async () => {
    const config = {
      ...defaultConfig,
      viteConfig: {
        ...defaultConfig.viteConfig,
        mytracelightConfig: {
          ...defaultConfig.viteConfig.mytracelightConfig,
          release: {
            name: 'v1.0.0',
          },
        },
      } as unknown as TestConfig,
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(mockMyTraceLightSdkInstance.release.create).toHaveBeenCalledWith({
      orgVersion: 'v1.0.0',
      project: 'test-project',
    });
  });

  it('resolves root-level BuildTimeOptionsBase options for release creation and source map upload', async () => {
    const config = {
      ...defaultConfig,
      viteConfig: {
        ...defaultConfig.viteConfig,
        mytracelightConfig: {
          org: 'my-org',
          project: 'my-project',
          authToken: 'my-token',
          release: { name: '1.2.3' },
          sourcemaps: {
            filesToDeleteAfterUpload: ['./build/custom/**/*.map'],
          },
        },
      } as unknown as TestConfig,
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(createMyTraceLightSDK).toHaveBeenCalledWith({
      token: 'my-token',
      org: 'my-org',
      project: 'my-project',
      url: undefined,
      headers: undefined,
    });
    expect(mockMyTraceLightSdkInstance.release.create).toHaveBeenCalledWith({ orgVersion: '1.2.3', project: 'my-project' });
    expect(mockMyTraceLightSdkInstance.sourcemap.upload).toHaveBeenCalledWith({
      directory: '/build',
      release: '1.2.3',
    });
    expect(globFiles).toHaveBeenCalledWith(['./build/custom/**/*.map']);
  });

  it('should upload source maps when enabled', async () => {
    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(defaultConfig);

    expect(mockMyTraceLightSdkInstance.sourcemap.upload).toHaveBeenCalledTimes(1);
    expect(mockMyTraceLightSdkInstance.sourcemap.upload).toHaveBeenCalledWith({
      directory: '/build',
      release: 'undefined',
    });
  });

  it('creates a release for both projects and uploads to each with one debug ID injection', async () => {
    const upload = vi.fn();
    vi.mocked(createMyTraceLightSDK).mockImplementation(options => {
      const clientUpload: ReturnType<typeof createMyTraceLightSDK>['sourcemap']['upload'] = params =>
        upload(options?.project, params);
      return {
        ...mockMyTraceLightSdkInstance,
        sourcemap: {
          ...mockMyTraceLightSdkInstance.sourcemap,
          upload: clientUpload,
        },
      } as unknown as ReturnType<typeof createMyTraceLightSDK>;
    });
    const mytracelightConfig: MyTraceLightReactRouterBuildOptions = {
      ...defaultConfig.viteConfig.mytracelightConfig,
      project: ['frontend', 'backend'],
      release: { name: 'v1.0.0' },
    };
    const config = {
      ...defaultConfig,
      viteConfig: { ...defaultConfig.viteConfig, mytracelightConfig },
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(mockMyTraceLightSdkInstance.release.create).toHaveBeenCalledExactlyOnceWith({
      orgVersion: 'v1.0.0',
      project: 'frontend,backend',
    });
    expect(mockMyTraceLightSdkInstance.sourcemap.inject).toHaveBeenCalledExactlyOnceWith({ directory: '/build' });
    expect(upload).toHaveBeenCalledTimes(2);
    expect(upload).toHaveBeenCalledWith('frontend', { directory: '/build', release: 'v1.0.0' });
    expect(upload).toHaveBeenCalledWith('backend', { directory: '/build', release: 'v1.0.0' });
  });

  it('should not upload or inject source maps when disabled via top-level sourcemaps.disable', async () => {
    const config = {
      ...defaultConfig,
      viteConfig: {
        ...defaultConfig.viteConfig,
        mytracelightConfig: {
          ...defaultConfig.viteConfig.mytracelightConfig,
          sourcemaps: { disable: true },
        },
      } as unknown as TestConfig,
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(mockMyTraceLightSdkInstance.sourcemap.inject).not.toHaveBeenCalled();
    expect(mockMyTraceLightSdkInstance.sourcemap.upload).not.toHaveBeenCalled();
    expect(globFiles).not.toHaveBeenCalled();
    expect(rm).not.toHaveBeenCalled();
  });

  // `'disable-upload'` means "inject debug IDs, but let me upload the maps myself", so
  // injection must still run and the maps must survive.
  it('should inject debug IDs but skip upload and deletion when disable is "disable-upload"', async () => {
    const config = {
      ...defaultConfig,
      viteConfig: {
        ...defaultConfig.viteConfig,
        mytracelightConfig: {
          ...defaultConfig.viteConfig.mytracelightConfig,
          sourcemaps: { disable: 'disable-upload' },
        },
      } as unknown as TestConfig,
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(mockMyTraceLightSdkInstance.sourcemap.inject).toHaveBeenCalledWith({ directory: '/build' });
    expect(mockMyTraceLightSdkInstance.sourcemap.upload).not.toHaveBeenCalled();
    expect(globFiles).not.toHaveBeenCalled();
  });

  function withMyTraceLightConfig(mytracelightConfig: MyTraceLightReactRouterBuildOptions, sourcemap: boolean | 'hidden' = true) {
    return {
      ...defaultConfig,
      viteConfig: {
        ...defaultConfig.viteConfig,
        build: { sourcemap },
        mytracelightConfig: { ...defaultConfig.viteConfig.mytracelightConfig, ...mytracelightConfig },
      } as unknown as TestConfig,
    };
  }

  it('does not create the release with `release.create: false`', async () => {
    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(withMyTraceLightConfig({ release: { name: 'v1.0.0', create: false } }));

    expect(mockMyTraceLightSdkInstance.release.create).not.toHaveBeenCalled();
  });

  it('injects debug IDs but skips upload and deletion with `upload: false`', async () => {
    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(withMyTraceLightConfig({ sourcemaps: { upload: false } }));

    expect(mockMyTraceLightSdkInstance.sourcemap.inject).toHaveBeenCalledWith({ directory: '/build' });
    expect(mockMyTraceLightSdkInstance.sourcemap.upload).not.toHaveBeenCalled();
    expect(globFiles).not.toHaveBeenCalled();
  });

  it.each([{ injectDebugIds: false }, { injectDebugIds: false, upload: true }])(
    'does not inject, upload or delete with %j',
    async sourcemaps => {
      // @ts-expect-error - mocking the React config
      await mytracelightOnBuildEnd(withMyTraceLightConfig({ sourcemaps }));

      expect(mockMyTraceLightSdkInstance.sourcemap.inject).not.toHaveBeenCalled();
      expect(mockMyTraceLightSdkInstance.sourcemap.upload).not.toHaveBeenCalled();
      expect(globFiles).not.toHaveBeenCalled();
    },
  );

  it('ignores `sourcemaps.disable` when a new option is set', async () => {
    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(withMyTraceLightConfig({ sourcemaps: { upload: true, disable: true } }));

    expect(mockMyTraceLightSdkInstance.sourcemap.inject).toHaveBeenCalledTimes(1);
    expect(mockMyTraceLightSdkInstance.sourcemap.upload).toHaveBeenCalledTimes(1);
  });

  it('uploads and keeps the source maps with `delete: false`', async () => {
    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(withMyTraceLightConfig({ sourcemaps: { delete: false } }));

    expect(mockMyTraceLightSdkInstance.sourcemap.upload).toHaveBeenCalledTimes(1);
    expect(globFiles).not.toHaveBeenCalled();
    expect(rm).not.toHaveBeenCalled();
  });

  it('still deletes the files of a user glob with `delete: false`', async () => {
    await mytracelightOnBuildEnd(
      // @ts-expect-error - mocking the React config
      withMyTraceLightConfig({ sourcemaps: { delete: false, filesToDeleteAfterUpload: '/custom/**/*.txt' } }),
    );

    expect(globFiles).toHaveBeenCalledWith('/custom/**/*.txt');
  });

  it.each([{ delete: true }, { delete: true, upload: false }, { delete: true, injectDebugIds: false }])(
    'deletes the source maps in the build directory with %j',
    async sourcemaps => {
      // @ts-expect-error - mocking the React config
      await mytracelightOnBuildEnd(withMyTraceLightConfig({ sourcemaps }));

      expect(globFiles).toHaveBeenCalledWith(['/build/**/*.map']);
      expect(rm).toHaveBeenCalledWith('/build/file1.map', { force: true });
    },
  );

  it('adds the user glob to the default with `delete: true`', async () => {
    await mytracelightOnBuildEnd(
      // @ts-expect-error - mocking the React config
      withMyTraceLightConfig({ sourcemaps: { delete: true, filesToDeleteAfterUpload: ['/custom/**/*.txt'] } }),
    );

    expect(globFiles).toHaveBeenCalledWith(['/build/**/*.map', '/custom/**/*.txt']);
  });

  it('deletes the source maps with `delete: true` after a failed upload', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockMyTraceLightSdkInstance.sourcemap.upload.mockRejectedValue(new Error('upload failed'));

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(withMyTraceLightConfig({ sourcemaps: { delete: true } }));

    expect(globFiles).toHaveBeenCalledWith(['/build/**/*.map']);
  });

  it('deletes the source maps the SDK turned on by default', async () => {
    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(sdkEnabledConfig);

    expect(globFiles).toHaveBeenCalledWith(['/build/**/*.map']);
    expect(rm).toHaveBeenCalledWith('/build/file1.map', { force: true });
    expect(rm).toHaveBeenCalledWith('/build/file2.map', { force: true });
  });

  it('keeps the source maps the user turned on by default', async () => {
    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(defaultConfig);

    expect(mockMyTraceLightSdkInstance.sourcemap.upload).toHaveBeenCalledTimes(1);
    expect(globFiles).not.toHaveBeenCalled();
    expect(rm).not.toHaveBeenCalled();
  });

  it('builds the default deletion pattern with forward slashes on Windows', async () => {
    vi.doMock('node:path', async importOriginal => ({
      ...(await importOriginal<typeof path>()),
      sep: '\\',
    }));
    const { mytracelightOnBuildEnd: mytracelightOnBuildEndWin32 } = await import('../../../src/vite/buildEnd/handleOnBuildEnd');
    const { globFiles: globFilesWin32 } = await import('@mytracelight/bundler-plugins/core');
    vi.mocked(globFilesWin32).mockResolvedValue([]);

    const config = {
      ...sdkEnabledConfig,
      reactRouterConfig: { ...defaultConfig.reactRouterConfig, buildDirectory: 'C:\\app\\build' },
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEndWin32(config);

    expect(globFilesWin32).toHaveBeenCalledWith(['C:/app/build/**/*.map']);
    vi.doUnmock('node:path');
  });

  it('should delete custom files after upload when specified', async () => {
    const config = {
      ...defaultConfig,
      viteConfig: {
        ...defaultConfig.viteConfig,
        mytracelightConfig: {
          ...defaultConfig.viteConfig.mytracelightConfig,
          sourcemaps: {
            filesToDeleteAfterUpload: '/custom/**/*.map',
          },
        },
      } as unknown as TestConfig,
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(globFiles).toHaveBeenCalledWith('/custom/**/*.map');
  });

  it('should handle errors during release creation gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockMyTraceLightSdkInstance.release.create.mockRejectedValueOnce(new Error('Release creation failed'));

    const config = {
      ...defaultConfig,
      viteConfig: {
        ...defaultConfig.viteConfig,
        mytracelightConfig: {
          ...defaultConfig.viteConfig.mytracelightConfig,
          release: {
            name: 'v1.0.0',
          },
        },
      } as unknown as TestConfig,
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(consoleSpy).toHaveBeenCalledWith('[MyTraceLight] Could not create release', expect.any(Error));
    consoleSpy.mockRestore();
  });

  it('should handle errors during debug ID injection gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockMyTraceLightSdkInstance.sourcemap.inject.mockRejectedValueOnce(new Error('Injection failed'));

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(defaultConfig);
    expect(mockMyTraceLightSdkInstance.sourcemap.inject).toHaveBeenCalledTimes(1);
    expect(mockMyTraceLightSdkInstance.sourcemap.inject).toHaveBeenCalledWith({ directory: '/build' });

    expect(consoleSpy).toHaveBeenCalledWith('[MyTraceLight] Could not inject debug ids', expect.any(Error));
    consoleSpy.mockRestore();
  });

  it('logs a failed project upload and still runs cleanup', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const uploadError = new Error('Backend upload failed');
    mockMyTraceLightSdkInstance.sourcemap.upload.mockResolvedValueOnce(undefined).mockRejectedValueOnce(uploadError);
    const mytracelightConfig: MyTraceLightReactRouterBuildOptions = {
      ...defaultConfig.viteConfig.mytracelightConfig,
      project: ['frontend', 'backend'],
    };
    const config = {
      ...sdkEnabledConfig,
      viteConfig: { ...sdkEnabledConfig.viteConfig, mytracelightConfig },
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(mockMyTraceLightSdkInstance.sourcemap.upload).toHaveBeenCalledTimes(2);
    expect(consoleSpy).toHaveBeenCalledWith('[MyTraceLight] Could not upload sourcemaps', uploadError);
    expect(rm).toHaveBeenCalledTimes(2);
  });

  it('should log debug information when debug is enabled', async () => {
    const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

    const config = {
      ...sdkEnabledConfig,
      viteConfig: {
        ...sdkEnabledConfig.viteConfig,
        mytracelightConfig: {
          ...defaultConfig.viteConfig.mytracelightConfig,
          debug: true,
        },
      } as unknown as TestConfig,
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('[MyTraceLight] Deleting the generated source maps after the upload: '),
    );
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Deleting asset after upload:'));
    expect(mockMyTraceLightSdkInstance.sourcemap.inject).toHaveBeenCalledWith({ directory: '/build' });

    consoleSpy.mockRestore();
  });

  it('should pass top-level mytracelightUrl and headers to createMyTraceLightSDK', async () => {
    const config = {
      ...defaultConfig,
      viteConfig: {
        ...defaultConfig.viteConfig,
        mytracelightConfig: {
          ...defaultConfig.viteConfig.mytracelightConfig,
          mytracelightUrl: 'https://custom-instance.ejemplo.es',
          headers: {
            'X-Custom-Header': 'test-value',
          },
        },
      } as unknown as TestConfig,
    };

    // @ts-expect-error - mocking the React config
    await mytracelightOnBuildEnd(config);

    expect(createMyTraceLightSDK).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://custom-instance.ejemplo.es',
        headers: { 'X-Custom-Header': 'test-value' },
      }),
    );
  });
});
