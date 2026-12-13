import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');

// Every external dependency here ships to SDK users. Adding one needs SDK team sign-off.
// Peer dependencies count because npm and pnpm install them automatically.
const ALLOWED_DEPENDENCIES = {
  '@mytracelight/angular': ['@angular/common', '@angular/core', '@angular/router', '@sentry/conventions', 'rxjs', 'tslib'],
  '@mytracelight/astro': ['@sentry/conventions', 'astro'],
  '@mytracelight/aws-serverless': ['@sentry/conventions', '@types/aws-lambda'],
  '@mytracelight/browser': ['@sentry/conventions'],
  '@mytracelight/browser-utils': ['@sentry/conventions', 'web-vitals'],
  '@mytracelight/bun': ['@sentry/conventions'],
  '@mytracelight/bundler-plugins': ['glob', 'magic-string', 'oxc-parser', 'rollup', 'mytracelight', 'webpack'],
  '@mytracelight/cloudflare': [
    '@cloudflare/config',
    '@cloudflare/workers-types',
    '@opentelemetry/api',
    '@sentry/conventions',
    'magic-string',
    'vite',
    'wrangler',
  ],
  '@mytracelight/core': ['@sentry/conventions'],
  '@mytracelight/deno': ['@opentelemetry/api', '@sentry/conventions'],
  '@mytracelight/effect': ['@sentry/conventions', 'effect'],
  '@mytracelight/elysia': ['@sentry/conventions', 'elysia'],
  '@mytracelight/ember': ['@embroider/addon-shim', '@embroider/macros', '@sentry/conventions'],
  '@mytracelight/eslint-config-sdk': [
    '@typescript-eslint/eslint-plugin',
    '@typescript-eslint/parser',
    'eslint',
    'eslint-config-prettier',
    'eslint-plugin-deprecation',
    'eslint-plugin-import',
    'eslint-plugin-jsdoc',
    'eslint-plugin-simple-import-sort',
  ],
  '@mytracelight/gatsby': ['gatsby', 'react'],
  '@mytracelight/google-cloud-serverless': ['@sentry/conventions', '@types/express'],
  '@mytracelight/hono': ['@cloudflare/workers-types', 'hono'],
  '@mytracelight/nestjs': ['@nestjs/common', '@nestjs/core', '@sentry/conventions'],
  '@mytracelight/nextjs': ['@opentelemetry/api', '@rollup/plugin-commonjs', '@sentry/conventions', 'next', 'rollup'],
  '@mytracelight/mcp': ['@sentry/conventions', 'zod'],
  '@mytracelight/nitro': ['nitro'],
  '@mytracelight/node': ['@opentelemetry/api', '@sentry/conventions'],
  '@mytracelight/node-native': ['@sentry/node-native-stacktrace'],
  '@mytracelight/nuxt': ['@nuxt/kit', '@sentry/conventions', 'nitro', 'nuxt'],
  '@mytracelight/opentelemetry': ['@opentelemetry/api', '@sentry/conventions'],
  '@mytracelight/profiling-node': ['@sentry/conventions', '@sentry/node-cpu-profiler'],
  '@mytracelight/react': ['@sentry/conventions', 'react', 'react-router'],
  '@mytracelight/react-router': ['@react-router/node', '@sentry/conventions', 'react', 'react-router', 'mytracelight'],
  '@mytracelight/remix': [
    '@remix-run/node',
    '@remix-run/react',
    '@remix-run/router',
    '@remix-run/server-runtime',
    '@sentry/conventions',
    'react',
    'remix',
    'mytracelight',
  ],
  '@mytracelight/rollup-plugin': ['rollup'],
  '@mytracelight/server-utils': ['@opentelemetry/api', '@sentry/conventions'],
  '@mytracelight/solid': ['@sentry/conventions', '@solidjs/router', '@solidjs/web', '@tanstack/solid-router', 'solid-js'],
  '@mytracelight/solidstart': ['@sentry/conventions', '@solidjs/router', '@solidjs/start'],
  '@mytracelight/svelte': ['@sentry/conventions', 'magic-string', 'svelte'],
  '@mytracelight/sveltekit': [
    '@opentelemetry/api',
    '@sentry/conventions',
    '@sveltejs/kit',
    'magic-string',
    'sorcery',
    'vite',
  ],
  '@mytracelight/tanstackstart-react': ['@sentry/conventions'],
  '@mytracelight/typescript': ['typescript'],
  '@mytracelight/vercel-edge': ['@opentelemetry/api'],
  '@mytracelight/vue': ['@sentry/conventions', '@tanstack/vue-router', 'vue'],
  '@mytracelight/webpack-plugin': ['webpack'],
};

const DEPENDENCY_FIELDS = ['dependencies', 'optionalDependencies', 'peerDependencies'];

function readWorkspacePackages() {
  const { workspaces } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  return workspaces.map(dir => ({ dir, pkg: JSON.parse(readFileSync(join(ROOT, dir, 'package.json'), 'utf8')) }));
}

function getExternalDependencies() {
  const workspacePackages = readWorkspacePackages();
  const workspaceNames = new Set(workspacePackages.map(({ pkg }) => pkg.name));
  const external = new Map();

  for (const { dir, pkg } of workspacePackages) {
    if (!dir.startsWith('packages/') || pkg.private) {
      continue;
    }
    const deps = DEPENDENCY_FIELDS.flatMap(field => Object.keys(pkg[field] || {}));
    external.set(pkg.name, new Set(deps.filter(dep => !workspaceNames.has(dep))));
  }

  return external;
}

describe('SDK package runtime dependencies', () => {
  const external = getExternalDependencies();

  it('only uses allowed external dependencies', () => {
    const unlisted = [...external].flatMap(([name, deps]) =>
      [...deps].filter(dep => !ALLOWED_DEPENDENCIES[name]?.includes(dep)).map(dep => `${name} -> ${dep}`),
    );
    expect(
      unlisted,
      'New runtime dependencies ship to SDK users. Avoid them, or add them to ALLOWED_DEPENDENCIES in ' +
        'scripts/runtime-dependencies.test.mjs with SDK team sign-off.',
    ).toEqual([]);
  });

  it('has no allowlist entries for removed dependencies', () => {
    const stale = Object.entries(ALLOWED_DEPENDENCIES).flatMap(([name, deps]) =>
      deps.filter(dep => !external.get(name)?.has(dep)).map(dep => `${name} -> ${dep}`),
    );
    expect(stale, 'Remove these entries from ALLOWED_DEPENDENCIES in scripts/runtime-dependencies.test.mjs.').toEqual(
      [],
    );
  });
});
