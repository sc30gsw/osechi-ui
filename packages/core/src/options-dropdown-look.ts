import * as stylex from "@stylexjs/stylex";
import { compiledClass } from "#/src/part-sources.ts";

const styles = stylex.create({
  area: {
    marginInlineEnd: "calc(var(--combobox-padding) * -1)",
    minHeight: 0,
  },
  shared: {
    display: { default: null, '[data-floating-height="viewport"]': "flex" },
    flexDirection: "column",
  },
  option: {
    minHeight: {
      default: null,
      "@media (pointer: coarse)": "2.5rem",
    },
  },
});

const lookOf = (name: keyof typeof styles) => (unstyled: boolean | undefined) =>
  unstyled ? undefined : compiledClass(styles[name]);

export const scrollbarAtTheEdge = lookOf("area");
export const besideTheSearch = lookOf("shared");
export const roomForAFinger = lookOf("option");
