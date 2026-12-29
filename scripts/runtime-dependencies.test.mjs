import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');

// Every external dependency here ships to SDK users. Adding one needs SDK team sign-off.
// Peer dependencies count because npm and pnpm install them automatically.
const ALLOWED_DEPENDENCIES = {
  '@mytracelight/angular': ['@angular/common', '@angular/core', '@angular/router', 'rxjs', 'tslib'],
  '@mytracelight/astro': ['astro'],
  '@mytracelight/aws-serverless': ['@types/aws-lambda'],
  '@mytracelight/browser-utils': ['web-vitals'],
  '@mytracelight/bundler-plugins': ['glob', 'magic-string', 'oxc-parser', 'rollup', 'webpack'],
  '@mytracelight/cloudflare': [
    '@cloudflare/config',
    '@cloudflare/workers-types',
    '@opentelemetry/api',
    'magic-string',
    'vite',
    'wrangler',
  ],
  '@mytracelight/deno': ['@opentelemetry/api'],
  '@mytracelight/effect': ['effect'],
  '@mytracelight/elysia': ['elysia'],
  '@mytracelight/ember': ['@embroider/addon-shim', '@embroider/macros'],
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
  '@mytracelight/google-cloud-serverless': ['@types/express'],
  '@mytracelight/hono': ['@cloudflare/workers-types', 'hono'],
  '@mytracelight/nestjs': ['@nestjs/common', '@nestjs/core'],
  '@mytracelight/nextjs': ['@opentelemetry/api', '@rollup/plugin-commonjs', 'next', 'rollup'],
  '@mytracelight/mcp': ['zod'],
  '@mytracelight/nitro': ['nitro'],
  '@mytracelight/node': ['@opentelemetry/api'],
  '@mytracelight/node-native': ['@sentry/node-native-stacktrace'],
  '@mytracelight/nuxt': ['@nuxt/kit', 'nitro', 'nuxt'],
  '@mytracelight/opentelemetry': ['@opentelemetry/api'],
  '@mytracelight/profiling-node': ['@sentry/node-cpu-profiler'],
  '@mytracelight/react': ['react', 'react-router'],
  '@mytracelight/react-router': ['@react-router/node', 'react', 'react-router'],
  '@mytracelight/remix': [
    '@remix-run/node',
    '@remix-run/react',
    '@remix-run/router',
    '@remix-run/server-runtime',
    'react',
    'remix',
  ],
  '@mytracelight/rollup-plugin': ['rollup'],
  '@mytracelight/server-utils': ['@opentelemetry/api'],
  '@mytracelight/solid': ['@solidjs/router', '@solidjs/web', '@tanstack/solid-router', 'solid-js'],
  '@mytracelight/solidstart': ['@solidjs/router', '@solidjs/start'],
  '@mytracelight/svelte': ['magic-string', 'svelte'],
  '@mytracelight/sveltekit': ['@opentelemetry/api', '@sveltejs/kit', 'magic-string', 'sorcery', 'vite'],
  '@mytracelight/typescript': ['typescript'],
  '@mytracelight/vercel-edge': ['@opentelemetry/api'],
  '@mytracelight/vue': ['@tanstack/vue-router', 'vue'],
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
