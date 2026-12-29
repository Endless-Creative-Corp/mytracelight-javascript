import * as fs from 'fs';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextConfigObject } from '../../../src/config/types';
import {
  findTunnelRouteHandlerFile,
  getTunnelRouteInjectedValues,
  setUpManagedTunnelVercelRoute,
} from '../../../src/config/withMyTraceLightConfig/tunnel';
import { makeProject, removeProjects } from './projectFixture';

const TUNNEL_REWRITE = {
  source: '/:path*',
  has: [{ type: 'header', key: 'content-type', value: 'application/x-mytracelight-envelope' }],
  destination: '/mytracelight-tunnel',
};

afterEach(() => {
  removeProjects();
});

describe('findTunnelRouteHandlerFile', () => {
  it.each([
    ['app/mytracelight-tunnel/route.ts', ['app/page.tsx', 'app/mytracelight-tunnel/route.ts']],
    ['src/app/mytracelight-tunnel/route.js', ['src/app/page.tsx', 'src/app/mytracelight-tunnel/route.js']],
  ])('finds %s', (expectedFile, files) => {
    expect(findTunnelRouteHandlerFile(undefined, makeProject(files))).toBe(expectedFile);
  });

  // Next.js finds `pages` and `app` separately, so a root `pages` does not hide `src/app`, only `src/pages`
  // Next.js 16 rejects this case at build time.
  // https://github.com/vercel/next.js/blob/7a7d48862287fd5caecd99da41149ecbddf37320/packages/next/src/lib/find-pages-dir.ts#L4-L13
  it('finds the file in `src/app` next to a root `pages` directory', () => {
    const projectDir = makeProject(['pages/index.tsx', 'src/app/mytracelight-tunnel/route.ts']);

    expect(findTunnelRouteHandlerFile(undefined, projectDir)).toBe('src/app/mytracelight-tunnel/route.ts');
  });

  it('ignores `src/app` when there is a root `app` directory', () => {
    const projectDir = makeProject(['app/page.tsx', 'src/app/mytracelight-tunnel/route.ts']);

    expect(findTunnelRouteHandlerFile(undefined, projectDir)).toBeUndefined();
  });

  it('finds the file only with a whole `pageExtensions` entry', () => {
    const projectDir = makeProject(['app/mytracelight-tunnel/route.ts', 'app/mytracelight-tunnel/route.page.ts']);

    expect(findTunnelRouteHandlerFile(['page.ts'], projectDir)).toBe('app/mytracelight-tunnel/route.page.ts');
  });

  it('does not find a file that does not match any `pageExtensions` entry', () => {
    const projectDir = makeProject(['app/mytracelight-tunnel/route.ts']);

    expect(findTunnelRouteHandlerFile(['mdx', 'tsx'], projectDir)).toBeUndefined();
  });

  it.each([
    ['a route group', ['app/(monitoring)/mytracelight-tunnel/route.ts']],
    ['a Pages Router project', ['pages/mytracelight-tunnel/route.ts']],
    ['a directory named like the route file', ['app/mytracelight-tunnel/route.ts/page.tsx']],
  ])('does not find the file in %s', (_description, files) => {
    expect(findTunnelRouteHandlerFile(undefined, makeProject(files))).toBeUndefined();
  });
});

describe('getTunnelRouteInjectedValues', () => {
  it('returns the fixed path with the basePath', () => {
    expect(getTunnelRouteInjectedValues({ basePath: '/docs' }, { tunnelRoute: '/monitoring' })).toEqual({
      _mytracelightTunnelRoute: '/docs/monitoring',
    });
  });

  it('returns `true` for the path derived from the DSN', () => {
    expect(getTunnelRouteInjectedValues({ basePath: '/docs' }, { tunnelRoute: true })).toEqual({
      _mytracelightTunnelRoute: 'true',
    });
  });

  it.each([
    ['`tunnelRoute` is not set', {}, {}],
    ['`tunnelRoute` is `false`', {}, { tunnelRoute: false }],
    ['`tunnelRoute` is an empty string', { basePath: '/docs' }, { tunnelRoute: '' }],
    ['the app is a static export', { output: 'export' }, { tunnelRoute: '/monitoring' }],
  ] as const)('returns no values when %s', (_description, nextConfig, mytracelightOptions) => {
    expect(getTunnelRouteInjectedValues(nextConfig, mytracelightOptions)).toEqual({});
  });
});

