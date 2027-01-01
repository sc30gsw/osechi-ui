import * as stylex from "@stylexjs/stylex";
import { paginationLook } from "#/src/pagination-look.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

export const edgeLook = stylex.create({
  root: {},
  icon: {
    alignItems: "center",
    display: "flex",
    height: paginationLook.iconSize,
    justifyContent: "center",
    transform: {
      default: null,
      [`:is(${writingDirection.rightToLeft})`]: "scaleX(-1)",
    },
    width: paginationLook.iconSize,
  },
});
