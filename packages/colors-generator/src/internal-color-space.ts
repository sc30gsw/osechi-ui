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

const noOpacity = /\/\s*none\s*\)$/i;
const insideRgb = 0.00001;

function oklchReader() {
  return useMode(modeOklch);
}

function rgbReader() {
  return useMode(modeRgb);
}

function isInRgb(color: Color): boolean {
  return inGamut("rgb")(color);
}

function rounded(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

function filled(color: Partial<Oklch>): Shade {
  return {
    mode: "oklch",
    l: color.l ?? 0,
    c: color.c ?? 0,
    h: color.h ?? 0,
    alpha: color.alpha ?? 1,
  };
}

export function inRgb(shade: Shade): Shade {
  const { l, c, h } = filled(clampChroma(shade, "oklch", "rgb"));
  const placed = {
    mode: shade.mode,
    l: rounded(l, 4),
    h: rounded(((h % 360) + 360) % 360, 2),
    alpha: shade.alpha,
  };
  let chroma = rounded(c, 4);
  while (chroma > 0 && !isInRgb({ ...placed, c: chroma })) chroma = rounded(chroma - 0.0001, 4);
  return { ...placed, c: chroma };
}

export function sameInRgb(given: Given): Shade {
  const placed = inRgb(given.shade);
  if (given.rgb === undefined || formatHex(placed) === formatHex(given.rgb)) return placed;
  const onScreen = rgbReader()(formatHex(given.rgb));
  if (onScreen === undefined) return placed;
  const inset = (channel: number) => within(channel, insideRgb, 1 - insideRgb);
  const { l, c, h } = filled(
    oklchReader()({
      mode: "rgb",
      r: inset(onScreen.r),
      g: inset(onScreen.g),
      b: inset(onScreen.b),
    }),
  );
  return {
    mode: placed.mode,
    l: rounded(l, 9),
    c: rounded(c, 9),
    h: rounded(h, 7),
    alpha: placed.alpha,
  };
}

export function readColor(given: string): Given | undefined {
  useMode(modeHsl);
  const text = given.trim().replace(noOpacity, "/ 0)");
  const readRgb = rgbReader();
  const color = oklchReader()(text);
  if (color === undefined) return undefined;
  const shade = filled(color);
  if (![shade.l, shade.c, shade.h, shade.alpha].every(Number.isFinite)) return undefined;
  const rgb = readRgb(text);
  return { shade, rgb: rgb !== undefined && isInRgb(rgb) ? rgb : undefined };
}

const formats = { rgb: formatRgb, hsl: formatHsl } as const;

function writtenColor(format: WrittenFormat, color: Color, alpha: number): string {
  if (format === "hex") return alpha < 1 ? formatHex8(color) : formatHex(color);
  const { r, g, b } = rgbReader()(color);
  const opaque = formats[format]({ mode: "rgb", r, g, b });
  return alpha < 1 ? opaque.replace("(", "a(").replace(")", `, ${alpha})`) : opaque;
}

export function written(format: WrittenFormat, given: Given): string {
  return writtenColor(format, given.rgb ?? given.shade, given.shade.alpha);
}
