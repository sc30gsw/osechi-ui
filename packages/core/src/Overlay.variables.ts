import { defineVariables } from "#/src/variables.ts";

export const overlayVariables = defineVariables("Overlay", {
  "overlay-color": { kind: "raw", responsive: false },
  "overlay-gradient": { kind: "raw", responsive: false },
  "overlay-opacity": { kind: "raw", responsive: false },
  "overlay-filter": { kind: "raw", responsive: false },
  "overlay-radius": { kind: "length", scale: "radius", responsive: false },
  "overlay-z-index": { kind: "raw", responsive: false },
});
