import { defineVariables } from "#/src/variables.ts";

export const floatingWindowVariables = defineVariables("FloatingWindow", {
  "floating-window-z-index": { kind: "raw", responsive: false },
  "floating-window-width": { kind: "raw", responsive: false },
  "floating-window-height": { kind: "raw", responsive: false },
  "floating-window-min-width": { kind: "raw", responsive: false },
  "floating-window-max-width": { kind: "raw", responsive: false },
  "floating-window-min-height": { kind: "raw", responsive: false },
  "floating-window-max-height": { kind: "raw", responsive: false },
});
