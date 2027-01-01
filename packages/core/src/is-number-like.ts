const numberOrLength =
  /^[+-]?(\d*\.)?\d+(%|px|em|rem|ex|ch|lh|rlh|vw|vh|vmin|vmax|vb|vi|svw|svh|lvw|lvh|dvw|dvh|cm|mm|in|pt|pc|q|cqw|cqh|cqi|cqb|cqmin|cqmax)?$/;

/**
 * Whether a prop's value is a number or a CSS length written as one number with its unit or with `calc()` or `var()`, such as `"1.5rem"`, `"calc(100% - 10px)"` or `"var(--gap)"`, and no name of a scale, such as `"md"`. A text with a space between words counts as one, because no name of a scale holds a space.
 *
 * @public
 */
export function isNumberLike(value: unknown): boolean {
  if (typeof value === "number") return true;
  if (typeof value !== "string") return false;
  if (value.startsWith("calc(") || value.startsWith("var(")) return true;
  if (value.includes(" ") && value.trim() !== "") return true;
  return value
    .trim()
    .split(/\s+/)
    .every((each) => numberOrLength.test(each));
}
