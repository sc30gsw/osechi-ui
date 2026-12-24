import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const text = (props: PropsOf<"Text"> = {}) => fixture("Text", props, "Body text");

const link = unbuilt("Text", { component: "a", href: "#text" }, "Body text");

const steps = [
  ["xs", "0.75rem", "1rem"],
  ["sm", "0.875rem", "1.25rem"],
  ["md", "1rem", "1.5rem"],
  ["lg", "1.125rem", "1.75rem"],
  ["xl", "1.25rem", "1.75rem"],
] as const;

export const textLook: LookSpec = [
  looks(text(), "font-weight", "400"),
  ...steps.flatMap(([size, fontSize, lineHeight]) => [
    looks(text({ size }), "font-size", fontSize),
    looks(text({ size }), "line-height", lineHeight),
  ]),
  ...schemes.flatMap((scheme) => {
    const focused = { scheme, state: "focus-visible" } as const;
    return [
      looks(link, "outline-style", "solid", undefined, focused),
      looks(link, "outline-width", statuses.focusRingWidth, undefined, focused),
      looks(link, "outline-offset", statuses.focusRingOffset, undefined, focused),
      looks(link, "outline-color", visualReference[scheme].accent, undefined, focused),
    ];
  }),
];
