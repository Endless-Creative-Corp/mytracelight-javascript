import * as fs from 'fs';
import * as path from 'path';
import { parseEnv } from 'util';
import { getProjects } from './utils';

export type UploadCredentials = {
  authToken?: string;
  org?: string;
  project?: string | string[];
};

/** The variables in `.env.mytracelight-build-plugin`, or `undefined` when the file does not exist. */
export function readMyTraceLightBuildPluginEnvFile(): Record<string, string> | undefined {
  try {
    const dotenvFile = fs.readFileSync(path.join(process.cwd(), '.env.mytracelight-build-plugin'), 'utf-8');
    return parseEnv(dotenvFile) as Record<string, string>;
  } catch (e: unknown) {
    // Ignore "file not found" errors but throw all others
    if (typeof e === 'object' && e && 'code' in e && e.code !== 'ENOENT') {
      throw e;
    }
    return undefined;
  }
}

/** Reads `MYTRACELIGHT_PROJECT`, which holds one project or a comma-separated list. */
export function parseProjectEnvVar(value: string | undefined): string | string[] | undefined {
  return value?.includes(',') ? value.split(',').map(p => p.trim()) : value;
}

/**
 * Whether the token belongs to an organization, so that no org slug is needed. `sntrys_` is the prefix of tokens that
 * were issued before `mtlorg_`.
 */
export function isOrgAuthToken(authToken: string): boolean {
  return authToken.startsWith('mtlorg_') || authToken.startsWith('sntrys_');
}

/** The first credential the upload needs that is missing. */
export function getMissingUploadCredential({
  authToken,
  org,
  project,
}: UploadCredentials): 'no-auth-token' | 'no-org' | 'no-project' | undefined {
  if (!authToken) {
    return 'no-auth-token';
  }
  if (!org && !isOrgAuthToken(authToken)) {
    return 'no-org';
  }
  if (!getProjects(project)?.[0]) {
    return 'no-project';
  }
  return undefined;
}

/**
 * Whether the plugin has the credentials to upload source maps. It reads the same environment
 * variables and `.env.mytracelight-build-plugin` file as the plugin, so SDKs can call it before they
 * create the plugin.
 */
export function hasSourceMapUploadCredentials(options: UploadCredentials | undefined): boolean {
  const envFile = readMyTraceLightBuildPluginEnvFile();
  const env = (name: string): string | undefined => envFile?.[name] ?? process.env[name];

  return (
    getMissingUploadCredential({
      authToken: options?.authToken ?? env('MYTRACELIGHT_AUTH_TOKEN'),
      org: options?.org ?? env('MYTRACELIGHT_ORG'),
      project: options?.project ?? parseProjectEnvVar(env('MYTRACELIGHT_PROJECT')),
    }) === undefined
  );
}