describe('setUpManagedTunnelVercelRoute', () => {
  const originalArgv = process.argv;

  beforeEach(() => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('VERCEL_ENV', 'production');
    process.argv = [...originalArgv.slice(0, 2), 'build'];
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    process.argv = originalArgv;
  });

  function hasRouteFile(projectDir: string): boolean {
    return fs.readdirSync(projectDir, { recursive: true }).some(entry => String(entry).includes('route'));
  }

  it('writes the tunnel route handler and rewrites envelope requests to it', async () => {
    const projectDir = makeProject(['app/page.tsx']);
    const nextConfig: NextConfigObject = {};

    setUpManagedTunnelVercelRoute(nextConfig, projectDir);

    expect(fs.readFileSync(path.join(projectDir, 'app/mytracelight-tunnel/route.js'), 'utf8')).toContain(
      "export { POST } from '@mytracelight/nextjs/tunnel';",
    );
    await expect(nextConfig.rewrites?.()).resolves.toEqual({ afterFiles: [TUNNEL_REWRITE] });
  });

  it.each([
    ['an App Router page', 'app/mytracelight-tunnel/page.tsx'],
    ['an App Router page in `src`', 'src/app/mytracelight-tunnel/page.tsx'],
    ['a Pages Router page', 'pages/mytracelight-tunnel.tsx'],
    ['a Pages Router index page', 'src/pages/mytracelight-tunnel/index.js'],
  ])('does nothing when the project has %s at the route path', (_description, file) => {
    const projectDir = makeProject([file]);
    const nextConfig: NextConfigObject = {};

    setUpManagedTunnelVercelRoute(nextConfig, projectDir);

    expect(hasRouteFile(projectDir)).toBe(false);
    expect(nextConfig.rewrites).toBeUndefined();
  });

  it.each([
    ['outside of Vercel', () => vi.stubEnv('VERCEL', '')],
    ['in a Vercel development build', () => vi.stubEnv('VERCEL_ENV', 'development')],
    ['outside of `next build`', () => (process.argv = [...originalArgv.slice(0, 2), 'dev'])],
  ])('does nothing %s', (_description, setUp) => {
    setUp();
    const projectDir = makeProject(['app/page.tsx']);
    const nextConfig: NextConfigObject = {};

    setUpManagedTunnelVercelRoute(nextConfig, projectDir);

    expect(hasRouteFile(projectDir)).toBe(false);
    expect(nextConfig.rewrites).toBeUndefined();
  });

  it('does nothing for a static export', () => {
    const projectDir = makeProject(['app/page.tsx']);
    const nextConfig: NextConfigObject = { output: 'export' };

    setUpManagedTunnelVercelRoute(nextConfig, projectDir);

    expect(hasRouteFile(projectDir)).toBe(false);
    expect(nextConfig.rewrites).toBeUndefined();
  });

  it('appends the rewrite to the user rewrites in array form', async () => {
    const userRewrite = { source: '/blog/:slug', destination: '/news/:slug' };
    const nextConfig: NextConfigObject = { rewrites: async () => [userRewrite] };

    setUpManagedTunnelVercelRoute(nextConfig, makeProject(['app/page.tsx']));

    await expect(nextConfig.rewrites?.()).resolves.toEqual({ afterFiles: [userRewrite, TUNNEL_REWRITE] });
  });

  it('appends the rewrite to the user `afterFiles` rewrites and keeps the other phases', async () => {
    const userAfterFilesRewrite = { source: '/old', destination: '/new' };
    const userFallbackRewrite = { source: '/:path*', destination: 'https://legacy.example.com/:path*' };
    const nextConfig: NextConfigObject = {
      rewrites: async () => ({ afterFiles: [userAfterFilesRewrite], fallback: [userFallbackRewrite] }),
    };

    setUpManagedTunnelVercelRoute(nextConfig, makeProject(['app/page.tsx']));

    await expect(nextConfig.rewrites?.()).resolves.toEqual({
      afterFiles: [userAfterFilesRewrite, TUNNEL_REWRITE],
      fallback: [userFallbackRewrite],
    });
  });

  it('keeps the tunnel route handler of the app', () => {
    const projectDir = makeProject(['app/page.tsx', 'app/mytracelight-tunnel/route.ts']);

    setUpManagedTunnelVercelRoute({}, projectDir);

    expect(fs.readFileSync(path.join(projectDir, 'app/mytracelight-tunnel/route.ts'), 'utf8')).toBe('');
    expect(fs.existsSync(path.join(projectDir, 'app/mytracelight-tunnel/route.js'))).toBe(false);
  });
});
