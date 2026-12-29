import { stringifyForCodeInjection } from '@mytracelight/core';

export const MYTRACELIGHT_WRAPPED_ENTRY = '?mytracelight-query-wrapped-entry';
export const MYTRACELIGHT_WRAPPED_FUNCTIONS = '?mytracelight-query-wrapped-functions=';
export const MYTRACELIGHT_REEXPORTED_FUNCTIONS = '?mytracelight-query-reexported-functions=';
export const QUERY_END_INDICATOR = 'MYTRACELIGHT-QUERY-END';

/**
 * Strips the MyTraceLight query part from a path.
 * Example: example/path?mytracelight-query-wrapped-entry?mytracelight-query-functions-reexport=foo,MYTRACELIGHT-QUERY-END -> /example/path
 *
 * Only exported for testing.
 */
export function removeMyTraceLightQueryFromPath(url: string): string {
  // oxlint-disable-next-line sdk/no-regexp-constructor
  const regex = new RegExp(`\\${MYTRACELIGHT_WRAPPED_ENTRY}.*?\\${QUERY_END_INDICATOR}`);
  return url.replace(regex, '');
}

/**
 * Extracts and sanitizes function re-export and function wrap query parameters from a query string.
 * If it is a default export, it is not considered for re-exporting.
 *
 * Only exported for testing.
 */
export function extractFunctionReexportQueryParameters(query: string): { wrap: string[]; reexport: string[] } {
  // Regex matches the comma-separated params between the functions query
  // oxlint-disable-next-line sdk/no-regexp-constructor
  const wrapRegex = new RegExp(
    `\\${MYTRACELIGHT_WRAPPED_FUNCTIONS}(.*?)(\\${QUERY_END_INDICATOR}|\\${MYTRACELIGHT_REEXPORTED_FUNCTIONS})`,
  );
  // oxlint-disable-next-line sdk/no-regexp-constructor
  const reexportRegex = new RegExp(`\\${MYTRACELIGHT_REEXPORTED_FUNCTIONS}(.*?)(\\${QUERY_END_INDICATOR})`);

  const wrapMatch = query.match(wrapRegex);
  const reexportMatch = query.match(reexportRegex);

  const wrap =
    wrapMatch?.[1]
      ?.split(',')
      .filter(param => param !== '')
      // Sanitize, as code could be injected with another rollup plugin
      .map((str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) || [];

  const reexport =
    reexportMatch?.[1]
      ?.split(',')
      .filter(param => param !== '' && param !== 'default')
      // Sanitize, as code could be injected with another rollup plugin
      .map((str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) || [];

  return { wrap, reexport };
}

/**
 * Constructs a code snippet with function reexports (can be used in Rollup plugins as a return value for `load()`)
 */
export function constructFunctionReExport(pathWithQuery: string, entryId: string): string {
  const { wrap: wrapFunctions, reexport: reexportFunctions } = extractFunctionReexportQueryParameters(pathWithQuery);

  return wrapFunctions
    .reduce(
      (functionsCode, currFunctionName) =>
        functionsCode.concat(
          `async function ${currFunctionName}_mytracelightWrapped(...args) {\n` +
            `  const res = await import(${stringifyForCodeInjection(entryId)});\n` +
            `  return res.${currFunctionName}.call(this, ...args);\n` +
            '}\n' +
            `export { ${currFunctionName}_mytracelightWrapped as ${currFunctionName} };\n`,
        ),
      '',
    )
    .concat(
      reexportFunctions.reduce(
        (functionsCode, currFunctionName) =>
          functionsCode.concat(`export { ${currFunctionName} } from ${stringifyForCodeInjection(entryId)};`),
        '',
      ),
    );
}
