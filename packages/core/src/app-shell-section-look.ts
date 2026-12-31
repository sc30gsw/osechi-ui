import * as stylex from "@stylexjs/stylex";
import { appShellShape } from "#/src/app-shell-shape.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const inPage = '[data-mode="static"]';
const alt = '[data-layout="alt"]';

export const sideLook = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-body"],
    borderColor: {
      default: tokens["--osechi-color-separator"],
      [appShellShape.forcedColors]: "CanvasText",
    },
    borderStyle: "solid",
    borderWidth: 0,
    boxSizing: "border-box",
    flexDirection: "column",
    gridRow: {
      default: null,
      [inPage]: { default: "2", [alt]: "1 / -1" },
    },
    top: { default: "var(--app-shell-header-offset)", [alt]: 0 },
    transitionDuration: appShellShape.duration,
    transitionProperty: {
      default: "transform, visibility, top, height",
      [appShellShape.reducedMotion]: "none",
    },
    transitionTimingFunction: appShellShape.easing,
  },
});

export const barLook = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-body"],
    borderColor: {
      default: tokens["--osechi-color-separator"],
      [appShellShape.forcedColors]: "CanvasText",
    },
    borderStyle: "solid",
    borderWidth: 0,
    boxSizing: "border-box",
    gridColumn: {
      default: null,
      [inPage]: { default: "1 / -1", [alt]: "2" },
    },
    insetInline: 0,
    marginInlineEnd: {
      default: 0,
      [alt]: { default: "var(--app-shell-aside-offset)", [inPage]: 0 },
    },
    marginInlineStart: {
      default: 0,
      [alt]: { default: "var(--app-shell-navbar-offset)", [inPage]: 0 },
    },
    position: { default: "fixed", [inPage]: "sticky" },
    transitionDuration: appShellShape.duration,
    transitionProperty: {
      default: "transform, visibility, margin-inline",
      [appShellShape.reducedMotion]: "none",
    },
    transitionTimingFunction: appShellShape.easing,
  },
});
