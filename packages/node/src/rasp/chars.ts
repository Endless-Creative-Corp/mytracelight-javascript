// Character helpers of the detectors. Positions outside the string are always "no match": `charCodeAt` gives NaN there.

export function isLetterAt(t: string, i: number): boolean {
  const c = t.charCodeAt(i);
  return c >= 97 && c <= 122;
}

export function isDigitAt(t: string, i: number): boolean {
  const c = t.charCodeAt(i);
  return c >= 48 && c <= 57;
}

/** Lowercase letter, digit or underscore: detectors run on lowercased text. */
export function isIdentAt(t: string, i: number): boolean {
  return isLetterAt(t, i) || isDigitAt(t, i) || t.charCodeAt(i) === 95;
}

export function isOneOfAt(t: string, i: number, set: string): boolean {
  return i >= 0 && i < t.length && set.includes(t.charAt(i));
}

export function skipWhile(t: string, start: number, test: (t: string, i: number) => boolean): number {
  let i = start;
  while (i < t.length && test(t, i)) {
    i++;
  }
  return i;
}

export function skipSpace(t: string, start: number): number {
  let i = start;
  while (i < t.length && (t[i] === ' ' || t[i] === '\n' || t[i] === '\t')) {
    i++;
  }
  return i;
}

export function skipSpaceAndParens(t: string, start: number): number {
  let i = start;
  while (i < t.length && (t[i] === ' ' || t[i] === '\n' || t[i] === '(')) {
    i++;
  }
  return i;
}

/** Whether `word` starts at `i` and is not followed by an identifier character. */
export function isWordAt(t: string, i: number, word: string): boolean {
  return t.startsWith(word, i) && !isIdentAt(t, i + word.length);
}

export function isBoundaryBefore(t: string, i: number): boolean {
  return !isIdentAt(t, i - 1);
}

/** Length of the first of `words` that is a whole word at `i`, or 0. */
export function wordLengthAt(t: string, i: number, words: readonly string[]): number {
  return words.find(word => isWordAt(t, i, word))?.length ?? 0;
}

/** Length of the first of `prefixes` that starts at `i`, or 0. */
export function prefixLengthAt(t: string, i: number, prefixes: readonly string[]): number {
  return prefixes.find(prefix => t.startsWith(prefix, i))?.length ?? 0;
}

/** Calls `test` with every start of `needle` in `t` and returns its first result. */
export function findEach<T>(t: string, needle: string, test: (i: number) => T | undefined): T | undefined {
  for (let i = t.indexOf(needle); i >= 0; i = t.indexOf(needle, i + 1)) {
    const result = test(i);
    if (result !== undefined) {
      return result;
    }
  }
  return undefined;
}

/** The match of the first of `needles` that occurs in `t`. */
export function findAny(t: string, needles: readonly string[]): [start: number, end: number] | undefined {
  for (const needle of needles) {
    const i = t.indexOf(needle);
    if (i >= 0) {
      return [i, i + needle.length];
    }
  }
  return undefined;
}

export function containsAny(t: string, needles: readonly string[]): boolean {
  return needles.some(needle => t.includes(needle));
}
