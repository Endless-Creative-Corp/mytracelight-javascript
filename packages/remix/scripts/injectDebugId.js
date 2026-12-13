/* eslint-disable no-console */
const { createMyTraceLightSDK } = require('@mytracelight/bundler-plugins/core');

async function injectDebugId(buildPath) {
  try {
    await createMyTraceLightSDK().sourcemap.inject({ directory: buildPath });
  } catch (error) {
    console.warn('[mytracelight] Failed to inject debug ids.');
    console.error(error);
  }
}

module.exports = {
  injectDebugId,
};
