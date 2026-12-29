import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasSourceMapUploadCredentials } from '../../src/core/upload-credentials';

describe('hasSourceMapUploadCredentials', () => {
  let cwd: string;

  beforeEach(() => {
    cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mytracelight-upload-credentials-'));
    vi.spyOn(process, 'cwd').mockReturnValue(cwd);
    vi.stubEnv('MYTRACELIGHT_AUTH_TOKEN', '');
    vi.stubEnv('MYTRACELIGHT_ORG', '');
    vi.stubEnv('MYTRACELIGHT_PROJECT', '');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    fs.rmSync(cwd, { recursive: true, force: true });
  });

  it('returns true with an auth token, org and project in the options', () => {
    expect(hasSourceMapUploadCredentials({ authToken: 'token', org: 'org', project: 'project' })).toBe(true);
  });

  it.each([
    ['auth token', { org: 'org', project: 'project' }],
    ['org', { authToken: 'token', project: 'project' }],
    ['project', { authToken: 'token', org: 'org' }],
    ['project in the list', { authToken: 'token', org: 'org', project: [] }],
  ])('returns false without an %s', (_, options) => {
    expect(hasSourceMapUploadCredentials(options)).toBe(false);
  });

  it('returns false without options', () => {
    expect(hasSourceMapUploadCredentials(undefined)).toBe(false);
  });

  it.each(['mtlorg_token', 'sntrys_token'])('accepts the org token %s without an org', authToken => {
    expect(hasSourceMapUploadCredentials({ authToken, project: 'project' })).toBe(true);
  });

  it('reads the environment variables', () => {
    vi.stubEnv('MYTRACELIGHT_AUTH_TOKEN', 'token');
    vi.stubEnv('MYTRACELIGHT_ORG', 'org');
    vi.stubEnv('MYTRACELIGHT_PROJECT', 'project1,project2');

    expect(hasSourceMapUploadCredentials({})).toBe(true);
  });

  it('reads `.env.mytracelight-build-plugin` before the plugin loads it', () => {
    fs.writeFileSync(
      path.join(cwd, '.env.mytracelight-build-plugin'),
      'MYTRACELIGHT_AUTH_TOKEN=token\nMYTRACELIGHT_ORG=org\nMYTRACELIGHT_PROJECT=project\n',
    );

    expect(hasSourceMapUploadCredentials({})).toBe(true);
    expect(process.env.MYTRACELIGHT_AUTH_TOKEN).toBe('');
  });

  it('prefers the options over the environment', () => {
    vi.stubEnv('MYTRACELIGHT_AUTH_TOKEN', 'token');
    vi.stubEnv('MYTRACELIGHT_ORG', 'org');
    vi.stubEnv('MYTRACELIGHT_PROJECT', 'project');

    expect(hasSourceMapUploadCredentials({ project: [] })).toBe(false);
  });
});
