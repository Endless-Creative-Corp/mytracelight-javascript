<p align="center"><strong>MyTraceLight</strong></p>

# MyTraceLight TypeScript Configuration

[![npm version](https://img.shields.io/npm/v/@mytracelight/typescript.svg)](https://www.npmjs.com/package/@mytracelight/typescript)
[![npm dm](https://img.shields.io/npm/dm/@mytracelight/typescript.svg)](https://www.npmjs.com/package/@mytracelight/typescript)
[![npm dt](https://img.shields.io/npm/dt/@mytracelight/typescript.svg)](https://www.npmjs.com/package/@mytracelight/typescript)

Shared typescript configuration used at MyTraceLight.

> [!NOTE]
> This package is an internal library published for use by MyTraceLight-owned JavaScript SDK packages and repositories. It is
> not part of the public API contract and may change in any release. Do not rely on SemVer compatibility if you depend on
> it directly.

## Installation

```sh
# With Yarn:
yarn add --dev @mytracelight/typescript

# With NPM:
npm install --save-dev @mytracelight/typescript
```

## Usage

Add the following config files to your project's root directory:

**tsconfig.json**:

```json
{
  "extends": "./node_modules/@mytracelight/typescript/tsconfig.json",
  "compilerOptions": {
    "baseUrl": ".",
    "rootDir": "src",
    "outDir": "dist"
  }
}
```

For an example of how to use this package in a monorepo, check out this package's own parent repo,
https://github.com/Endless-Creative-Corp/mytracelight-javascript.

## Support

- [Report a bug](https://github.com/Endless-Creative-Corp/mytracelight-javascript/issues/new/choose)
- [Contributing](https://github.com/Endless-Creative-Corp/mytracelight-javascript/blob/main/CONTRIBUTING.md)

Licensed under the MIT License. See LICENSE for copyright notices.
