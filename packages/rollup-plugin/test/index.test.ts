import * as bundlerPlugins from '@mytracelight/bundler-plugins/rollup';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

describe('@mytracelight/rollup-plugin', () => {
  it('re-exports @mytracelight/bundler-plugins/rollup', () => {
    expect(plugin.mytracelightRollupPlugin).toBe(bundlerPlugins.mytracelightRollupPlugin);
    expect(Object.keys(plugin).sort()).toEqual(Object.keys(bundlerPlugins).sort());
  });
});
