<p align="center"><strong>MyTraceLight</strong></p>

# MyTraceLight Server Runtime Injection

[![npm version](https://img.shields.io/npm/v/@mytracelight/server-runtime-injection.svg)](https://www.npmjs.com/package/@mytracelight/server-runtime-injection)

Runtime instrumentation for MyTraceLight’s JavaScript server SDKs.

> [!NOTE]
> This package is an internal library published for use by MyTraceLight-owned JavaScript SDK packages. It is not part of the
> public API contract and may change in any release. Do not rely on SemVer compatibility if you depend on it directly.

> **Important:** this package must be kept **external** (not bundled) when bundling a server. Its
> runtime hook loads a transformer that self-references its own on-disk `node_modules` location;
> bundling it strips the transformer and breaks that self-reference. When you bundle your server,
> either keep `@mytracelight/server-runtime-injection` external, or rely on the build-time instrumentation
> from the MyTraceLight bundler plugins instead.

## Documentation

- [JavaScript SDK documentation](https://app.mytracelight.my.id/docs/platforms/javascript)

## Support

- [Report a bug](https://github.com/Endless-Creative-Corp/mytracelight-javascript/issues/new/choose)
- [Contributing](https://github.com/Endless-Creative-Corp/mytracelight-javascript/blob/main/CONTRIBUTING.md)

Licensed under the MIT License. See LICENSE for copyright notices.
