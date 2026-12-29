<p align="center"><strong>MyTraceLight</strong></p>

[![npm version](https://img.shields.io/npm/v/@mytracelight/core.svg)](https://www.npmjs.com/package/@mytracelight/core)

# Official MyTraceLight SDKs for JavaScript

This is the next line of MyTraceLight JavaScript SDKs, comprised in the `@mytracelight/` namespace. It will provide a more
convenient interface and improved consistency between various JavaScript environments.

## Links

- [![Documentation](https://img.shields.io/badge/documentation-mytracelight.my.id-green.svg)](https://app.mytracelight.my.id/docs)

## Contents

- [Contributing](https://github.com/Endless-Creative-Corp/mytracelight-javascript/blob/main/CONTRIBUTING.md)
- [Supported Platforms](#supported-platforms)
- [Installation and Usage](#installation-and-usage)
- [Other Packages](#other-packages)

## Supported Platforms

For each major JavaScript platform, there is a specific high-level SDK that provides all the tools you need in a single
package. Please refer to the README and instructions of those SDKs for more detailed information:

- [`@mytracelight/browser`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/browser): SDK for Browsers
- [`@mytracelight/node`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/node): SDK for Node including
  integrations for Express
- [`@mytracelight/angular`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/angular): Browser SDK for
  Angular
- [`@mytracelight/astro`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/astro): SDK for Astro
- [`@mytracelight/ember`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/ember): Browser SDK for Ember
- [`@mytracelight/react`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/react): Browser SDK for React
- [`@mytracelight/svelte`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/svelte): Browser SDK for Svelte
- [`@mytracelight/sveltekit`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/sveltekit): SDK for
  SvelteKit
- [`@mytracelight/vue`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/vue): Browser SDK for Vue
- [`@mytracelight/solid`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/solid): Browser SDK for Solid
- [`@mytracelight/gatsby`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/gatsby): SDK for Gatsby
- [`@mytracelight/nestjs`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/nestjs): SDK for NestJS
- [`@mytracelight/nextjs`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/nextjs): SDK for Next.js
- [`@mytracelight/nitro`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/nitro): SDK for Nitro
- [`@mytracelight/remix`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/remix): SDK for Remix
- [`@mytracelight/tanstackstart-react`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/tanstackstart-react): SDK for TanStack Start React
- [`@mytracelight/aws-serverless`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/aws-serverless): SDK
  for AWS Lambda Event Functions
- [`@mytracelight/google-cloud-serverless`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/google-cloud-serverless):
  SDK for Google Cloud Functions
- [`@mytracelight/effect`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/effect): SDK for Effect (Alpha)
- [`@mytracelight/bun`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/bun): SDK for Bun
- [`@mytracelight/elysia`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/elysia): SDK for Elysia
- [`@mytracelight/deno`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/deno): SDK for Deno
- [`@mytracelight/cloudflare`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/cloudflare): SDK for
  Cloudflare
- [`@mytracelight/mcp`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/mcp): Helpers for MCP servers
  instrumented with a MyTraceLight SDK

## Version Support Policy

We recognize the importance of continued support for our SDK across different versions.
Our commitment is to provide bug fixes and feature updates for older versions based on community demand and usage.

## Installation and Usage

To install a SDK, simply add the high-level package, for example:

```sh
npm install --save @mytracelight/browser
yarn add @mytracelight/browser
```

Setup and usage of these SDKs always follows the same principle.

```javascript
import * as MyTraceLight from '@mytracelight/browser';

MyTraceLight.init({
  dsn: '__DSN__',
  // ...
});

MyTraceLight.captureMessage('Hello, world!');
```

## Other Packages

Besides the high-level SDKs, this repository contains shared packages, helpers and configuration used for SDK
development. If you're thinking about contributing to or creating a JavaScript-based SDK, have a look at the resources
below:

- [`@mytracelight/replay`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/replay-internal):
  Provides the integration for Session Replay.
- [`@mytracelight/core`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/core): The base for all
  JavaScript SDKs with interfaces, type definitions and base classes.
- [`@mytracelight/conventions`](https://github.com/Endless-Creative-Corp/mytracelight-javascript/tree/main/packages/conventions):
  Attribute, span op and metric names that the SDKs send.

## Contributors

Thanks to everyone who contributed to the MyTraceLight JavaScript SDK!

<a href="https://github.com/Endless-Creative-Corp/mytracelight-javascript/graphs/contributors">
  <img src="https://contributors-img.web.app/image?repo=Endless-Creative-Corp/mytracelight-javascript" />
</a>

Licensed under the MIT License. See LICENSE for copyright notices.
