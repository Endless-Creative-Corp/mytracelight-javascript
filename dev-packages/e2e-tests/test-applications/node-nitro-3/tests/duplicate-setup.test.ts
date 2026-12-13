import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// The other tests check that the app with both setups captures each error and span once.
test.skip(process.env.E2E_MYTRACELIGHT_SETUP !== 'both', 'Needs `mytracelightNitro()` and `mytracelightVitePlugin` in one build');

test('warns once that MyTraceLight is set up twice, and that `mytracelightVitePlugin` sets it up', () => {
  // Written by `with-mock-mytracelight-sourcemaps-server` in `pnpm build:vite-both`.
  const buildOutput = ['.tmp_build_stdout', '.tmp_build_stderr'].map(file => readFileSync(file, 'utf8')).join('\n');

  expect(buildOutput.match(/MyTraceLight is set up more than once in this Nitro app/g)).toHaveLength(1);
  expect(buildOutput).toContain(
    'Only `mytracelightVitePlugin` sets it up, with its own options; this instance does nothing. Remove `mytracelightNitro()` from `modules` in your Nitro config.',
  );
});
