import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";

const mark = (props: Parameters<typeof fixture<"Mark">>[1] = {}) => fixture("Mark", props, "Text");

export const markLook: LookSpec = [
  looks(mark(), "background-color", "oklch(0.7819 0.1585 72.33 / 0.2)", undefined, {
    scheme: "light",
  }),
  looks(mark(), "background-color", "oklch(0.666 0.1588 58.32)", undefined, { scheme: "dark" }),
  looks(mark(), "color", "#000", undefined, { scheme: "light" }),
  looks(mark(), "color", "#000", undefined, { scheme: "dark" }),
  looks(mark({ color: "blue" }), "color", "#fff", undefined, { scheme: "dark" }),
];
