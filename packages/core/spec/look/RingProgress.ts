import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const ring = (props: Partial<PropsOf<"RingProgress">> = {}) =>
  fixture("RingProgress", { "aria-label": "Storage", sections: [], ...props });

const curve = { at: { part: "curve" } } as const;

export const ringProgressLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(ring(), "stroke", visualReference[scheme].neutral, undefined, { ...curve, scheme }),
  ),
  looks(ring(), "width", "120px"),
  looks(ring(), "height", "120px"),
  looks(ring(), "transition-duration", "0.3s", undefined, curve),
  looks(
    ring(),
    "transition-property",
    "stroke-dashoffset, stroke-dasharray, stroke-opacity, stroke",
    undefined,
    curve,
  ),
  looks(ring(), "transition-timing-function", "cubic-bezier(0, 0, 0.2, 1)", undefined, curve),
  looks(ring(), "transition-property", "none", undefined, {
    ...curve,
    media: { reducedMotion: true },
  }),
];
