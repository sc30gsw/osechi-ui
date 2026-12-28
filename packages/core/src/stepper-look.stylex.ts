import * as stylex from "@stylexjs/stylex";

export const stepperLook = stylex.defineConsts({
  color: "var(--step-color, var(--stepper-color))",
  colorPressed: "var(--osechic-shade-filled-hover)",
  completedText: "var(--step-contrast-color, var(--stepper-contrast-color))",
  fontSize: "var(--stepper-fz)",
  halfALine: "calc(var(--osechi-spacing-xs) / 2)",
  iconSize: "var(--step-icon-size, var(--stepper-icon-size))",
  line: "0.125rem",
  lineColor: "var(--osechi-color-border)",
});
