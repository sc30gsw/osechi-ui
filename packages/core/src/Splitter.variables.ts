import { defineVariables } from "#/src/variables.ts";

export const splitterVariables = defineVariables("Splitter", {
  "splitter-line-size": { kind: "length", responsive: false },
  "splitter-handle-color": { kind: "raw", scale: "color", responsive: false },
});
