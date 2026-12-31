import * as stylex from "@stylexjs/stylex";

export const pressable = stylex.defineConsts({
  elements: ":any-link, :enabled:not(fieldset, input, textarea, select, option, optgroup)",
  locked: '[data-disabled], [aria-disabled="true"]',
});

const strongerMuted =
  "color-mix(in oklab, var(--osechi-color-muted) 90%, var(--osechi-color-text))";

export const pressedMuted = stylex.defineConsts({ mix: strongerMuted });

export const pressedColors = stylex.defineVars({
  "--osechic-muted-on-press": `light-dark(${strongerMuted}, ${strongerMuted})`,
});
