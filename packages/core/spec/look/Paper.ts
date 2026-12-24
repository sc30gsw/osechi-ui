import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const paper = (props: Parameters<typeof fixture<"Paper">>[1] = {}) =>
  fixture("Paper", props, "Content");

const focusable = unbuilt("Paper", { component: "a", href: "#paper" }, "Content");

export const paperLook: LookSpec = [
  looks(paper(), "border-top-left-radius", "1.5rem"),
  looks(paper({ withBorder: true }), "border-top-width", "1px"),
  looks(
    paper({ shadow: "md" }),
    "box-shadow",
    "0 2px 8px 0 oklch(0 0 0 / 0.06), 0 -6px 12px 0 oklch(0 0 0 / 0.03), 0 14px 28px 0 oklch(0 0 0 / 0.08)",
  ),
  ...schemes.flatMap((scheme) => [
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
