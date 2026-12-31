/**
 * The text with its first letter in upper case. Anything that is no text gives an empty one.
 *
 * ```ts
 * upperFirst("osechi"); // "Osechi"
 * ```
 */
export function upperFirst(value: string): string {
  if (typeof value !== "string") return "";
  const [first = ""] = value;
  return first.toUpperCase() + value.slice(first.length);
}
