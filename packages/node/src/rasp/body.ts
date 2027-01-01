import type { RequestInspection } from './inspection';
import { percentDecode } from './normalize';
import type { RaspLocation } from './types';

const MAX_JSON_DEPTH = 512;
// Bounds the key path, which is copied for every value.
const MAX_NAME_LENGTH = 256;
// Bounds the walk over parsed bodies with many empty or numeric values.
const MAX_NODES = 100_000;

type BodyKind = 'json' | 'urlencoded' | 'multipart' | 'text';

function bodyKind(contentType: string): BodyKind | undefined {
  const type = (contentType.split(';', 1)[0] ?? '').trim().toLowerCase();
  if (type.startsWith('application/json') || type.endsWith('+json')) {
    return 'json';
  }
  if (type.startsWith('application/x-www-form-urlencoded')) {
    return 'urlencoded';
  }
  if (type.startsWith('multipart/form-data')) {
    return 'multipart';
  }
  return type.startsWith('text/') || /[/+]xml$/.test(type) || type.startsWith('application/graphql')
    ? 'text'
    : undefined;
}

/** Whether a body of this content type is inspected. */
export function inspectsBody(contentType: string): boolean {
  return !contentType.trim() || bodyKind(contentType) !== undefined;
}

/** Inspects a raw, possibly truncated body. Binary bodies and the contents of uploaded files are not inspected. */
export function inspectRawBody(inspection: RequestInspection, contentType: string, body: string): void {
  const kind = bodyKind(contentType) ?? (!contentType.trim() && /^\s*[{[]/.test(body) ? 'json' : undefined);
  switch (kind) {
    case 'json':
      inspectJson(inspection, body);
      break;
    case 'urlencoded':
      inspection.inspectPairs('form', body);
      break;
    case 'multipart':
      inspectMultipart(inspection, contentType, body);
      break;
    case 'text':
      inspection.inspectValue('body', 'body', body);
      break;
  }
}

/** Inspects a body that the application's body parser already decoded. */
export function inspectParsedBody(inspection: RequestInspection, contentType: string, body: unknown): void {
  const limit = inspection.policy.maxBodyBytes;
  if (typeof body === 'string') {
    inspectRawBody(inspection, contentType, body.slice(0, limit));
  } else if (body instanceof Uint8Array) {
    inspectRawBody(inspection, contentType, decodePrefix(body, limit));
  } else if (typeof body === 'object' && body !== null) {
    const kind = bodyKind(contentType);
    inspectParsedObject(inspection, body, kind === 'urlencoded' || kind === 'multipart' ? 'form' : 'json');
  }
}

export function decodePrefix(body: Uint8Array, limit: number): string {
  const length = Math.min(body.byteLength, limit);
  return Buffer.from(body.buffer, body.byteOffset, length).toString('utf8');
}

function joinPath(path: string, key: string, isForm: boolean): string {
  const joined = !path ? key : !key ? path : isForm ? `${path}[${key}]` : `${path}.${key}`;
  return joined.slice(0, MAX_NAME_LENGTH);
}

function inspectParsedObject(inspection: RequestInspection, body: object, location: RaspLocation): void {
  const isForm = location === 'form';
  const seen = new Set<object>();
  // An explicit stack, in document order: parsers accept bodies that are nested too deeply for recursion.
  const pending: Array<{ value: unknown; path: string }> = [{ value: body, path: '' }];
  let budget = inspection.policy.maxBodyBytes;

  for (let nodes = 0; nodes < MAX_NODES && budget > 0; nodes++) {
    const next = pending.pop();
    if (!next) {
      return;
    }
    const { value, path } = next;
    if (typeof value === 'string') {
      inspection.inspectValue(location, path, value.slice(0, budget));
      budget -= value.length;
    } else if (typeof value === 'object' && value !== null && !ArrayBuffer.isView(value) && !seen.has(value)) {
      seen.add(value);
      const children = Array.isArray(value)
        ? value.slice(0, MAX_NODES).map((item: unknown) => ({ value: item, path }))
        : Object.entries(value).map(([key, item]: [string, unknown]) => {
            budget -= key.length;
            if (isForm) {
              inspection.inspectName(location, key);
            }
            return { value: item, path: joinPath(path, key, isForm) };
          });
      for (const child of children.reverse()) {
        pending.push(child);
      }
    }
  }
}

interface JsonFrame {
  isObject: boolean;
  expectsKey: boolean;
  /** Key path of the values in this object or array. */
  path: string;
}

/**
 * Walks a JSON document and inspects its string values, named by their key path (`post.body`, without array indexes).
 * `JSON.parse` cannot be used: the document may be truncated by the size limit. A document that is nested too deeply is
 * inspected as text.
 */
function inspectJson(inspection: RequestInspection, text: string): void {
  const stack: JsonFrame[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const top = stack[stack.length - 1];
    if (c === '{' || c === '[') {
      if (stack.length >= MAX_JSON_DEPTH) {
        inspection.inspectValue('body', 'body', text);
        return;
      }
      stack.push({ isObject: c === '{', expectsKey: c === '{', path: top?.path ?? '' });
    } else if (c === '}' || c === ']') {
      if (!stack.pop()) {
        return;
      }
    } else if (c === ',') {
      if (top) {
        top.expectsKey = top.isObject;
      }
    } else if (c === '"') {
      const end = endOfJsonString(text, i + 1);
      const value = unescapeJson(text.slice(i + 1, end));
      if (top?.expectsKey) {
        top.expectsKey = false;
        top.path = joinPath(stack[stack.length - 2]?.path ?? '', value, false);
      } else {
        inspection.inspectValue('json', top?.path ?? '', value);
      }
      i = end;
    }
  }
}

function endOfJsonString(text: string, start: number): number {
  for (let i = start; i < text.length; i++) {
    if (text[i] === '"') {
      return i;
    }
    if (text[i] === '\\') {
      i++;
    }
  }
  return text.length;
}

const JSON_ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' };

function unescapeJson(s: string): string {
  return s.includes('\\')
    ? s.replace(/\\(?:u([0-9a-fA-F]{4})|([^]))/g, (_escape, hex: string | undefined, char: string) =>
        hex ? String.fromCharCode(parseInt(hex, 16)) : (JSON_ESCAPES[char] ?? (char === 'u' ? '\\u' : char)),
      )
    : s;
}

/** Parses the parameters of a header value like `form-data; name="a"; filename="b"`. */
function headerParams(header: string): Map<string, string> {
  const params = new Map<string, string>();
  let i = header.indexOf(';');
  while (i >= 0) {
    const equals = header.indexOf('=', i);
    if (equals < 0) {
      break;
    }
    const name = header
      .slice(i + 1, equals)
      .trim()
      .toLowerCase();
    let value = '';
    let k = equals + 1;
    if (header[k] === '"') {
      for (k++; k < header.length && header[k] !== '"'; k++) {
        // Like browsers and most parsers: a backslash that does not escape a quote or a backslash is part of a path.
        if (header[k] === '\\' && (header[k + 1] === '"' || header[k + 1] === '\\')) {
          k++;
        }
        value += header.charAt(k);
      }
      i = header.indexOf(';', k);
    } else {
      i = header.indexOf(';', k);
      value = header.slice(k, i < 0 ? undefined : i).trim();
    }
    params.set(name, value);
  }
  return params;
}

/** Inspects the field values and file names of a multipart body. */
function inspectMultipart(inspection: RequestInspection, contentType: string, body: string): void {
  const boundary = headerParams(contentType).get('boundary');
  if (!boundary) {
    return;
  }
  const text = `\r\n${body}`;
  const delimiter = `\r\n--${boundary}`;
  // A delimiter must start a line: otherwise a value could hide its payload behind a copy of the boundary.
  for (const part of text.split(text.includes(delimiter) ? delimiter : `\n--${boundary}`).slice(1)) {
    const headerEnd = /\r?\n\r?\n/.exec(part);
    if (!headerEnd) {
      continue;
    }
    const disposition = part
      .slice(0, headerEnd.index)
      .split('\n')
      .find(line => /^content-disposition:/i.test(line));
    if (!disposition) {
      continue;
    }
    const params = headerParams(disposition);
    const name = params.get('name') ?? '';
    const encodedFilename = params.get('filename*');
    const filename =
      encodedFilename === undefined
        ? params.get('filename')
        : percentDecode(encodedFilename.slice(encodedFilename.lastIndexOf("'") + 1));
    if (filename === undefined) {
      const value = part.slice(headerEnd.index + headerEnd[0].length).replace(/\r?\n$/, '');
      inspection.inspectValue('form', name, value);
    } else {
      inspection.inspectValue('form', `${name}.filename`, filename);
    }
  }
}
