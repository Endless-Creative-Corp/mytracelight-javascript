import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

/** Options shared by every command, bound when the client is created. */
export interface MyTraceLightCliOptions {
  /** Path to the `mytracelight-cli` executable. Defaults to `MYTRACELIGHT_CLI_PATH`, then `mytracelight-cli` on `PATH`. */
  cliPath?: string;
  token?: string;
  org?: string;
  project?: string;
  url?: string;
  headers?: Record<string, string>;
  /** Print the CLI output. */
  debug?: boolean;
}

export interface ReleaseCreateParams {
  orgVersion: string;
  /** Comma-separated project slugs. */
  project?: string;
}

export interface ReleaseFinalizeParams {
  orgVersion: string;
}

export interface ReleaseSetCommitsParams {
  orgVersion: string;
  /** `REPO@SHA` or `REPO@PREV..SHA`. Without it, commits are detected automatically (`--auto`). */
  commit?: string;
  ignoreMissing?: boolean;
  ignoreEmpty?: boolean;
}

export interface ReleaseDeployParams {
  orgVersion: string;
  environment: string;
  name?: string;
  url?: string;
  started?: string;
  finished?: string;
  time?: string;
}

export interface SourcemapUploadParams {
  directory: string;
  release?: string;
  dist?: string;
  /** Comma-separated extensions. */
  ext?: string;
  /** Comma-separated ignore globs. */
  ignore?: string;
  ignoreFile?: string;
  urlPrefix?: string;
  /** Do not fail when the directory holds no source maps. */
  allowEmpty?: boolean;
}

export interface SourcemapInjectParams {
  directory: string;
  /** Comma-separated ignore globs. */
  ignore?: string;
}

export interface MyTraceLightCliClient {
  release: {
    create(params: ReleaseCreateParams): Promise<unknown>;
    finalize(params: ReleaseFinalizeParams): Promise<unknown>;
    'set-commits'(params: ReleaseSetCommitsParams): Promise<unknown>;
    deploy(params: ReleaseDeployParams): Promise<unknown>;
    'propose-version'(): Promise<{ version: string }>;
  };
  sourcemap: {
    upload(params: SourcemapUploadParams): Promise<{ filesUploaded: number }>;
    inject(params: SourcemapInjectParams): Promise<unknown>;
  };
  /** Runs an arbitrary command; resolves with parsed JSON output when possible, else the raw output. */
  run(...args: string[]): Promise<unknown>;
}

function splitList(value: string | undefined): string[] {
  return value
    ? value
        .split(',')
        .map(v => v.trim())
        .filter(Boolean)
    : [];
}

/** Resolves the executable from `cliPath`, `MYTRACELIGHT_CLI_PATH` or `PATH`. */
export function resolveMyTraceLightCliPath(cliPath?: string): string {
  const configured = cliPath || process.env['MYTRACELIGHT_CLI_PATH'];
  if (configured) {
    return configured;
  }
  if (process.platform !== 'win32') {
    return 'mytracelight-cli';
  }
  // Node does not apply PATHEXT when spawning without a shell.
  const exts = (process.env['PATHEXT'] || '.EXE;.CMD;.BAT').split(';').filter(Boolean);
  for (const dir of (process.env['PATH'] || '').split(path.delimiter).filter(Boolean)) {
    for (const ext of ['', ...exts]) {
      const candidate = path.join(dir, `mytracelight-cli${ext.toLowerCase()}`);
      try {
        if (fs.statSync(candidate).isFile()) {
          return candidate;
        }
      } catch {
        // not here
      }
    }
  }
  return 'mytracelight-cli';
}

function quoteForCmd(arg: string): string {
  return /[\s"&|<>^%]/.test(arg) ? `"${arg.replace(/"/g, '""')}"` : arg;
}

/** Spawns the CLI and resolves with its stdout; rejects when it exits non-zero. */
export function execMyTraceLightCli(
  args: string[],
  options: Pick<MyTraceLightCliOptions, 'cliPath' | 'token' | 'debug'> = {},
): Promise<string> {
  const executable = resolveMyTraceLightCliPath(options.cliPath);
  const env = { ...process.env };
  if (options.token) {
    env['MYTRACELIGHT_AUTH_TOKEN'] = options.token;
  }
  // .cmd/.bat shims can only be started through a shell on Windows.
  const useShell = process.platform === 'win32' && /\.(cmd|bat)$/i.test(executable);
  const command = useShell ? quoteForCmd(executable) : executable;
  const spawnArgs = useShell ? args.map(quoteForCmd) : args;

  return new Promise((resolve, reject) => {
    const child = spawn(command, spawnArgs, { env, shell: useShell, windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on('error', err => {
      reject(
        new Error(
          `Could not run \`${executable}\` (${err.message}). Install mytracelight-cli or set the \`cliPath\` option / MYTRACELIGHT_CLI_PATH.`,
        ),
      );
    });
    child.on('close', code => {
      if (options.debug) {
        // oxlint-disable-next-line no-console
        console.log(`[mytracelight-cli] ${stdout}${stderr}`);
      }
      if (code === 0) {
        resolve(stdout);
      } else {
        const masked = args.map((a, i) => (args[i - 1] === '--auth-token' ? '***' : a)).join(' ');
        reject(new Error(`\`mytracelight-cli ${masked}\` exited with code ${code}: ${(stderr || stdout).trim()}`));
      }
    });
  });
}

