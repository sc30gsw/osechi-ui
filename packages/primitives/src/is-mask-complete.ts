import { isFilled, layoutReading } from "#/src/internal-mask.ts";
import type { MaskFormatOptions } from "#/src/types.ts";

/**
 * Whether a masked value fills every slot of its mask that is not optional, each with a character
 * the slot takes.
 *
 * ```ts
 * isMaskComplete("(123) 456-", { mask: "(999) 999-9999" }); // false
 * ```
 */
export function isMaskComplete(masked: string, options: MaskFormatOptions): boolean {
  return isFilled(masked.split(""), layoutReading(options, masked).slots);
}
