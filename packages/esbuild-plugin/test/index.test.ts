import * as bundlerPlugins from '@mytracelight/bundler-plugins/esbuild';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

describe('@mytracelight/esbuild-plugin', () => {
  it('re-exports @mytracelight/bundler-plugins/esbuild', () => {
    expect(plugin.mytracelightEsbuildPlugin).toBe(bundlerPlugins.mytracelightEsbuildPlugin);
    expect(Object.keys(plugin).sort()).toEqual(Object.keys(bundlerPlugins).sort());
  });

  it('re-exports the default export', () => {
    expect(plugin.default).toBe(bundlerPlugins.default);
  });
});
