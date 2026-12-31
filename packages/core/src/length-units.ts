import { remOf } from "#/src/scale.ts";
import { pixelsPerRem } from "#/src/style-prop-table.ts";

const length = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(px|rem|em)?$/i;
const betweenLengths = /([\s,()]+)/;
const scaledLength = /^calc\((\S+rem) \* var\(--osechi-scale\)\)$/;

function pixelsOf(written: string): number {
  const [, amount, unit = "px"] = length.exec(written) ?? [];
  return amount === undefined || unit.toLowerCase() !== "px" ? Number.NaN : Number(amount);
}

function converted(value: number | string, unitOf: (pixels: number) => string): string {
  if (typeof value === "number") return unitOf(value);
  let open = 0;
  return value
    .split(betweenLengths)
    .map((part, index) => {
      if (index % 2 === 1) {
        for (const character of part) {
          if (character === "(") open += 1;
          if (character === ")") open -= 1;
        }
        return part;
      }
      const pixels = open === 0 ? pixelsOf(part) : Number.NaN;
      return Number.isNaN(pixels) ? part : unitOf(pixels);
    })
    .join("");
}

/**
 * Pixels as a length in `rem` that follows the theme's `scale`: `rem(16)`, `rem("16px")` and each length of a list, as in `rem("8px 16px")`. A length in another unit and one inside a CSS function, as in `calc(100% - 8px)`, stay as written.
 *
 * @public
 */
export function rem(value: number | string): string {
  return converted(value, remOf);
}

/**
 * Pixels as a length in `em`, for a media query, which reads no custom property: `em(768)` is `48em`. It takes what `rem` takes and does not follow the theme's `scale`.
 *
 * @public
 */
export function em(value: number | string): string {
  return converted(value, (pixels) => `${pixels / pixelsPerRem}em`);
}

/**
 * The pixels of a length in `px`, `rem` or `em`, at 16px to a `rem`, or of a number of pixels in a string. It reads what `rem` gives, and leaves the theme's `scale` out. It is `NaN` for anything else.
 *
 * @public
 */
export function px(value: number | string): number {
  if (typeof value === "number") return value;
  const written = value.trim();
  const [, amount, unit = "px"] = length.exec(scaledLength.exec(written)?.[1] ?? written) ?? [];
  if (amount === undefined) return Number.NaN;
  return Number(amount) * (unit.toLowerCase() === "px" ? 1 : pixelsPerRem);
}
