import { defineVariables } from "#/src/variables.ts";

export const marqueeVariables = defineVariables("Marquee", {
  "marquee-duration": { kind: "raw", responsive: false },
  "marquee-fade-color": { kind: "raw", responsive: false },
  "marquee-fade-size": { kind: "length", responsive: false },
  "marquee-gap": { kind: "length", scale: "spacing", responsive: false },
  "marquee-repeat": { kind: "raw", responsive: false },
});
