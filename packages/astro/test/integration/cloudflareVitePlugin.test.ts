import { SDK_VERSION, stringifyForCodeInjection } from '@mytracelight/core';
import { describe, expect, it } from 'vitest';
import { mytracelightCloudflareVitePlugin } from '../../src/integration/cloudflare';

const OPTIONS = stringifyForCodeInjection({
  _metadata: {
    sdk: {
      name: 'mytracelight.javascript.astro',
      packages: [
        { name: 'npm:@mytracelight/astro', version: SDK_VERSION },
        { name: 'npm:@mytracelight/cloudflare', version: SDK_VERSION },
      ],
      version: SDK_VERSION,
    },
  },
});

function transform(code: string, id: string, options?: { importServerInit?: boolean }) {
  const plugin = mytracelightCloudflareVitePlugin(options) as { transform: (code: string, id: string) => unknown };
  return plugin.transform(code, id);
}

describe('mytracelightCloudflareVitePlugin', () => {
  it('wraps the default export of the @astrojs/cloudflare v12 virtual entry', () => {
    const code = ['const _exports = createExports(manifest);', 'export default _exports.default;'].join('\n');

    expect(transform(code, '\0@astrojs-ssr-virtual-entry')).toEqual({
      code: [
        "import { withMyTraceLight } from '@mytracelight/cloudflare';",
        'const _exports = createExports(manifest);',
        `export default withMyTraceLight(() => (${OPTIONS}), _exports.default);`,
      ].join('\n'),
      map: null,
    });
  });

  it('wraps the default export of the @cloudflare/vite-plugin worker entry', () => {
    const code = [
      'import { getExportTypes } from "virtual:cloudflare/export-types";',
      'import * as mod from "virtual:cloudflare/user-entry";',
      'export * from "virtual:cloudflare/user-entry";',
      'export default mod.default ?? {};',
      'if (import.meta.hot) { import.meta.hot.accept(); }',
    ].join('\n');

    expect(transform(code, '\0virtual:cloudflare/worker-entry')).toEqual({
      code: [
        "import { withMyTraceLight } from '@mytracelight/cloudflare';",
        'import { getExportTypes } from "virtual:cloudflare/export-types";',
        'import * as mod from "virtual:cloudflare/user-entry";',
        'export * from "virtual:cloudflare/user-entry";',
        `export default withMyTraceLight(() => (${OPTIONS}), mod.default ?? {});`,
        'if (import.meta.hot) { import.meta.hot.accept(); }',
      ].join('\n'),
      map: null,
    });
  });

  it('imports the server init above the wrap when asked to', () => {
    const code = ['const _exports = createExports(manifest);', 'export default _exports.default;'].join('\n');

    expect(transform(code, '\0@astrojs-ssr-virtual-entry', { importServerInit: true })).toEqual({
      code: [
        'import "virtual:@mytracelight/astro/server-init";',
        "import { withMyTraceLight } from '@mytracelight/cloudflare';",
        'const _exports = createExports(manifest);',
        `export default withMyTraceLight(() => (${OPTIONS}), _exports.default);`,
      ].join('\n'),
      map: null,
    });
  });

  it('leaves other modules alone', () => {
    expect(transform('export default handler;', '/src/pages/index.astro')).toBeUndefined();
  });
});
