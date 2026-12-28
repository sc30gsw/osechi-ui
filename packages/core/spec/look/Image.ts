import { fixture, looks, radiusLengths, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const image = (props: Parameters<typeof fixture<"Image">>[1] = {}) =>
  fixture("Image", { alt: "A tea house", ...props });

const focusable = unbuilt("Image", { alt: "A tea house", tabindex: 0 });

export const imageLook: LookSpec = [
  looks(image(), "border-top-left-radius", "0px"),
  looks(image({ radius: "md" }), "border-top-left-radius", radiusLengths.md),
  looks(focusable, "outline-style", "none"),
  ...schemes.flatMap((scheme) => [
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
