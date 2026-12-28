import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";

const floating = fixture(
  "TooltipFloating",
  { defaultOpened: true, label: "Drop here", withinPortal: false },
  [fixture("Button", {}, "Area")],
);

const inTheDark = { scheme: "dark" } as const;

export const tooltipFloatingLook: LookSpec = [
  looks(floating, "background-color", "oklch(26.21% 0.0095 248.19)"),
  looks(floating, "background-color", "oklch(94.17% 0.0052 247.88)", undefined, inTheDark),
  looks(floating, "color", "rgb(255, 255, 255)"),
  looks(floating, "color", "rgb(0, 0, 0)", undefined, inTheDark),
  looks(floating, "border-top-left-radius", "12px"),
  looks(floating, "padding-top", "8px"),
  looks(floating, "font-size", "12px"),
  looks(floating, "line-height", "16px"),
];
