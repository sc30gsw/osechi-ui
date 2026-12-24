import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, skeletonReference, visualReference } from "#/spec/look/reference.ts";

const skeleton = (props: PropsOf<"Skeleton"> = {}) => fixture("Skeleton", props);

const { surfaceTertiary, opacity, radius, duration } = skeletonReference;

const cover = { pseudo: "::before" } as const;

const highlight = { pseudo: "::after" } as const;

export const skeletonLook: LookSpec = [
  looks(skeleton(), "border-top-left-radius", radius),
  ...schemes.flatMap((scheme) => [
    looks(
      skeleton(),
      "background-color",
      `color-mix(in srgb, ${surfaceTertiary[scheme]} ${opacity}%, ${visualReference[scheme].background})`,
      undefined,
      { ...cover, scheme },
    ),
    looks(
      skeleton(),
      "background-image",
      `linear-gradient(to right, transparent, ${surfaceTertiary[scheme]}, transparent)`,
      undefined,
      { ...highlight, scheme },
    ),
  ]),
  looks(skeleton(), "animation-duration", duration, undefined, highlight),
  looks(skeleton(), "animation-timing-function", "linear", undefined, highlight),
  looks(skeleton(), "animation-name", "none", undefined, cover),
  looks(skeleton({ animate: false }), "animation-name", "none", undefined, highlight),
  looks(skeleton(), "animation-name", "none", undefined, {
    ...highlight,
    media: { reducedMotion: true },
  }),
];
