import * as bundlerPlugins from '@mytracelight/bundler-plugins/vite';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

describe('@mytracelight/vite-plugin', () => {
  it('re-exports @mytracelight/bundler-plugins/vite', () => {
    expect(plugin.mytracelightVitePlugin).toBe(bundlerPlugins.mytracelightVitePlugin);
    expect(Object.keys(plugin).sort()).toEqual(Object.keys(bundlerPlugins).sort());
  });
});
