import { defineVariables } from "#/src/variables.ts";

export const toggleVariables = defineVariables("Toggle", {
  "toggle-radius": { kind: "length", scale: "radius", responsive: false },
  "toggle-size": { kind: "length", scale: "control-height", responsive: false },
});
