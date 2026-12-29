<p align="center"><strong>MyTraceLight</strong></p>

# MyTraceLight Vite Plugin

A Vite plugin that uploads source maps to MyTraceLight and injects release and Debug ID information into your bundles.

This package re-exports `@mytracelight/bundler-plugins/vite`.

## Installation

```bash
npm install @mytracelight/vite-plugin --save-dev
```

## Usage

```js
// vite.config.js
import { defineConfig } from 'vite';
import { mytracelightVitePlugin } from '@mytracelight/vite-plugin';

export default defineConfig({
  build: {
    sourcemap: true,
  },
  plugins: [
    mytracelightVitePlugin({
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
