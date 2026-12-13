'use strict';

/**
 * Recording stub of the `mytracelight-cli` executable for the bundler-plugin integration tests.
 *
 * The plugins spawn `MYTRACELIGHT_CLI_PATH`. This stub records each invocation to
 * `mytracelight-cli-mock.json` (under `MYTRACELIGHT_TEST_OUT_DIR`) as its argument array, with the auth
 * token masked, and exits 0 without any network work.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const outDir = process.env['MYTRACELIGHT_TEST_OUT_DIR'];

/**
 * Writes the `sources` of every source map in the upload directory to `mytracelight-uploaded-sources.json`.
 * The plugin renames uploaded files to `<debug-id>-<index>.js`, so only the `sources` tell which chunks
 * were uploaded. Opt-in through `MYTRACELIGHT_TEST_RECORD_UPLOADED_SOURCES`.
 */
function recordUploadedSources(directory) {
  if (!process.env['MYTRACELIGHT_TEST_RECORD_UPLOADED_SOURCES'] || !fs.existsSync(directory)) {
    return;
  }
  const sources = fs
    .readdirSync(directory)
    .filter(file => file.endsWith('.map'))
    .map(file => JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8')).sources)
    .sort((a, b) => String(a).localeCompare(String(b)));
  fs.writeFileSync(path.join(outDir, 'mytracelight-uploaded-sources.json'), `${JSON.stringify(sources, null, 2)}\n`);
}

if (outDir) {
  const recorded = args.map((arg, i) => (args[i - 1] === '--auth-token' ? '***' : arg));
  fs.appendFileSync(path.join(outDir, 'mytracelight-cli-mock.json'), `${JSON.stringify(recorded)},\n`);

  const command = args.findIndex((arg, i) => arg === 'sourcemaps' && args[i + 1] === 'upload');
  if (command !== -1 && args[command + 2]) {
    recordUploadedSources(args[command + 2]);
  }
}

if (args.includes('propose-version')) {
  process.stdout.write(`${execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()}\n`);
}
