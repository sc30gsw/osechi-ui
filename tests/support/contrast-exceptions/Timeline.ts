import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import {
  border,
  bothSchemes,
  componentPart,
  excused,
  inPalette,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const page = "--osechi-color-body";
const bullet = (condition: string) => componentPart("TimelineItem", "itemBullet", condition);
const line = (condition: string) =>
  `${componentPart("TimelineItem", "root::before", "default")}${condition}`;

const fadedLines = [
  ["gray", bothSchemes],
  ["green", ["light"]],
  ["lime", ["light"]],
  ["yellow", ["light"]],
] as const;

export const timelineContrast: PartContrast = {
  exceptions: [
    ...[line(""), bullet("default"), bullet("[data-with-child]")].flatMap((part) =>
      excused("edge", border, page, bothSchemes, part),
    ),
    ...[
      line("[data-line-active]"),
      bullet("[data-active]"),
      bullet("[data-with-child][data-active]"),
    ].flatMap((part) =>
      fadedLines.flatMap(([palette, schemes]) =>
        excused("edge", paletteToken(palette, "6"), page, schemes, inPalette(palette, part)),
      ),
    ),
    ...(["primary", "blue", "red"] as const).flatMap((palette) =>
      excused(
        "text",
        paletteToken(palette, contrastShade),
        paletteToken(palette, "6"),
        bothSchemes,
        inPalette(palette, bullet("[data-with-child][data-active]")),
      ),
    ),
  ],
};
