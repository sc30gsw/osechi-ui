import { defineVariables } from "#/src/variables.ts";

export const backgroundImageVariables = defineVariables("BackgroundImage", {
  "background-image-radius": { kind: "length", scale: "radius", responsive: false },
});
