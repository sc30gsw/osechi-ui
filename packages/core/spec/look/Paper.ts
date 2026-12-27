import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const paper = (props: Parameters<typeof fixture<"Paper">>[1] = {}) =>
  fixture("Paper", props, "Content");

const focusable = unbuilt("Paper", { component: "a", href: "#paper" }, "Content");

export const paperLook: LookSpec = [
  looks(paper(), "border-top-left-radius", "1.5rem"),
  looks(paper({ withBorder: true }), "border-top-width", "1px"),
  ...schemes.flatMap((scheme) => [
    looks(paper({ shadow: "xs" }), "box-shadow", visualReference[scheme].surfaceShadow, undefined, {
      scheme,
    }),
    looks(paper({ shadow: "sm" }), "box-shadow", visualReference[scheme].surfaceShadow, undefined, {
      scheme,
    }),
    looks(paper({ shadow: "md" }), "box-shadow", visualReference[scheme].overlayShadow, undefined, {
      scheme,
    }),
    looks(paper(), "background-color", visualReference[scheme].surface, undefined, { scheme }),
    looks(paper(), "color", visualReference[scheme].foreground, undefined, { scheme }),
    looks(
      paper({ withBorder: true }),
      "border-top-color",
      visualReference[scheme].border,
      undefined,
      {
        scheme,
      },
    ),
    looks(focusable, "outline-style", "solid", undefined, { scheme, state: "focus-visible" }),
    looks(focusable, "outline-width", statuses.focusRingWidth, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(focusable, "outline-color", visualReference[scheme].accent, undefined, {
      scheme,
      state: "focus-visible",
    }),
  ]),
];
