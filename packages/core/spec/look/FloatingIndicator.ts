import { detachedElement, fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const indicator = (props: Partial<PropsOf<"FloatingIndicator">> = {}) =>
  fixture("FloatingIndicator", {
    target: detachedElement(),
    parent: detachedElement(),
    ...props,
  });

const reducedMotion = { media: { reducedMotion: true } } as const;

export const floatingIndicatorLook: LookSpec = [
  looks(indicator(), "background-color", "transparent"),
  looks(indicator(), "border-top-width", "0px"),
  looks(indicator(), "pointer-events", "none"),
  looks(indicator(), "transition-property", "transform, width, height"),
  looks(indicator(), "transition-duration", "150ms"),
  looks(indicator(), "transition-timing-function", "ease"),
  looks(indicator(), "transition-property", "none", undefined, reducedMotion),
  looks(
    indicator({ transitionDuration: 400 }),
    "transition-property",
    "none",
    undefined,
    reducedMotion,
  ),
];
