/**
 * The text with its first letter in upper case. Anything that is no text gives an empty one.
 *
 * ```ts
 * upperFirst("osechi"); // "Osechi"
 * ```
 */
export function upperFirst(value: string): string {
  if (typeof value !== "string") return "";
  const first = value.slice(0, String.fromCodePoint(value.codePointAt(0) ?? 0).length);
  return first.toUpperCase() + value.slice(first.length);
}
