import { charsIn, layoutReading, textFrom } from "#/src/internal-mask.ts";
import type { MaskFormatOptions } from "#/src/types.ts";

/**
 * The raw value of a masked one: the characters that stand in the slots of the mask and that the
 * slots take, without its literals and its empty slots. It undoes `formatMask`, with a `modify` that
 * picks the mask from the raw value too.
 *
 * ```ts
 * unformatMask("(123) 456-7890", { mask: "(999) 999-9999" }); // "1234567890"
 * ```
 */
export function unformatMask(masked: string, options: MaskFormatOptions): string {
  return textFrom(charsIn(masked.split(""), layoutReading(options, masked).slots));
}
