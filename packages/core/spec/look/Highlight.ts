import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const highlight = (props: Partial<PropsOf<"Highlight">> = {}) =>
  fixture("Highlight", { highlight: "text", ...props }, "Some text");

export const highlightLook: LookSpec = [
  looks(highlight(), "font-size", "1rem"),
  looks(highlight(), "line-height", "1.5rem"),
  looks(highlight(), "font-weight", "400"),
  looks(highlight({ size: "sm" }), "font-size", "0.875rem"),
  ...schemes.map((scheme) =>
    looks(
      highlight({ c: "var(--osechi-color-text)" }),
      "color",
      visualReference[scheme].foreground,
      undefined,
      { scheme },
    ),
  ),
];
