/* eslint-disable no-console */
const { createMyTraceLightSDK } = require('@mytracelight/bundler-plugins/core');

const { deleteSourcemaps } = require('./deleteSourcemaps');

async function createRelease(argv, URL_PREFIX, BUILD_PATH) {
  const mytracelight = createMyTraceLightSDK({
    url: argv.url,
    org: argv.org,
    project: argv.project,
  });

  let release;

  if (!argv.release) {
    try {
      release = (await mytracelight.release['propose-version']()).version;
    } catch (error) {
      console.warn('[mytracelight] Failed to propose a release version.');
      console.warn('[mytracelight] You can specify a release version with `--release` flag.');
      console.warn('[mytracelight] For example: `mytracelight-upload-sourcemaps --release 1.0.0`');
      throw error;
    }
  } else {
    release = argv.release;
  }

  // The release API requires a project, and the one given to the SDK does not reach this call.
  const project = argv.project ?? process.env.MYTRACELIGHT_PROJECT;
  if (!project) {
    throw new Error(
      '[mytracelight] A project is required to create a release. Pass `--project` or set `MYTRACELIGHT_PROJECT` as environment variable.',
    );
  }
  await mytracelight.release.create({ orgVersion: release, project });

  try {
    await mytracelight.sourcemap.upload({
      directory: BUILD_PATH,
      release,
      urlPrefix: URL_PREFIX,
      noRewrite: argv.disableDebugIds,
    });
  } catch {
    console.warn('[mytracelight] Failed to upload sourcemaps.');
  }

  try {
    await mytracelight.release.finalize({ orgVersion: release });
  } catch {
    console.warn('[mytracelight] Failed to finalize release.');
  }

  if (argv.deleteAfterUpload) {
    try {
      deleteSourcemaps(BUILD_PATH);
    } catch (error) {
      console.warn(`[mytracelight] Failed to delete sourcemaps in build directory: ${BUILD_PATH}`);
      console.error(error);
    }
  }
}

module.exports = {
  createRelease,
};
