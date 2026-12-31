import { defineVariables } from "#/src/variables.ts";

const size = { kind: "length", responsive: true } as const;
const place = { kind: "raw", responsive: true } as const;

export const appShellVariables = defineVariables("AppShell", {
  "app-shell-aside-display": place,
  "app-shell-aside-handle": place,
  "app-shell-aside-height": place,
  "app-shell-aside-offset": size,
  "app-shell-aside-position": place,
  "app-shell-aside-transform": place,
  "app-shell-aside-visibility": place,
  "app-shell-aside-width": size,
  "app-shell-footer-height": size,
  "app-shell-footer-offset": size,
  "app-shell-footer-transform": { kind: "raw", responsive: false },
  "app-shell-footer-visibility": { kind: "raw", responsive: false },
  "app-shell-header-height": size,
  "app-shell-header-offset": size,
  "app-shell-header-transform": { kind: "raw", responsive: false },
  "app-shell-header-visibility": { kind: "raw", responsive: false },
  "app-shell-navbar-display": place,
  "app-shell-navbar-handle": place,
  "app-shell-navbar-height": place,
  "app-shell-navbar-offset": size,
  "app-shell-navbar-position": place,
  "app-shell-navbar-transform": place,
  "app-shell-navbar-visibility": place,
  "app-shell-navbar-width": size,
  "app-shell-padding": { kind: "length", scale: "spacing", responsive: true },
  "app-shell-transition-duration": { kind: "raw", responsive: false },
  "app-shell-transition-timing-function": { kind: "raw", responsive: false },
  "app-shell-z-index": { kind: "raw", responsive: false },
});
