import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const rating = (props: PropsOf<"Rating"> = {}) =>
  fixture("Rating", { "aria-label": "Tea", value: 1, ...props });

const star = { at: { part: "starSymbol" } } as const;

const filled = {
  light: "oklch(0.7819 0.1585 72.33)",
  dark: "oklch(0.8203 0.1388 76.34)",
} as const;

export const ratingLook: LookSpec = [
  looks(rating(), "width", "18px", undefined, star),
  looks(rating({ disabled: true }), "opacity", statuses.disabledOpacity),
  ...schemes.flatMap((scheme) => [
    looks(rating(), "stroke", filled[scheme], undefined, { ...star, scheme }),
    looks(rating({ value: 0 }), "stroke", visualReference[scheme].muted, undefined, {
      ...star,
      scheme,
    }),
    looks(rating({ value: 0 }), "fill", "transparent", undefined, { ...star, scheme }),
  ]),
];
