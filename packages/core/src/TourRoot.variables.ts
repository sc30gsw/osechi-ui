import { defineVariables } from "#/src/variables.ts";

export const tourRootVariables = defineVariables("TourRoot", {
  "tour-z-index": { kind: "raw", responsive: false },
  "tour-overlay-color": { kind: "raw", responsive: false },
  "tour-tooltip-radius": { kind: "length", scale: "radius", responsive: false },
  "tour-tooltip-shadow": { kind: "raw", scale: "shadow", responsive: false },
  "tour-beacon-size": { kind: "length", responsive: false },
  "tour-beacon-color": { kind: "raw", responsive: false },
});
