import * as stylex from "@stylexjs/stylex";

export const raised = stylex.defineConsts({
  shadow:
    "0 0 0 0.0625rem color-mix(in oklab, var(--osechi-color-raised-shadow) 50%, transparent), 0 0.0625rem 0.125rem 0 var(--osechi-color-raised-shadow), 0 0.125rem 0.25rem -0.0625rem var(--osechi-color-raised-shadow)",
  reach: "0.5rem",
  exceptAtTheLeft: "inset(-100vmax -100vmax -100vmax var(--joined-shadow-reach))",
  exceptAtTheRight: "inset(-100vmax var(--joined-shadow-reach) -100vmax -100vmax)",
  exceptAtTheTop: "inset(var(--joined-shadow-reach) -100vmax -100vmax)",
  exceptAtTheBottom: "inset(-100vmax -100vmax var(--joined-shadow-reach))",
  onlyAtTheTopAndBottom: "inset(-100vmax var(--joined-shadow-reach))",
  onlyAtTheSides: "inset(var(--joined-shadow-reach) -100vmax)",
});
