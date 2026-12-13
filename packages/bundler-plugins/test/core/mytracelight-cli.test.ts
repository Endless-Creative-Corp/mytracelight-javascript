import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createMyTraceLightSDK, resolveMyTraceLightCliPath } from '../../src/core/mytracelight-cli';

let dir: string;
let cliPath: string;
let logFile: string;

function calls(): string[][] {
  try {
    return readFileSync(logFile, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map(line => JSON.parse(line) as string[]);
  } catch {
    return [];
  }
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'mytracelight-cli-test-'));
  logFile = join(dir, 'calls.log');
  const script = join(dir, 'fake-cli.js');
  writeFileSync(
    script,
    `require('fs').appendFileSync(${JSON.stringify(logFile)}, JSON.stringify(process.argv.slice(2)) + '\\n');
if (process.argv.includes('propose-version')) process.stdout.write('1.2.3\\n');
if (process.argv.includes('fail')) { process.stderr.write('boom'); process.exit(3); }`,
  );
  if (process.platform === 'win32') {
    cliPath = join(dir, 'mytracelight-cli.cmd');
    writeFileSync(cliPath, `@"${process.execPath}" "${script}" %*\r\n`);
  } else {
    cliPath = join(dir, 'mytracelight-cli');
    writeFileSync(cliPath, `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`);
    chmodSync(cliPath, 0o755);
  }
});

beforeEach(() => {
  rmSync(logFile, { force: true });
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

// Spawning a process is slow on Windows.
describe('createMyTraceLightSDK', { timeout: 30_000 }, () => {
  it('builds the classic release commands', async () => {
    const sdk = createMyTraceLightSDK({
      cliPath,
      token: 'tok',
      org: 'my-org',
      project: 'app',
      url: 'http://127.0.0.1:3000',
      headers: { 'X-Custom': 'a b' },
    });

    await sdk.release.create({ orgVersion: 'v1', project: 'app,web' });
    await sdk.release['set-commits']({ orgVersion: 'v1' });
    await sdk.release['set-commits']({ orgVersion: 'v1', commit: 'org/repo@abc', ignoreMissing: true });
    await sdk.release.finalize({ orgVersion: 'v1' });
    await sdk.release.deploy({ orgVersion: 'v1', environment: 'production', name: 'deploy 1' });
    expect(await sdk.release['propose-version']()).toEqual({ version: '1.2.3' });

    const global = ['--url', 'http://127.0.0.1:3000', '--auth-token', 'tok', '--header', 'X-Custom:a b'];
    expect(calls()).toEqual([
      [...global, 'releases', 'new', 'v1', '--org', 'my-org', '--project', 'app', '--project', 'web'],
      [...global, 'releases', 'set-commits', 'v1', '--auto', '--org', 'my-org', '--project', 'app'],
      [...global, 'releases', 'set-commits', 'v1', '--commit', 'org/repo@abc', '--ignore-missing', '--org', 'my-org', '--project', 'app'],
      [...global, 'releases', 'finalize', 'v1', '--org', 'my-org', '--project', 'app'],
      [...global, 'deploys', 'new', '--release', 'v1', '--env', 'production', '--name', 'deploy 1', '--org', 'my-org', '--project', 'app'],
      [...global, 'releases', 'propose-version'],
    ]);
  });

  it('injects and uploads source maps, skipping empty directories', async () => {
    const build = join(dir, 'build');
    const empty = join(dir, 'empty');
    mkdirSync(build, { recursive: true });
    mkdirSync(empty, { recursive: true });
    writeFileSync(join(build, 'a.js'), '');
    writeFileSync(join(build, 'a.js.map'), '{}');

    const sdk = createMyTraceLightSDK({ cliPath, org: 'o', project: 'p' });
    await sdk.sourcemap.inject({ directory: build, ignore: 'node_modules,vendor' });
    expect(await sdk.sourcemap.upload({ directory: empty, release: 'v1', allowEmpty: true })).toEqual({ filesUploaded: 0 });
    expect(
      await sdk.sourcemap.upload({ directory: build, release: 'v1', dist: 'd', ext: 'js,map', urlPrefix: '~/x', allowEmpty: true }),
    ).toEqual({ filesUploaded: 1 });

    expect(calls()).toEqual([
      ['sourcemaps', 'inject', build, '--ignore', 'node_modules', '--ignore', 'vendor'],
      ['sourcemaps', 'upload', build, '--release', 'v1', '--dist', 'd', '--ext', 'js', '--ext', 'map', '--url-prefix', '~/x', '--org', 'o', '--project', 'p'],
    ]);
  });

  it('rejects with the CLI output and masks the token', async () => {
    const sdk = createMyTraceLightSDK({ cliPath, token: 'secret-token' });
    await expect(sdk.run('fail')).rejects.toThrow(/exited with code 3: boom/);
    await expect(sdk.run('fail')).rejects.not.toThrow(/secret-token/);
  });

  it('resolves the executable from the option, then MYTRACELIGHT_CLI_PATH', () => {
    const previous = process.env['MYTRACELIGHT_CLI_PATH'];
    process.env['MYTRACELIGHT_CLI_PATH'] = '/opt/mtl/mytracelight-cli';
    try {
      expect(resolveMyTraceLightCliPath('/explicit/cli')).toBe('/explicit/cli');
      expect(resolveMyTraceLightCliPath()).toBe('/opt/mtl/mytracelight-cli');
    } finally {
      if (previous === undefined) delete process.env['MYTRACELIGHT_CLI_PATH'];
      else process.env['MYTRACELIGHT_CLI_PATH'] = previous;
    }
  });
});
