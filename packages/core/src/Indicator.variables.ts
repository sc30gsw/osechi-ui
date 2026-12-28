import { defineVariables } from "#/src/variables.ts";

export const indicatorVariables = defineVariables("Indicator", {
  "indicator-size": { kind: "length", responsive: false },
  "indicator-radius": { kind: "length", scale: "radius", responsive: false },
  "indicator-z-index": { kind: "raw", responsive: false },
  "indicator-top": { kind: "length", responsive: false },
  "indicator-bottom": { kind: "length", responsive: false },
  "indicator-left": { kind: "length", responsive: false },
  "indicator-right": { kind: "length", responsive: false },
  "indicator-translate-x": { kind: "raw", responsive: false },
  "indicator-translate-y": { kind: "raw", responsive: false },
});
