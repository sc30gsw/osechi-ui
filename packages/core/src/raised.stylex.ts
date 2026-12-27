import * as stylex from "@stylexjs/stylex";

export const raised = stylex.defineConsts({
  shadow:
    "0 0 0 0.0625rem color-mix(in oklab, var(--osechi-color-raised-shadow) 50%, transparent), 0 0.0625rem 0.125rem 0 var(--osechi-color-raised-shadow), 0 0.125rem 0.25rem -0.0625rem var(--osechi-color-raised-shadow)",
  clippedAtTheLeft: "inset(-100vmax -100vmax -100vmax 0)",
  clippedAtTheRight: "inset(-100vmax 0 -100vmax -100vmax)",
  clippedAtTheTop: "inset(0 -100vmax -100vmax)",
});
