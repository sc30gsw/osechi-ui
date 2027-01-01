import * as stylex from "@stylexjs/stylex";
import { fieldOnASurface } from "#/src/field-ground.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { treeLines } from "#/src/tree-lines.stylex.ts";

export const treeRowLook = stylex.create({
  label: {
    "--osechi-input-grey-ground": fieldOnASurface.onGrey,
    alignItems: "center",
    borderRadius: tokens["--osechi-radius-2xl"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: tokens["--osechi-cursor-type"],
    display: "flex",
    fontSize: tokens["--osechi-font-size-sm"],
    gap: "0.75rem",
    lineHeight: 1.43,
    minHeight: treeLines.row,
    overflowWrap: "anywhere",
    paddingBlock: "0.375rem",
    paddingInlineEnd: treeLines.edge,
    paddingInlineStart: treeLines.start,
    position: "relative",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
  },
});
