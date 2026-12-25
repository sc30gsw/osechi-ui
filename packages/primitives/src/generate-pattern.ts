import { layoutFor, patternOf } from "#/src/internal-mask.ts";
import type { MaskFormatOptions } from "#/src/types.ts";

/**
 * The source of a regular expression that a filled mask matches, for the `pattern` attribute of an
 * input. `"full"` puts each slot in a group of its own, and `"full-inexact"` adds none. The flags of
 * a slot's own expression, such as `i`, are lost, because the attribute takes none. The mask is the
 * one for an empty value where `modify` picks it.
 *
 * ```ts
 * generatePattern("full", { mask: "99-99" }); // "([0-9])([0-9])-([0-9])([0-9])"
 * ```
 */
export function generatePattern(mode: "full" | "full-inexact", options: MaskFormatOptions): string {
  return patternOf(layoutFor(options, "").slots, mode === "full");
}
