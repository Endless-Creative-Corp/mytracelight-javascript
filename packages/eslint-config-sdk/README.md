<p align="center"><strong>MyTraceLight</strong></p>

# Official MyTraceLight SDK eslint config

[![npm version](https://img.shields.io/npm/v/@mytracelight/eslint-config-sdk.svg)](https://www.npmjs.com/package/@mytracelight/eslint-config-sdk)
[![npm dm](https://img.shields.io/npm/dm/@mytracelight/eslint-config-sdk.svg)](https://www.npmjs.com/package/@mytracelight/eslint-config-sdk)
[![npm dt](https://img.shields.io/npm/dt/@mytracelight/eslint-config-sdk.svg)](https://www.npmjs.com/package/@mytracelight/eslint-config-sdk)

Shared ESLint configuration used at MyTraceLight.

> [!NOTE]
> This package is an internal library published for use by MyTraceLight-owned JavaScript SDK packages and repositories. It is
> not part of the public API contract and may change in any release. Do not rely on SemVer compatibility if you depend on
> it directly.

## Configuration

Use `@mytracelight` for base rules. Make sure to specify your tsconfig under `parserOptions.project` so that you can
correctly use the typescript rules. This configuration comes with

```json
{
  "extends": ["@mytracelight/sdk"],
  "overrides": [
    {
      "files": ["*.ts", "*.tsx", "*.d.ts"],
      "parserOptions": {
        "project": "./tsconfig.json"
      }
    }
  ]
}
```

## Support

- [Report a bug](https://github.com/Endless-Creative-Corp/mytracelight-javascript/issues/new/choose)
- [Contributing](https://github.com/Endless-Creative-Corp/mytracelight-javascript/blob/main/CONTRIBUTING.md)

Licensed under the MIT License. See LICENSE for copyright notices.
