/**
 * The text with its first letter in lower case. Anything that is no text gives an empty one.
 *
 * ```ts
 * lowerFirst("Osechi"); // "osechi"
 * ```
 */
export function lowerFirst(value: string): string {
  if (typeof value !== "string") return "";
  const first = value.slice(0, String.fromCodePoint(value.codePointAt(0) ?? 0).length);
  return first.toLowerCase() + value.slice(first.length);
}
