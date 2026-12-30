import * as stylex from "@stylexjs/stylex";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const forcedColors = "@media (forced-colors: active)";

export const tooltipLook = stylex.create({
  root: {
    "--link-color": "currentColor",
    "--tooltip-bg": tokens["--osechi-color-tooltip"],
    "--tooltip-color": tokens["--osechi-color-tooltip-foreground"],
    "--tooltip-radius": "initial",
    backgroundColor: "var(--tooltip-bg)",
    borderRadius: `var(--tooltip-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-xl"]})))`,
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    color: "var(--tooltip-color)",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    lineHeight: tokens["--osechi-line-height-xs"],
    outline: { default: null, [forcedColors]: "0.0625rem solid CanvasText" },
    overflow: "visible",
    overflowWrap: { default: null, "[data-multiline]": "anywhere" },
    padding: tokens["--osechi-spacing-xs"],
    width: "max-content",
    whiteSpace: { default: "nowrap", "[data-multiline]": "normal" },
  },
});

const widestWrapped = "min(20rem, calc(100vw - 1rem))";

export function wrappedWidth(given: {
  readonly multiline: boolean;
  readonly w?: unknown;
  readonly maw?: unknown;
}): { readonly "max-width"?: string } {
  const isFree = given.w === undefined && given.maw === undefined;
  return given.multiline && isFree ? { "max-width": widestWrapped } : {};
}

export type PlacedByTheTooltip = {
  m?: never;
  mx?: never;
  my?: never;
  mt?: never;
  mb?: never;
  ml?: never;
  mr?: never;
  ms?: never;
  me?: never;
  mis?: never;
  mie?: never;
  pos?: never;
  inset?: never;
  top?: never;
  left?: never;
  bottom?: never;
  right?: never;
};
