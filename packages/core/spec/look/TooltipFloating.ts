import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";

const floating = fixture(
  "TooltipFloating",
  { defaultOpened: true, label: "Drop here", withinPortal: false },
  [fixture("Button", {}, "Area")],
);

const inTheDark = { scheme: "dark" } as const;

export const tooltipFloatingLook: LookSpec = [
  looks(floating, "background-color", "rgb(255, 255, 255)"),
  looks(floating, "background-color", "oklch(21.03% 0.0059 285.89)", undefined, inTheDark),
  looks(floating, "color", "oklch(21.03% 0.0059 285.89)"),
  looks(floating, "color", "oklch(99.11% 0 0)", undefined, inTheDark),
  looks(floating, "border-top-left-radius", "12px"),
  looks(floating, "padding-top", "8px"),
  looks(floating, "font-size", "12px"),
  looks(floating, "line-height", "16px"),
];
