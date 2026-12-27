import { defineVariables } from "#/src/variables.ts";

export const switchVariables = defineVariables("Switch", {
  "switch-height": { kind: "length", responsive: false },
  "switch-radius": { kind: "length", scale: "radius", responsive: false },
  "switch-text-size": { kind: "length", scale: "font-size", responsive: false },
});
