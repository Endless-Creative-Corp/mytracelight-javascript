import { mytracelightVitePlugin } from '@mytracelight/bundler-plugins/vite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCustomMyTraceLightVitePlugins } from '../../src/vite/makeCustomMyTraceLightVitePlugins';

vi.mock('@mytracelight/bundler-plugins/vite', () => ({
  mytracelightVitePlugin: vi.fn().mockReturnValue([{ name: 'mytracelight-vite-plugin' }]),
}));

describe('makeCustomMyTraceLightVitePlugins', () => {
  beforeEach(() => {
    // Without this, `toHaveBeenCalledWith` can match a call made by an earlier test,
    // so assertions pass against stale arguments instead of their own.
    vi.clearAllMocks();
  });

  // The release reaches the server build and the browser through `makeClientReleasePlugin`, so it stays out of the
  // content-hashed chunks.
  it('should pass release configuration to mytracelightVitePlugin with injection turned off', async () => {
    await makeCustomMyTraceLightVitePlugins({ release: { name: 'test-release', inject: true } });

    expect(mytracelightVitePlugin).toHaveBeenCalledTimes(1);
    expect(mytracelightVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        release: {
          name: 'test-release',
          inject: false,
        },
      }),
    );
  });

  it('should pass applicationKey to mytracelightVitePlugin', async () => {
    await makeCustomMyTraceLightVitePlugins({
      applicationKey: 'my-app-key',
    });

    expect(mytracelightVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        applicationKey: 'my-app-key',
      }),
    );
  });

  it('should return all plugins from mytracelightVitePlugin', async () => {
    const plugins = await makeCustomMyTraceLightVitePlugins({});
    expect(plugins).toHaveLength(1);
    expect(plugins?.[0]?.name).toBe('mytracelight-vite-plugin');
  });

  // React Router hashes the client files for Subresource Integrity before `mytracelightOnBuildEnd` runs,
  // so the plugin injects the debug IDs during the build.
  it('should inject debug IDs without uploading by default', async () => {
    await makeCustomMyTraceLightVitePlugins({});

    expect(mytracelightVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        sourcemaps: expect.objectContaining({
          upload: false,
          injectDebugIds: true,
        }),
      }),
    );
  });

  it.each([[{ injectDebugIds: false }], [{ disable: true }]])(
    'should not inject debug IDs when the user turns injection off (%j)',
    async sourcemaps => {
      await makeCustomMyTraceLightVitePlugins({ sourcemaps });

      expect(mytracelightVitePlugin).toHaveBeenCalledWith(
        expect.objectContaining({
          sourcemaps: expect.objectContaining({ injectDebugIds: false }),
        }),
      );
    },
  );

  // `makeEnableSourceMapsPlugin` turns the maps on and `mytracelightOnBuildEnd` uploads and deletes them.
  // The plugin must not turn maps on that the SDK left off, nor delete them before the upload.
  // No user option may change this.
  it('should never upload or manage the source maps in the plugin whatever the user configures', async () => {
    await makeCustomMyTraceLightVitePlugins({
      sourcemaps: {
        disable: false,
        upload: true,
        injectDebugIds: true,
        delete: true,
        assets: ['dist/**'],
        filesToDeleteAfterUpload: ['./build/**/*.map'],
      },
    });

    expect(mytracelightVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        sourcemaps: {
          upload: false,
          injectDebugIds: true,
          sdkDeleteSourceMaps: false,
          filesToDeleteAfterUpload: undefined,
        },
      }),
    );
  });

  // metaFramework identifies the SDK to MyTraceLight telemetry, so it stays pinned.
  it('should always report react-router as the metaFramework', async () => {
    await makeCustomMyTraceLightVitePlugins({ org: 'my-org' });

    expect(mytracelightVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        _metaOptions: {
          telemetry: {
            metaFramework: 'react-router',
          },
        },
      }),
    );
  });

  it('should pass reactComponentAnnotation through to mytracelightVitePlugin', async () => {
    await makeCustomMyTraceLightVitePlugins({
      reactComponentAnnotation: { enabled: true, ignoredComponents: ['MyComponent'] },
    });

    expect(mytracelightVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        reactComponentAnnotation: { enabled: true, ignoredComponents: ['MyComponent'] },
      }),
    );
  });

  it('should pass moduleMetadata through to mytracelightVitePlugin', async () => {
    await makeCustomMyTraceLightVitePlugins({ moduleMetadata: { team: 'sdk' } });

    expect(mytracelightVitePlugin).toHaveBeenCalledWith(expect.objectContaining({ moduleMetadata: { team: 'sdk' } }));
  });

  // Release creation runs in the plugin's `writeBundle`, so these have to reach the plugin too.
  it('should pass self-hosted and logging options through to mytracelightVitePlugin', async () => {
    const errorHandler = (): void => undefined;

    await makeCustomMyTraceLightVitePlugins({
      mytracelightUrl: 'https://my.mytracelight.my.id',
      headers: { 'X-My-Header': 'foo' },
      silent: true,
      errorHandler,
    });

    expect(mytracelightVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        // `mytracelightUrl` is spelled `url` on the plugin
        url: 'https://my.mytracelight.my.id',
        headers: { 'X-My-Header': 'foo' },
        silent: true,
        errorHandler,
      }),
    );
  });

  it('should warn when the removed `unstable_mytracelightVitePluginOptions` is still set', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    // @ts-expect-error - not an option, but JS configs get no type checking
    await makeCustomMyTraceLightVitePlugins({ unstable_mytracelightVitePluginOptions: { org: 'other-org' } });

    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('unstable_mytracelightVitePluginOptions'));

    consoleWarnSpy.mockRestore();
  });

  // The Vite plugin gets none of the user's source map options, so it cannot warn itself.
  it('warns about conflicting source map options', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await makeCustomMyTraceLightVitePlugins({
      sourcemaps: { delete: false, filesToDeleteAfterUpload: ['build/**/*.map'] },
    });

    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining('`sourcemaps.filesToDeleteAfterUpload` still deletes the files'),
    );

    consoleWarnSpy.mockRestore();
  });
});
