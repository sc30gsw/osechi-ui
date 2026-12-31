import * as stylex from "@stylexjs/stylex";

export const appShellShape = stylex.defineConsts({
  betweenBars: "calc(100dvh - var(--app-shell-header-offset) - var(--app-shell-footer-space))",
  forcedColors: "@media (forced-colors: active)",
  reducedMotion: "@media (prefers-reduced-motion: reduce)",
  border: "0.0625rem",
  duration: "var(--app-shell-transition-duration)",
  easing: "var(--app-shell-transition-timing-function)",
});
