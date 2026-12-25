import { layoutFor, maskedOf, transformed } from "#/src/internal-mask.ts";
import type { MaskFormatOptions } from "#/src/types.ts";

/**
 * Writes a raw value into a mask. A character that its slot does not take is left out, and what does
 * not fit the mask is cut. The result stops before the first empty slot, so it ends with the
 * literals that lead up to that slot.
 *
 * ```ts
 * formatMask("1234567890", { mask: "(999) 999-9999" }); // "(123) 456-7890"
 * formatMask("123", { mask: "(999) 999-9999" }); // "(123) "
 * ```
 */
export function formatMask(raw: string, options: MaskFormatOptions): string {
  return maskedOf(transformed(raw, options.transform), layoutFor(options, raw).slots);
}
