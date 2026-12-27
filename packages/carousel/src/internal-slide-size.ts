import { type OsechiTheme, remOf } from "@osechi/core/authoring";

type SlideSize = {
  readonly gap: string;
  readonly includesGap: boolean;
  readonly step: string;
  readonly theme: OsechiTheme;
};

function isKeyword(size: string): boolean {
  return /^\s*[a-z-]+\s*$/i.test(size);
}

function shareOf(size: string): number | undefined {
  const [, share] = /^\s*(\d*\.?\d+)%\s*$/.exec(size) ?? [];
  return share === undefined ? undefined : Number(share) / 100;
}

function withoutGap(size: string, gap: string): string {
  const share = shareOf(size);
  return share === undefined ? `${size} - ${gap}` : `${size} + ${gap} * ${share - 1}`;
}

function lengthOf(written: string | number, theme: OsechiTheme): string {
  const isNumber = String(written).trim() !== "" && Number.isFinite(Number(written));
  return isNumber ? remOf(Number(written), theme) : String(written);
}

export function slideSizeOf(written: string | number, by: SlideSize): string {
  const size = lengthOf(written, by.theme);
  if (isKeyword(size)) return size;
  return `round(down, ${by.includesGap ? withoutGap(size, by.gap) : size} + ${by.step} / 50, ${by.step})`;
}
