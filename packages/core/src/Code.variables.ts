import { defineVariables } from "#/src/variables.ts";

export const codeVariables = defineVariables("Code", {
  "code-color": { kind: "raw", responsive: false },
  "code-bg": { kind: "raw", scale: "color", responsive: false },
});
