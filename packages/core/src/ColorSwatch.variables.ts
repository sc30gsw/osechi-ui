import { defineVariables } from "#/src/variables.ts";

export const colorSwatchVariables = defineVariables("ColorSwatch", {
  "cs-radius": { kind: "length", scale: "radius", responsive: false },
  "cs-size": { kind: "length", responsive: false },
});
