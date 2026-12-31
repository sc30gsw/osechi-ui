import {
  clampChroma,
  type Color,
  formatHex,
  formatHex8,
  formatHsl,
  formatRgb,
  inGamut,
  modeHsl,
  modeOklch,
  modeRgb,
  type Oklch,
  type Rgb,
  useMode,
} from "culori/fn";
import { within } from "#/src/internal-numbers.ts";

export type Shade = {
  readonly mode: "oklch";
  readonly l: number;
  readonly c: number;
  readonly h: number;
  readonly alpha: number;
};

export type Given = { readonly shade: Shade; readonly rgb: Rgb | undefined };

export type WrittenFormat = "hex" | "rgb" | "hsl";

useMode(modeHsl);

const toOklch = useMode(modeOklch);
const toRgb = useMode(modeRgb);
const isInRgb = inGamut("rgb");
const noOpacity = /\/\s*none\s*\)$/i;
const insideRgb = 0.00001;

function rounded(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

function filled({ l = 0, c = 0, h = 0, alpha = 1 }: Partial<Oklch>): Shade {
  return { mode: "oklch", l, c, h, alpha };
}

export function inRgb(shade: Shade): Shade {
  const { l, c, h } = filled(clampChroma({ ...shade }, "oklch", "rgb"));
  const placed = { ...shade, l: rounded(l, 4), h: rounded(((h % 360) + 360) % 360, 2) };
  let chroma = rounded(c, 4);
  while (chroma > 0 && !isInRgb({ ...placed, c: chroma })) chroma = rounded(chroma - 0.0001, 4);
  return { ...placed, c: chroma };
}

export function sameInRgb({ shade, rgb }: Given): Shade {
  const placed = inRgb(shade);
  if (rgb === undefined || formatHex(placed) === formatHex(rgb)) return placed;
  const { r, g, b } = toRgb(formatHex(rgb)) ?? rgb;
  const inset = (channel: number) => within(channel, insideRgb, 1 - insideRgb);
  const { l, c, h } = filled(toOklch({ mode: "rgb", r: inset(r), g: inset(g), b: inset(b) }));
  return { ...shade, l: rounded(l, 9), c: rounded(c, 9), h: rounded(h, 7) };
}

export function readColor(given: string): Given | undefined {
  const text = given.trim().replace(noOpacity, "/ 0)");
  const color = toOklch(text);
  if (color === undefined) return undefined;
  const shade = filled(color);
  if (![shade.l, shade.c, shade.h, shade.alpha].every(Number.isFinite)) return undefined;
  const rgb = toRgb(text);
  return { shade, rgb: rgb !== undefined && isInRgb(rgb) ? rgb : undefined };
}

const formats = { rgb: formatRgb, hsl: formatHsl };

export function written(format: WrittenFormat, { shade, rgb }: Given): string {
  const { alpha } = shade;
  const color: Color = rgb ?? { ...shade };
  if (format === "hex") return alpha < 1 ? formatHex8(color) : formatHex(color);
  const opaque = formats[format]({ ...color, alpha: 1 });
  return alpha < 1 ? opaque.replace("(", "a(").replace(")", `, ${alpha})`) : opaque;
}
