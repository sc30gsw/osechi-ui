export const characterThatEndsADeclaration = /[;{}]/;

export function declarable<V>(value: V | null | undefined): V | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") return value;
  return value.trim() === "" || characterThatEndsADeclaration.test(value) ? undefined : value;
}

export function booleanAttribute(value: boolean | "" | null | undefined): boolean {
  return value === true || value === "";
}

const characterThatLeavesItsPlace = /[<!\\]|\/\*/;

const unquotedUrlThatHoldsAQuote = /url\(\s*[^'"\s)][^)]*['"(]/i;

const closerOf: Readonly<Record<string, string>> = { "(": ")", "[": "]" };

const quotes = ['"', "'"];

const lineBreaks = ["\n", "\r", "\f"];

function isClosed(text: string): boolean {
  const open: string[] = [];
  let quote: string | undefined;
  for (const character of text) {
    if (quote !== undefined) {
      if (lineBreaks.includes(character)) return false;
      if (character === quote) quote = undefined;
    } else if (quotes.includes(character)) {
      quote = character;
    } else if (Object.hasOwn(closerOf, character)) {
      open.push(closerOf[character]);
    } else if (Object.values(closerOf).includes(character) && open.pop() !== character) {
      return false;
    }
  }
  return quote === undefined && open.length === 0;
}

export function isWritable(text: string): boolean {
  return (
    declarable(text) !== undefined &&
    !characterThatLeavesItsPlace.test(text) &&
    !unquotedUrlThatHoldsAQuote.test(text) &&
    isClosed(text)
  );
}

export function isWritableValue(value: unknown): value is string {
  return typeof value === "string" && isWritable(value);
}
