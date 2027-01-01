import * as stylex from "@stylexjs/stylex";
import { withSharedLook } from "#/src/shared-look.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { toggleLook } from "#/src/toggle-look.ts";

const finger = "@media (pointer: coarse)";
const inARow = '[data-joined="horizontal"]';
const inAColumn = '[data-joined="vertical"]';
const isAfterAnother = ":not(:first-child)";
const isBeforeAnother = ":not(:last-child)";

const own = stylex.create({
  root: {
    "--toggle-active-bg": "var(--toolbar-toggle-active-bg)",
    "--toggle-active-color": "var(--toolbar-toggle-active-color)",
    "--toggle-active-hover": "var(--toolbar-toggle-active-hover)",
    "--toggle-size": "var(--toolbar-toggle-size)",
    borderRadius: "var(--toolbar-toggle-radius)",
    borderEndEndRadius: {
      default: null,
      [`${inARow}${isBeforeAnother}`]: 0,
      [`${inAColumn}${isBeforeAnother}`]: 0,
    },
    borderEndStartRadius: {
      default: null,
      [`${inARow}${isAfterAnother}`]: 0,
      [`${inAColumn}${isBeforeAnother}`]: 0,
    },
    borderStartEndRadius: {
      default: null,
      [`${inARow}${isBeforeAnother}`]: 0,
      [`${inAColumn}${isAfterAnother}`]: 0,
    },
    borderStartStartRadius: {
      default: null,
      [`${inARow}${isAfterAnother}`]: 0,
      [`${inAColumn}${isAfterAnother}`]: 0,
    },
    minHeight: {
      default: `max(${targetSize.minimum}, var(--toggle-size))`,
      [finger]: "max(2.5rem, var(--toggle-size))",
    },
    minWidth: {
      default: `max(${targetSize.minimum}, var(--toggle-size))`,
      [finger]: "max(2.5rem, var(--toggle-size))",
    },
    transform: {
      default: null,
      ":active:not([data-disabled], [data-joined])": "scale(0.97)",
    },
    zIndex: { default: null, ":focus-visible": 1 },
    "::before": {
      backgroundColor: "currentColor",
      content: { default: null, [`[data-joined]${isAfterAnother}`]: '""' },
      height: { default: null, [inAColumn]: "0.0625rem" },
      insetBlock: { default: "25%", [inAColumn]: "-0.0625rem auto" },
      insetInline: { default: "-0.0625rem auto", [inAColumn]: "25%" },
      opacity: 0.15,
      pointerEvents: "none",
      position: "absolute",
      width: { default: "0.0625rem", [inAColumn]: "auto" },
    },
  },
});

export const toolbarToggleLook = withSharedLook(toggleLook, own);
