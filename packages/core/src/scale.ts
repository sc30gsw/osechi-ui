import { pixelsPerRem } from "#/src/style-prop-table.ts";

export const scaleToken = "--osechi-scale";

const remLength = /(?<![\w.#-])-?(?:\d+\.?\d*|\.\d+)rem\b/g;

export function scaled(css: string): string {
  return css.replaceAll(remLength, (length) =>
    Number.parseFloat(length) === 0 ? length : `calc(${length} * var(${scaleToken}))`,
  );
}

export function isScale(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function pixelsInRem(written: string): string {
  const digits = written.trim().replace(/px$/, "");
  const pixels = Number(digits);
  return digits === "" || Number.isNaN(pixels) ? written : remOf(pixels);
}

export function remOf(pixels: number): string {
  return scaled(`${pixels / pixelsPerRem}rem`);
}
