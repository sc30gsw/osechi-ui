import * as stylex from "@stylexjs/stylex";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const padding = `var(--mb-padding, calc(1.5 * ${tokens["--osechi-spacing-md"]}))`;
const roomForFocusRing = `min(${focusRing.width} + ${focusRing.outside}, ${padding} / 2)`;

export const dialogHeaderLook = stylex.create({
  root: {
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-overlay"],
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    justifyContent: "space-between",
    padding,
    paddingBlockEnd: `calc(${padding} / 2 - ${roomForFocusRing})`,
    flex: "0 0 auto",
    top: { default: null, "[data-sticky]": 0 },
    zIndex: 1000,
  },
});
