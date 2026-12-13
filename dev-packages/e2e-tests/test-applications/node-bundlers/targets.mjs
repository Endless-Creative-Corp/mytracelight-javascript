// Each target bundles the shared workload with one bundler and the MyTraceLight plugin of one SDK into
// `dist/<name>/dist/<variant>`, the layout `assertBundlerInstrumentation` reads.
export const TARGETS = [
  { name: 'esbuild', bundler: 'esbuild', sdk: '@mytracelight/node', entry: 'entry.mjs' },
  { name: 'rollup', bundler: 'rollup', sdk: '@mytracelight/node', entry: 'entry.mjs' },
  { name: 'rolldown', bundler: 'rolldown', sdk: '@mytracelight/node', entry: 'entry.mjs' },
  { name: 'vite', bundler: 'vite', sdk: '@mytracelight/node', entry: 'entry.mjs' },
  { name: 'webpack', bundler: 'webpack', sdk: '@mytracelight/node', entry: 'entry.mjs' },
  {
    name: 'aws-serverless-esbuild',
    bundler: 'esbuild',
    sdk: '@mytracelight/aws-serverless',
    entry: 'entry-aws-serverless.mjs',
  },
];
