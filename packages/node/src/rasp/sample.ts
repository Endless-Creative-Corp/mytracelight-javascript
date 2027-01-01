const CONTEXT = 40;
const MAX_LENGTH = 160;
// Bounds the widening to whole words, so that a huge word is not copied. Longer words are masked anyway.
const MAX_WORD = 256;

function isWordChar(c: string | undefined): boolean {
  return c !== undefined && /[\w\-.@%+\u0080-\uffff]/.test(c);
}

/** Returns a match with a little context, without emails, long tokens and long digit runs. */
export function redactedSample(text: string, start: number = 0, end: number = text.length): string {
  let a = Math.max(start - CONTEXT, 0);
  let b = Math.min(end + CONTEXT, text.length);
  // Widen to whole words, so that redaction sees complete emails and tokens.
  for (let n = 0; n < MAX_WORD && a > 0 && isWordChar(text[a - 1]); n++) {
    a--;
  }
  for (let n = 0; n < MAX_WORD && isWordChar(text[b]); n++) {
    b++;
  }

  let out = a > 0 ? '…' : '';
  let length = 0;
  for (const [part] of text.slice(a, b).matchAll(/[\w-][\w\-.@%+]*|[^\w-]/g)) {
    if (length >= MAX_LENGTH) {
      break;
    }
    out += part.length > 1 ? redactWord(part) : part < ' ' || part === '\x7f' ? ' ' : part;
    length += part.length;
  }
  return b < text.length || length < b - a ? `${out}…` : out;
}

function redactWord(word: string): string {
  const at = word.indexOf('@');
  if (at > 0 && word.includes('.', at)) {
    return '***@***';
  }
  return word.replace(/[\w-]+/g, run => {
    if (run.length >= 6 && !/\D/.test(run)) {
      return `${run.slice(0, 2)}****`;
    }
    return run.length >= 24 ? `${run.slice(0, 4)}***` : run;
  });
}
