import * as stylex from "@stylexjs/stylex";
import { tokens } from "#/src/tokens.stylex.ts";

export const tourRootLook = stylex.create({
  root: {
    "--tour-beacon-color": "initial",
    "--tour-beacon-size": "initial",
    "--tour-color": "var(--osechic-shade-filled)",
    "--tour-overlay-color": tokens["--osechi-color-backdrop"],
    "--tour-tooltip-radius": "initial",
    "--tour-tooltip-shadow": "initial",
    "--tour-z-index": "10000",
    backgroundColor: "transparent",
    borderStyle: "none",
    borderWidth: 0,
    color: tokens["--osechi-color-text"],
    fontFamily: tokens["--osechi-font-family"],
    height: "auto",
    inset: 0,
    margin: 0,
    maxHeight: "none",
    maxWidth: "none",
    overflow: "visible",
    padding: 0,
    pointerEvents: "none",
    position: "fixed",
    width: "auto",
    zIndex: "var(--tour-z-index)",
  },
});
