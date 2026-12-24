import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const title = (props: PropsOf<"Title"> = {}) => fixture("Title", props, "A heading");

const headings = [
  { order: 1, fontSize: "2.25rem", lineHeight: "2.5rem", letterSpacing: "-0.9px" },
  { order: 2, fontSize: "1.875rem", lineHeight: "2.25rem", letterSpacing: "-0.75px" },
  { order: 3, fontSize: "1.5rem", lineHeight: "2rem", letterSpacing: "-0.6px" },
  { order: 4, fontSize: "1.25rem", lineHeight: "1.75rem", letterSpacing: "-0.5px" },
  { order: 5, fontSize: "1.125rem", lineHeight: "1.75rem", letterSpacing: "-0.45px" },
  { order: 6, fontSize: "1rem", lineHeight: "1.5rem", letterSpacing: "-0.4px" },
] as const;

export const titleLook: LookSpec = headings.flatMap(
  ({ order, fontSize, lineHeight, letterSpacing }) => [
    looks(title({ order }), "font-size", fontSize),
    looks(title({ order }), "line-height", lineHeight),
    looks(title({ order }), "font-weight", "600"),
    looks(title({ order }), "letter-spacing", letterSpacing),
  ],
);
