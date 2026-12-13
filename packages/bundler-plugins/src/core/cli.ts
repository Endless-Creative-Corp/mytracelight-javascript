import { createMyTraceLightSDK } from './mytracelight-cli';
import type { MyTraceLightCliClient, MyTraceLightCliOptions } from './mytracelight-cli';
import type { NormalizedOptions } from './options-mapping';
import type { SetCommitsOptions } from './types';
import { arrayify, getGitRemoteRepository, getProjects, gitRevision } from './utils';

type MyTraceLightSDK = MyTraceLightCliClient;
type MyTraceLightOptionsWithHeaders = MyTraceLightCliOptions;

/** Comma-joined list of ignore globs, or `undefined` when nothing should be ignored. */
function serializeIgnore(ignore: string | string[] | undefined): string | undefined {
  if (!ignore) {
    return undefined;
  }
  const patterns = arrayify(ignore);
  return patterns.length > 0 ? patterns.join(',') : undefined;
}

/** A single sourcemap directory to upload plus the flags that apply to it. */
interface UploadTarget {
  directory: string;
  dist?: string;
  ext?: string[];
  ignore?: string | string[];
  ignoreFile?: string;
  urlPrefix?: string;
}

/**
 * Thin wrapper around the external `mytracelight-cli` executable (see `./mytracelight-cli`). This
 * adapter maps the plugin's structured option shapes onto the CLI commands and keeps all translation
 * logic in one place.
 */
export class MyTraceLightCliAdapter {
  readonly #options: NormalizedOptions;
  /** Client for every command that is not scoped to a specific project. */
  readonly #sdk: MyTraceLightSDK;

  public constructor(options: NormalizedOptions) {
    this.#options = options;
    this.#sdk = this.#createClient();
  }

  /**
   * The CLI binds `org`/`project`/`url` when the client is created rather than per call, so a
   * client scoped to a different project needs to be a different client.
   *
   * Creating one is free: it reads no config and opens no connection, it only closes over these
   * options. Everything happens when a command is actually invoked.
   */
  #createClient(project?: string): MyTraceLightSDK {
    const options: MyTraceLightOptionsWithHeaders = {
      token: this.#options.authToken,
      org: this.#options.org,
      project,
      url: this.#options.url,
      headers: this.#options.headers,
      cliPath: this.#options.cliPath,
      debug: this.#options.debug,
    };

    return createMyTraceLightSDK(options);
  }

  /** Create a release and associate it with the configured project(s). */
  public async createRelease(name: string): Promise<unknown> {
    // MyTraceLight rejects a release without projects, and the unscoped client carries none.
    return this.#sdk.release.create({ orgVersion: name, project: getProjects(this.#options.project)?.join(',') });
  }

  /** Finalize a release by stamping an end timestamp. */
  public async finalizeRelease(name: string): Promise<void> {
    await this.#sdk.release.finalize({ orgVersion: name });
  }

  /**
   * Associate commits with a release. Translates the plugin's {@link SetCommitsOptions} `auto` /
   * `repo`+`commit` union into `mytracelight-cli releases set-commits` flags: `--auto` when no
   * commit is known, `--commit REPO@SHA` (or `REPO@PREV..SHA`) otherwise.
   */
  public async setCommits(name: string, setCommitsOptions: SetCommitsOptions): Promise<void> {
    const { auto, repo, commit, previousCommit, ignoreMissing, ignoreEmpty } = setCommitsOptions;
    const { vcsRemote } = this.#options.release;

    // The CLI only reads the `origin` remote, so other remotes go through manual mode. CI checkouts
    // often lack the named remote; the CLI then still finds the repository from CI variables.
    const remoteRepo = auto === true && vcsRemote !== 'origin' ? getGitRemoteRepository(vcsRemote) : undefined;
    const head = remoteRepo ? gitRevision() : undefined;
    const remoteCommitSpec = remoteRepo && head ? `${remoteRepo}@${head}` : undefined;

    // Manual mode is expressed as `REPO@SHA` (optionally `REPO@PREV..SHA`).
    const commitSpec =
      repo && commit ? `${repo}@${previousCommit ? `${previousCommit}..${commit}` : commit}` : remoteCommitSpec;

    await this.#sdk.release['set-commits']({
      orgVersion: name,
      commit: commitSpec,
      ignoreMissing,
      ignoreEmpty,
    });
  }

  /** Create a deploy for a release. */
  public async newDeploy(name: string, deploy: NonNullable<NormalizedOptions['release']['deploy']>): Promise<void> {
    if (deploy === false) {
      return;
    }

    await this.#sdk.release.deploy({
      orgVersion: name,
      environment: deploy.env,
      name: deploy.name,
      url: deploy.url,
      started: deploy.started !== undefined ? String(deploy.started) : undefined,
      finished: deploy.finished !== undefined ? String(deploy.finished) : undefined,
      time: deploy.time !== undefined ? String(deploy.time) : undefined,
    });
  }

  /**
   * Upload sourcemaps for one or more directories. The old CLI accepted a structured `include`
   * array; the new `sourcemap upload` command takes a single directory, so we upload each target
   * separately. A client is created per project because project selection is bound at client
   * creation time.
   *
   * Empty directories must not abort the loop: `@mytracelight/nextjs` uploads `.next/server` first, and
   * a server build without source maps would otherwise skip every client directory after it.
   *
   * @returns The directories that had no source maps to upload.
   */
  public async uploadSourcemaps(name: string, targets: UploadTarget[]): Promise<string[]> {
    const projects = getProjects(this.#options.project) ?? [undefined];
    const emptyDirectories = new Set<string>();

    for (const project of projects) {
      const sdk = this.#createClient(project);
      for (const target of targets) {
        const result = (await sdk.sourcemap.upload({
          directory: target.directory,
          release: name,
          dist: target.dist ?? this.#options.release.dist,
          ext: target.ext?.join(','),
          ignore: serializeIgnore(target.ignore),
          ignoreFile: target.ignoreFile,
          urlPrefix: target.urlPrefix,
          allowEmpty: true,
        })) as { filesUploaded?: number } | undefined;
        if (result?.filesUploaded === 0) {
          emptyDirectories.add(target.directory);
        }
      }
    }

    return [...emptyDirectories];
  }

  /** Inject debug IDs into the given build artifacts. */
  public async injectDebugIds(directories: string[], ignore: string | string[] | undefined): Promise<void> {
    // Preserve the previous CLI's default of ignoring `node_modules` when nothing else is configured.
    const serializedIgnore = serializeIgnore(ignore) ?? 'node_modules';
    for (const directory of directories) {
      await this.#sdk.sourcemap.inject({ directory, ignore: serializedIgnore });
    }
  }

  /**
   * Resolve the MyTraceLight server URL the CLI is configured to talk to. Used by the telemetry guard
   * to decide whether the current build targets MyTraceLight SaaS. Returns `undefined` on error.
   */
  public async getServerUrl(): Promise<string | undefined> {
    try {
      const info = (await this.#sdk.run('info')) as { config?: { url?: string } };
      return info.config?.url;
    } catch {
      return undefined;
    }
  }
}
