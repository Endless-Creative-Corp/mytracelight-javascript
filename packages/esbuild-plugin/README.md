<p align="center"><strong>MyTraceLight</strong></p>

# MyTraceLight esbuild Plugin

A esbuild plugin that uploads source maps to MyTraceLight and injects release and Debug ID information into your bundles.

This package re-exports `@mytracelight/bundler-plugins/esbuild`.

## Installation

```bash
npm install @mytracelight/esbuild-plugin --save-dev
```

## Usage

```js
// build.js
import * as esbuild from 'esbuild';
import { mytracelightEsbuildPlugin } from '@mytracelight/esbuild-plugin';

await esbuild.build({
  sourcemap: true,
  plugins: [
    mytracelightEsbuildPlugin({
      org: process.env.MYTRACELIGHT_ORG,
      project: process.env.MYTRACELIGHT_PROJECT,
      authToken: process.env.MYTRACELIGHT_AUTH_TOKEN,
    }),
  ],
});
```

## MyTraceLight CLI

Release creation, Debug ID injection and source map uploads run the external `mytracelight-cli` executable
(`releases new|finalize|set-commits`, `sourcemaps inject|upload`, `deploys new`). Set its path with the `cliPath`
option or the `MYTRACELIGHT_CLI_PATH` environment variable; by default it is looked up on `PATH`.

## Documentation

- [Uploading source maps](https://app.mytracelight.my.id/docs/platforms/javascript)

## Support

- [Report a bug](https://github.com/Endless-Creative-Corp/mytracelight-javascript/issues/new/choose)
- [Contributing](https://github.com/Endless-Creative-Corp/mytracelight-javascript/blob/main/CONTRIBUTING.md)

Licensed under the MIT License. See LICENSE for copyright notices.
