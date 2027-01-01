import { type OsechiRgba, readRgba } from "#/src/color-functions.ts";

/** @public */
export type HsvaColor = {
  /** The hue in degrees, from 0 to 360. */
  h: number;
  /** The saturation, from 0 to 100. */
  s: number;
  /** The brightness, from 0 to 100. */
  v: number;
  /** The opacity, from 0 to 1. */
  a: number;
};

/** @public */
export type ColorFormat = "hex" | "hexa" | "rgb" | "rgba" | "hsl" | "hsla";

export const hasOpacity = (format: ColorFormat) => format.endsWith("a");

const black: HsvaColor = { h: 0, s: 0, v: 0, a: 1 };

function rounded(value: number, digits = 0): number {
  const base = 10 ** digits;
  return Math.round(value * base) / base;
}

function hueOf({ r, g, b }: OsechiRgba, most: number, spread: number): number {
  if (most === r) return ((g - b) / spread + 6) % 6;
  return most === g ? 2 + (b - r) / spread : 4 + (r - g) / spread;
}

const writtenHue = /^\s*hsla?\(\s*([-+]?(?:\d*\.)?\d+)/i;

export function statedHue(color: string): number | undefined {
  const degrees = writtenHue.exec(color)?.[1];
  return degrees === undefined ? undefined : ((Number(degrees) % 360) + 360) % 360;
}

export function readColor(color: string): HsvaColor | undefined {
  if (color.trim().toLowerCase() === "transparent") return { ...black, a: 0 };
  const read = readRgba(color);
  if (read === undefined) return undefined;
  const most = Math.max(read.r, read.g, read.b);
  const spread = most - Math.min(read.r, read.g, read.b);
  return {
    h: rounded(spread === 0 ? (statedHue(color) ?? 0) : hueOf(read, most, spread) * 60, 3),
    s: rounded(most === 0 ? 0 : (spread / most) * 100, 3),
    v: rounded((most / 255) * 100, 3),
    a: rounded(read.a, 3),
  };
}

function channelsOf({ h, s, v }: HsvaColor): readonly number[] {
  return [5, 3, 1].map((turn) => {
    const along = (turn + h / 60) % 6;
    const share = (s / 100) * Math.max(0, Math.min(along, 4 - along, 1));
    return Math.round(rounded((v / 100) * (1 - share) * 255, 6));
  });
}

const hexOf = (channels: readonly number[]) =>
  `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;

function hslChannelsOf({ h, s, v }: HsvaColor): string {
  const twice = ((200 - s) * v) / 100;
  const room = Math.min(twice, 200 - twice);
  const saturation = room === 0 ? 0 : ((s * v) / 100 / room) * 100;
  return `${Math.round(h)}, ${Math.round(saturation)}%, ${Math.round(twice / 2)}%`;
}

const writers: Readonly<Record<ColorFormat, (color: HsvaColor) => string>> = {
  hex: (color) => hexOf(channelsOf(color)),
  hexa: (color) => hexOf([...channelsOf(color), Math.round(color.a * 255)]),
  rgb: (color) => `rgb(${channelsOf(color).join(", ")})`,
  rgba: (color) => `rgba(${[...channelsOf(color), rounded(color.a, 2)].join(", ")})`,
  hsl: (color) => `hsl(${hslChannelsOf(color)})`,
  hsla: (color) => `hsla(${hslChannelsOf(color)}, ${rounded(color.a, 2)})`,
};

/**
 * Writes the colour as text in the given format. `hex`, `rgb` and `hsl` leave the opacity out.
 * @public
 */
export function convertHsvaTo(format: ColorFormat, color: HsvaColor): string {
  return writers[format](color);
}

/**
 * Reads every colour that `toRgba` reads, and `transparent`, as hue, saturation, brightness and opacity. Anything else reads as opaque black.
 * @public
 */
export function parseColor(color: string): HsvaColor {
  return readColor(color) ?? { ...black };
}

/**
 * Whether `parseColor` can read the colour.
 * @public
 */
export function isColorValid(color: string): boolean {
  return readColor(color) !== undefined;
}

export function isColorOrEmpty(text: string): boolean {
  return text.trim() === "" || isColorValid(text);
}
