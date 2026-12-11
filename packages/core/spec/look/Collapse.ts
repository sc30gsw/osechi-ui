import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const collapse = (props: Partial<PropsOf<"Collapse">> = {}) =>
  fixture("Collapse", { expanded: true, ...props }, "Content");

const reducedMotion = { media: { reducedMotion: true } } as const;

export const collapseLook: LookSpec = [
  looks(collapse(), "transition-property", "height, opacity"),
  looks(collapse(), "transition-duration", "200ms"),
  looks(collapse(), "transition-timing-function", "ease"),
  looks(collapse(), "opacity", "1"),
  looks(collapse({ orientation: "horizontal" }), "transition-property", "width, opacity"),
  looks(collapse({ animateOpacity: false }), "transition-property", "height"),
  looks(
    collapse({ orientation: "horizontal", animateOpacity: false }),
    "transition-property",
    "width",
  ),
  looks(collapse(), "transition-duration", "0s", undefined, reducedMotion),
  looks(
    collapse({ transitionDuration: 400 }),
    "transition-duration",
    "0s",
    undefined,
    reducedMotion,
  ),
];
