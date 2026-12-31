import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const halfFull = fixture("SemiCircleProgress", { value: 50, "aria-label": "Storage" });
const animated = fixture("SemiCircleProgress", {
  value: 50,
  transitionDuration: 400,
  "aria-label": "Storage",
});

const emptySegment = { at: { part: "emptySegment" } } as const;
const filledSegment = { at: { part: "filledSegment" } } as const;

export const semiCircleProgressLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(halfFull, "stroke", visualReference[scheme].neutral, undefined, {
      ...emptySegment,
      scheme,
    }),
    looks(halfFull, "stroke", visualReference[scheme].accent, undefined, {
      ...filledSegment,
      scheme,
    }),
  ]),
  looks(
    animated,
    "transition-property",
    "stroke-dashoffset, stroke-dasharray, stroke-opacity, stroke",
    undefined,
    filledSegment,
  ),
  looks(
    animated,
    "transition-timing-function",
    "cubic-bezier(0, 0, 0.2, 1)",
    undefined,
    filledSegment,
  ),
  looks(animated, "transition-property", "none", undefined, {
    ...filledSegment,
    media: { reducedMotion: true },
  }),
];
