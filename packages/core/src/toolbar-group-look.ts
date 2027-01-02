import * as stylex from "@stylexjs/stylex";

export const toolbarGroupLook = stylex.create({
  root: {
    display: "flex",
    flexDirection: {
      default: "row",
      '[data-orientation="vertical"]': "column",
    },
  },
});
