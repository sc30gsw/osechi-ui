import { defineVariables } from "#/src/variables.ts";

export const toolbarVariables = defineVariables("Toolbar", {
  "toolbar-radius": { kind: "length", scale: "radius", responsive: false },
  "toolbar-toggle-size": { kind: "length", scale: "control-height", responsive: false },
});
