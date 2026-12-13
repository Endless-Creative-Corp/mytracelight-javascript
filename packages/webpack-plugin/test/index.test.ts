import * as bundlerPlugins from '@mytracelight/bundler-plugins/webpack';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

describe('@mytracelight/webpack-plugin', () => {
  it('re-exports @mytracelight/bundler-plugins/webpack', () => {
    expect(plugin.mytracelightWebpackPlugin).toBe(bundlerPlugins.mytracelightWebpackPlugin);
    expect(Object.keys(plugin).sort()).toEqual(Object.keys(bundlerPlugins).sort());
  });

  it('re-exports the plugin from ./webpack5', async () => {
    const webpack5 = await import('../src/webpack5');
    expect(webpack5.mytracelightWebpackPlugin).toBe(bundlerPlugins.mytracelightWebpackPlugin);
  });
});
