import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const tooltip = (props: Partial<PropsOf<"Tooltip">> = {}) =>
  fixture(
    "Tooltip",
    { label: "Saves the page", opened: true, withArrow: true, withinPortal: false, ...props },
    [fixture("Button", {}, "Save")],
  );

const arrow = { at: { part: "arrow" } } as const;
const inTheDark = { scheme: "dark" } as const;

export const tooltipLook: LookSpec = [
  looks(tooltip(), "background-color", "oklch(26.21% 0.0095 248.19)"),
  looks(tooltip(), "background-color", "oklch(94.17% 0.0052 247.88)", undefined, inTheDark),
  looks(tooltip(), "color", "rgb(255, 255, 255)"),
  looks(tooltip(), "color", "rgb(0, 0, 0)", undefined, inTheDark),
  looks(tooltip(), "border-top-left-radius", "12px"),
  looks(tooltip(), "padding-top", "8px"),
  looks(tooltip(), "padding-inline-start", "8px"),
  looks(tooltip(), "font-size", "12px"),
  looks(tooltip(), "line-height", "16px"),
  looks(tooltip(), "transition-duration", "150ms"),
  looks(tooltip(), "background-color", "oklch(26.21% 0.0095 248.19)", undefined, arrow),
  looks(tooltip(), "border-top-width", "0px", undefined, arrow),
];
