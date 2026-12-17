export const characterThatEndsADeclaration = /[;{}]/;

export function declarable<V>(value: V | null | undefined): V | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") return value;
  return value.trim() === "" || characterThatEndsADeclaration.test(value) ? undefined : value;
}

export function booleanAttribute(value: boolean | "" | null | undefined): boolean {
  return value === true || value === "";
}

const characterThatLeavesItsPlace = /[<!\\\0]|\/\*/;

const closerOf: Readonly<Record<string, string>> = { "(": ")", "[": "]" };

const quotes = ['"', "'"];

const lineBreaks = ["\n", "\r", "\f"];

const whitespace = [" ", "\t", ...lineBreaks];

const identCodePoint = /[\w\-\u0080-\u{10FFFF}]/u;

function isNonPrintable(character: string): boolean {
  const code = character.charCodeAt(0);
  return code <= 0x08 || code === 0x0b || (code >= 0x0e && code <= 0x1f) || code === 0x7f;
}

const startsAWord = ["#", "@"];

function afterWhitespace(text: string, at: number): number {
  let end = at;
  while (whitespace.includes(text[end] ?? "")) end += 1;
  return end;
}

function afterWord(text: string, at: number): number {
  let end = at + 1;
  while (identCodePoint.test(text[end] ?? "")) end += 1;
  return end;
}

function afterString(text: string, at: number): number | undefined {
  for (let end = at + 1; end < text.length; end += 1) {
    if (text[end] === text[at]) return end + 1;
    if (lineBreaks.includes(text[end])) return undefined;
  }
  return undefined;
}

function afterUrl(text: string, at: number): number | undefined {
  for (let end = afterWhitespace(text, at); end < text.length; end += 1) {
    const character = text[end];
    if (character === ")") return end + 1;
    if (whitespace.includes(character)) {
      const closing = afterWhitespace(text, end);
      return text[closing] === ")" ? closing + 1 : undefined;
    }
    if (quotes.includes(character) || character === "(" || isNonPrintable(character)) {
      return undefined;
    }
  }
  return undefined;
}

function isClosed(text: string): boolean {
  const open: string[] = [];
  let at = 0;
  while (at < text.length) {
    const character = text[at];
    let next: number | undefined = at + 1;
    if (quotes.includes(character)) {
      next = afterString(text, at);
    } else if (identCodePoint.test(character) || startsAWord.includes(character)) {
      next = afterWord(text, at);
      const opensAUrl =
        text.slice(at, next).toLowerCase() === "url" &&
        text[next] === "(" &&
        !quotes.includes(text[afterWhitespace(text, next + 1)] ?? "");
      if (opensAUrl) next = afterUrl(text, next + 1);
    } else if (Object.hasOwn(closerOf, character)) {
      open.push(closerOf[character]);
    } else if (Object.values(closerOf).includes(character) && open.pop() !== character) {
      return false;
    }
    if (next === undefined) return false;
    at = next;
  }
  return open.length === 0;
}

export function isWritable(text: string): boolean {
  return (
    declarable(text) !== undefined && !characterThatLeavesItsPlace.test(text) && isClosed(text)
  );
}

export function isWritableValue(value: unknown): value is string {
  return typeof value === "string" && isWritable(value);
}
