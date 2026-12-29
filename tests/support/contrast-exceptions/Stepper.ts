import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  filledEdgesOnThePage,
  inPalette,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const stepIcon = (condition: string) => componentPart("StepperStep", "stepIcon", condition);

const activeIcons = ["[data-progress]", "[data-progress][data-allow-click]:active"].map(stepIcon);

const completedIcons = [
  ["6", stepIcon("[data-completed]")],
  ["7", stepIcon("[data-completed][data-allow-click]:active")],
] as const;

export const stepperContrast: PartContrast = {
  exceptions: [
    ...filledEdgesOnThePage.flatMap(([palette, schemes]) =>
      activeIcons.flatMap((icon) =>
        excused(
          "edge",
          paletteToken(palette, "6"),
          "--osechi-color-body",
          schemes,
          inPalette(palette, icon),
        ),
      ),
    ),
    ...(["primary", "blue", "red"] as const).flatMap((palette) =>
      completedIcons.flatMap(([background, icon]) =>
        excused(
          "text",
          paletteToken(palette, contrastShade),
          paletteToken(palette, background),
          bothSchemes,
          inPalette(palette, icon),
        ),
      ),
    ),
  ],
};
