import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses } from "#/spec/look/reference.ts";

const rating = (props: PropsOf<"Rating"> = {}) =>
  fixture("Rating", { "aria-label": "Tea", value: 1, ...props });

const star = { at: { part: "starSymbol" } } as const;
const group = { at: { part: "symbolGroup" } } as const;

const filled = {
  light: "oklch(0.7819 0.1585 72.33)",
  dark: "oklch(0.8203 0.1388 76.34)",
} as const;
const empty = {
  light: "oklch(0.871 0.006 286.29)",
  dark: "oklch(0.37 0.013 285.81)",
} as const;

export const ratingLook: LookSpec = [
  looks(rating(), "width", "18px", undefined, star),
  looks(rating({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, group),
  ...schemes.flatMap((scheme) => [
    looks(rating(), "stroke", filled[scheme], undefined, { ...star, scheme }),
    looks(rating({ value: 0 }), "stroke", empty[scheme], undefined, { ...star, scheme }),
  ]),
];
