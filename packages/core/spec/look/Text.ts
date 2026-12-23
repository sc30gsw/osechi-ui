import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const text = (props: PropsOf<"Text"> = {}) => fixture("Text", props, "Body text");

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
];
