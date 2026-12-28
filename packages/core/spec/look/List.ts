import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const list = (props: PropsOf<"List"> = {}) =>
  fixture("List", props, [fixture("ListItem", {}, "First"), fixture("ListItem", {}, "Second")]);

const steps = [
  ["xs", "0.75rem", "1rem"],
  ["sm", "0.875rem", "1.25rem"],
  ["md", "1rem", "1.5rem"],
  ["lg", "1.125rem", "1.75rem"],
  ["xl", "1.25rem", "1.75rem"],
] as const;

export const listLook: LookSpec = [
  looks(list(), "font-size", "1rem"),
  looks(list(), "line-height", "1.5rem"),
  looks(list(), "padding-inline-start", "1.5rem"),
  looks(list({ withPadding: true }), "padding-inline-start", "2.5rem"),
  ...steps.flatMap(([size, fontSize, lineHeight]) => [
    looks(list({ size }), "font-size", fontSize),
    looks(list({ size }), "line-height", lineHeight),
  ]),
];
