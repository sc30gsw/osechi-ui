import { failureOf } from "#/src/internal-status.ts";
import { type FormError } from "#/src/types.ts";

const noBreakSpaces = /&(?:nbsp|NonBreakingSpace|#0*160|#[xX]0*[aA]0);/g;

/** Fails a value that is not a string with text left once its tags are removed and it is trimmed, where `&nbsp;` counts as a space, with `error`, or `true` when no error is given. */
export function isNotEmptyHTML(error?: FormError): (value: unknown) => FormError | null {
  return (value) =>
    typeof value === "string" &&
    value
      .replace(noBreakSpaces, " ")
      .replace(/<\/?[^>]+(>|$)/g, "")
      .trim().length > 0
      ? null
      : failureOf(error);
}
