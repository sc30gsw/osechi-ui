import { defineVariables } from "#/src/variables.ts";

export const themeIconVariables = defineVariables("ThemeIcon", {
  "ti-radius": { kind: "length", scale: "radius", responsive: false },
  "ti-size": { kind: "length", responsive: false },
});
