/**
 * The text with its first letter in lower case. Anything that is no text gives an empty one.
 *
 * ```ts
 * lowerFirst("Osechi"); // "osechi"
 * ```
 */
export function lowerFirst(value: string): string {
  if (typeof value !== "string") return "";
  const [first = ""] = value;
  return first.toLowerCase() + value.slice(first.length);
}
