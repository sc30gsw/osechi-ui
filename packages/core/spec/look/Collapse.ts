import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const collapse = (props: Partial<PropsOf<"Collapse">> = {}) =>
  fixture("Collapse", { expanded: true, ...props }, "Content");

const motion = "step 11";

const reducedMotion = { media: { reducedMotion: true } } as const;

export const collapseLook: LookSpec = [
  looks(collapse(), "transition-property", "height, opacity", motion),
  looks(collapse(), "transition-duration", "200ms", motion),
  looks(collapse(), "transition-timing-function", "ease"),
  looks(collapse(), "opacity", "1"),
  looks(collapse({ orientation: "horizontal" }), "transition-property", "width, opacity", motion),
  looks(collapse({ animateOpacity: false }), "transition-property", "height", motion),
  looks(
    collapse({ orientation: "horizontal", animateOpacity: false }),
    "transition-property",
    "width",
    motion,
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