function countSourceMaps(directory: string, ignore: string[]): number {
  let count = 0;
  const skip = new Set(['node_modules', ...ignore]);
  const walk = (dir: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (skip.has(entry.name)) {
        continue;
      }
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith('.map')) {
        count++;
      }
    }
  };
  try {
    if (fs.statSync(directory).isFile()) {
      return 1;
    }
  } catch {
    return 0;
  }
  walk(directory);
  return count;
}

/**
 * Client for the external `mytracelight-cli` executable. The commands and flags follow the classic
 * `releases` / `sourcemaps` / `deploys` interface, so the plugins depend on no CLI package.
 */
export function createMyTraceLightSDK(options: MyTraceLightCliOptions = {}): MyTraceLightCliClient {
  const globalArgs = (): string[] => {
    const args: string[] = [];
    if (options.url) {
      args.push('--url', options.url);
    }
    if (options.token) {
      args.push('--auth-token', options.token);
    }
    for (const [key, value] of Object.entries(options.headers ?? {})) {
      args.push('--header', `${key}:${value}`);
    }
    return args;
  };

  const scopeArgs = (projects?: string[]): string[] => {
    const args: string[] = [];
    if (options.org) {
      args.push('--org', options.org);
    }
    for (const project of projects ?? (options.project ? [options.project] : [])) {
      args.push('--project', project);
    }
    return args;
  };

  const exec = (args: string[]): Promise<string> => execMyTraceLightCli([...globalArgs(), ...args], options);

  return {
    release: {
      create: ({ orgVersion, project }) =>
        exec(['releases', 'new', orgVersion, ...scopeArgs(project ? splitList(project) : undefined)]),
      finalize: ({ orgVersion }) => exec(['releases', 'finalize', orgVersion, ...scopeArgs()]),
      'set-commits': ({ orgVersion, commit, ignoreMissing, ignoreEmpty }) =>
        exec([
          'releases',
          'set-commits',
          orgVersion,
          ...(commit ? ['--commit', commit] : ['--auto']),
          ...(ignoreMissing ? ['--ignore-missing'] : []),
          ...(ignoreEmpty ? ['--ignore-empty'] : []),
          ...scopeArgs(),
        ]),
      deploy: ({ orgVersion, environment, name, url, started, finished, time }) =>
        exec([
          'deploys',
          'new',
          '--release',
          orgVersion,
          '--env',
          environment,
          ...(name ? ['--name', name] : []),
          ...(url ? ['--url', url] : []),
          ...(started ? ['--started', started] : []),
          ...(finished ? ['--finished', finished] : []),
          ...(time ? ['--time', time] : []),
          ...scopeArgs(),
        ]),
      'propose-version': async () => ({ version: (await exec(['releases', 'propose-version'])).trim() }),
    },
    sourcemap: {
      upload: async ({ directory, release, dist, ext, ignore, ignoreFile, urlPrefix, allowEmpty }) => {
        const ignores = splitList(ignore);
        const filesFound = countSourceMaps(directory, ignores);
        if (filesFound === 0 && allowEmpty) {
          return { filesUploaded: 0 };
        }
        const exts = splitList(ext);
        await exec([
          'sourcemaps',
          'upload',
          directory,
          ...(release ? ['--release', release] : []),
          ...(dist ? ['--dist', dist] : []),
          ...exts.flatMap(e => ['--ext', e]),
          ...ignores.flatMap(i => ['--ignore', i]),
          ...(ignoreFile ? ['--ignore-file', ignoreFile] : []),
          ...(urlPrefix ? ['--url-prefix', urlPrefix] : []),
          ...scopeArgs(),
        ]);
        return { filesUploaded: filesFound };
      },
      inject: ({ directory, ignore }) =>
        exec(['sourcemaps', 'inject', directory, ...splitList(ignore).flatMap(i => ['--ignore', i])]),
    },
    run: async (...args: string[]) => {
      const out = await exec(args);
      try {
        return JSON.parse(out) as unknown;
      } catch {
        return out;
      }
    },
  };
}
