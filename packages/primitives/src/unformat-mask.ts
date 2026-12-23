import { layoutReading, rawOf } from "#/src/internal-mask.ts";
import type { MaskFormatOptions } from "#/src/types.ts";

/**
 * The raw value of a masked one: the characters that stand in the slots of the mask, without its
 * literals. It undoes `formatMask`, with a `modify` that picks the mask from the raw value too.
 *
 * ```ts
 * unformatMask("(123) 456-7890", { mask: "(999) 999-9999" }); // "1234567890"
 * ```
 */
export function unformatMask(masked: string, options: MaskFormatOptions): string {
  return rawOf(masked, layoutReading(options, masked).slots);
}
