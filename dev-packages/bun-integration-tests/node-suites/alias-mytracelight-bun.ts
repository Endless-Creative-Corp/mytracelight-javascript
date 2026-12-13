import { plugin } from 'bun';
import Module from 'node:module';

// Maps `@mytracelight/node` to `@mytracelight/bun` in the Node suite files. `@mytracelight/bun` imports
// `@mytracelight/node` itself, so imports from outside the Node suite files are not touched.
const NODE_SUITE_FILE = /[\\/]node-integration-tests[\\/](suites|utils)[\\/]/;

// Bun's runtime `onResolve` does not see bare package specifiers, so ES modules are rewritten on
// load. `onLoad` output for a CommonJS file does not run, so those files keep their source.
// Dependencies in `node_modules` are skipped: Bun treats a module returned from `onLoad` as async,
// and a CommonJS `require()` of it then fails.
const NODE_SUITE_ESM_FILE =
  /[\\/]node-integration-tests[\\/](suites|utils)[\\/](?!(?:.*[\\/])?node_modules[\\/]).*\.(mjs|ts)$/;
const MYTRACELIGHT_NODE_SPECIFIER = /(['"])@mytracelight\/node\1/g;

plugin({
  name: 'alias-mytracelight-node-to-mytracelight-bun',
  setup(build) {
    build.onLoad({ filter: NODE_SUITE_ESM_FILE }, async args => {
      const source = await Bun.file(args.path).text();
      return {
        contents: source.replace(MYTRACELIGHT_NODE_SPECIFIER, '$1@mytracelight/bun$1'),
        loader: args.path.endsWith('.ts') ? 'ts' : 'js',
      };
    });
  },
});

type ResolveFilename = (request: string, parent: { filename?: string } | undefined, ...rest: unknown[]) => string;
const moduleWithResolve = Module as unknown as { _resolveFilename: ResolveFilename };
const originalResolveFilename = moduleWithResolve._resolveFilename;
moduleWithResolve._resolveFilename = function (request, parent, ...rest) {
  const aliased = request === '@mytracelight/node' && NODE_SUITE_FILE.test(parent?.filename ?? '') ? '@mytracelight/bun' : request;
  return originalResolveFilename.call(this, aliased, parent, ...rest);
};
