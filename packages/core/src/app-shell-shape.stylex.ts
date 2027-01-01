import * as stylex from "@stylexjs/stylex";

export const appShellShape = stylex.defineConsts({
  betweenBars: "calc(100dvh - var(--app-shell-header-offset) - var(--app-shell-footer-space))",
  overTheBars: "calc(var(--app-shell-z-index) + 1)",
  overWhatScrolls: "max(1, var(--app-shell-z-index))",
  underTheBars: "max(0, calc(var(--app-shell-z-index) - 1))",
  forcedColors: "@media (forced-colors: active)",
  reducedMotion: "@media (prefers-reduced-motion: reduce)",
  border: "0.0625rem",
  duration: "var(--app-shell-transition-duration)",
  easing: "var(--app-shell-transition-timing-function)",
});
