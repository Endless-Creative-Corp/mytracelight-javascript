import { mytracelightEsbuildPlugin } from '../../src/esbuild';
import type { Plugin } from 'esbuild';
import { describe, it, expect, test } from 'vitest';

test('Esbuild plugin should exist', () => {
  expect(mytracelightEsbuildPlugin).toBeDefined();
  expect(typeof mytracelightEsbuildPlugin).toBe('function');
});

describe('mytracelightEsbuildPlugin', () => {
  it('returns an esbuild plugin', () => {
    const plugin = mytracelightEsbuildPlugin({
      authToken: 'test-token',
      org: 'test-org',
      project: 'test-project',
    }) as Plugin;

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    expect(plugin).toEqual({ name: 'mytracelight-esbuild-plugin', setup: expect.any(Function) });
  });
});
