import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { setUpBuildTimeVariables } from '../../../src/config/withMyTraceLightConfig/buildTime';

const tmpDirs: string[] = [];

function makeProject(files: string[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mytracelight-nextjs-build-time-'));
  tmpDirs.push(dir);
  for (const file of files) {
    const absolute = path.join(dir, file);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, '');
  }
  return dir;
}

afterEach(() => {
  for (const dir of tmpDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('setUpBuildTimeVariables', () => {
  describe('_mytracelightHasPagesRouter', () => {
    it('is set to "false" for a project that only has App Router pages', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx', 'pages/api/hello.ts']));

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _mytracelightHasPagesRouter: 'false' }) });
    });

    it('is left unset for a project with Pages Router pages', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx', 'pages/index.tsx']));

      expect(nextConfig).toEqual({
        env: expect.not.objectContaining({ _mytracelightHasPagesRouter: expect.anything() }),
      });
    });

    it('is left unset when the project layout cannot be determined', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['package.json']));

      expect(nextConfig).toEqual({
        env: expect.not.objectContaining({ _mytracelightHasPagesRouter: expect.anything() }),
      });
    });

    it('does not override a value the user set themselves', () => {
      const nextConfig = { env: { _mytracelightHasPagesRouter: 'true' } };

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig.env._mytracelightHasPagesRouter).toBe('true');
    });
  });

  describe('_mytracelightTracing', () => {
    it('is set to "false" with `excludeTracing`', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(
        nextConfig,
        { bundleSizeOptimizations: { excludeTracing: true } },
        undefined,
        makeProject(['app/page.tsx']),
      );

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _mytracelightTracing: 'false' }) });
    });

    it('is set to "false" when the user defines `__MYTRACELIGHT_TRACING__` as `false` themselves', () => {
      const nextConfig = { compiler: { define: { __MYTRACELIGHT_TRACING__: false } } };

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual(
        expect.objectContaining({ env: expect.objectContaining({ _mytracelightTracing: 'false' }) }),
      );
    });

    it('is left unset by default', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ env: expect.not.objectContaining({ _mytracelightTracing: expect.anything() }) });
    });
  });

  describe('_mytracelightDeterministicPrerenders', () => {
    it('is set to "true" with `deterministicPrerenders`', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, { deterministicPrerenders: true }, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _mytracelightDeterministicPrerenders: 'true' }) });
    });

    it('is left unset by default', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({
        env: expect.not.objectContaining({ _mytracelightDeterministicPrerenders: expect.anything() }),
      });
    });
  });

  describe('_mytracelightRelease', () => {
    it('is set by default', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, 'my-release', makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _mytracelightRelease: 'my-release' }) });
    });

    it('is left out of the client bundles with `release.inject: false`', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, { release: { inject: false } }, 'my-release', makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ env: expect.not.objectContaining({ _mytracelightRelease: expect.anything() }) });
    });

    it('is set for a static export even with `release.inject: false`', () => {
      const nextConfig = { output: 'export' };

      setUpBuildTimeVariables(nextConfig, { release: { inject: false } }, 'my-release', makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({
        output: 'export',
        env: expect.objectContaining({ _mytracelightRelease: 'my-release' }),
      });
    });
  });

  describe('tunnel route', () => {
    it('adds the tunnel path with the base path', () => {
      const nextConfig = { basePath: '/docs' };

      setUpBuildTimeVariables(nextConfig, { tunnelRoute: '/monitoring' }, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({
        basePath: '/docs',
        env: expect.objectContaining({
          _mytracelightTunnelRoute: '/docs/monitoring',
        }),
      });
    });
  });
});

describe('_mytracelightCacheComponents', () => {
  it('is set when the Next.js config enables cacheComponents', () => {
    const config: NextConfigObject = { cacheComponents: true };
    setUpBuildTimeVariables(config, {}, undefined);
    expect(config.env?._mytracelightCacheComponents).toBe('true');
  });

  it('is left unset otherwise', () => {
    const config: NextConfigObject = {};
    setUpBuildTimeVariables(config, {}, undefined);
    expect(config.env?._mytracelightCacheComponents).toBeUndefined();
  });
});
