import { defineVariables } from "#/src/variables.ts";

export const imageVariables = defineVariables("Image", {
  "image-object-fit": { kind: "raw", responsive: false },
  "image-radius": { kind: "length", scale: "radius", responsive: false },
});
