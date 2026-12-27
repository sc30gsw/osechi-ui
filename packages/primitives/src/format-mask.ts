import {
  layoutFor,
  maskedValue,
  rawTransformed,
  withSlotsHidden,
  withSlotsShown,
} from "#/src/internal-mask.ts";
import type { MaskFormatOptions } from "#/src/types.ts";

/**
 * Writes a raw value into a mask, as the field of `createMask` shows it without focus. A character
 * goes into the next slot that takes it, and one that none takes is left out. A slot passed over
 * shows as an empty one. The result ends with the literals that lead up to the first slot after the
 * value, without an optional part that holds no character. An empty value gives an empty text. With
 * `alwaysShowMask` every empty slot shows, for an empty value too.
 *
 * ```ts
 * formatMask("1234567890", { mask: "(999) 999-9999" }); // "(123) 456-7890"
 * formatMask("123", { mask: "(999) 999-9999" }); // "(123) "
 * formatMask("123", { mask: "(999) 999-9999", alwaysShowMask: true }); // "(123) ___-____"
 * ```
 */
export function formatMask(
  raw: string,
  options: MaskFormatOptions & { alwaysShowMask?: boolean },
): string {
  const layoutOf = (value: string) => layoutFor(options, value);
  const value = maskedValue(rawTransformed(raw, options), layoutOf);
  return options.alwaysShowMask ? withSlotsShown(value) : withSlotsHidden(value);
}
