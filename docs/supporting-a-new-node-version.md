# Supporting a New Node.js Version

Two dependencies are native addons that ship precompiled binaries: `@sentry/node-cpu-profiler` (used by
`packages/profiling-node`) and `@sentry/node-native-stacktrace` (used by `packages/node-native`). Other maintainers
publish them. Wait until both have a release with binaries for the new version before you add support for it here.

## Background: ABI versions

Native addons are compiled against a specific Node.js [ABI version](https://nodejs.org/en/download/releases)
(also called `NODE_MODULE_VERSION`), not the Node major version. Each Node major maps to one ABI:

| Node major | ABI |
| ---------- | --- |
| 18         | 108 |
| 20         | 115 |
| 22         | 127 |
| 24         | 137 |
| 26         | 147 |

You can look up the ABI for a new release at https://nodejs.org/en/download/releases or by running `node -p process.versions.modules`
on the new version. The binaries are named after it (e.g. `linux-x64-glibc-147` for Node 26).

## Steps

1. Bump the native addons to the versions with the new binaries:
   - [ ] `@sentry/node-cpu-profiler` in `packages/profiling-node/package.json`
   - [ ] `@sentry/node-native-stacktrace` in `packages/node-native/package.json`
   - [ ] Run `pnpm install` to update `pnpm-lock.yaml`

2. Allow the new major in the profiling integration, in `packages/profiling-node/src/integration.ts`:
   - [ ] Add the version number to the `if (![16, 18, 20, 22, 24, 26].includes(NODE_MAJOR))` guard
   - [ ] Add the version to the supported-versions list in the `console.warn` message below the guard (the string that reads `...prebuilt support for the following LTS versions of Node.js: 16, 18, 20, 22, 24.`)

3. Handle deprecation warnings. Each new Node version tends to deprecate APIs the SDK (or its dependencies) still use, which can break tests that assert on clean stderr or console output.

4. Fix version-specific test failures, some integrations or test dependencies may not yet work on the new version.
