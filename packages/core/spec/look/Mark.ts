import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const mark = (props: PropsOf<"Mark"> = {}) => fixture("Mark", props, "Text");

export const markLook: LookSpec = [
  looks(mark(), "background-color", "oklch(0.7819 0.1585 72.33 / 0.2)", undefined, {
    scheme: "light",
  }),
  looks(mark(), "background-color", "oklch(0.8203 0.1388 76.34 / 0.28)", undefined, {
    scheme: "dark",
  }),
  looks(mark(), "color", "#000", undefined, { scheme: "light" }),
  looks(mark(), "color", "#fff", undefined, { scheme: "dark" }),
  looks(mark({ color: "blue" }), "color", "#fff", undefined, { scheme: "dark" }),
  looks(mark(), "border-top-left-radius", "0.25rem"),
];
