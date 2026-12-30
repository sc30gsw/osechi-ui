import { defineVariables } from "#/src/variables.ts";

export const rollingNumberVariables = defineVariables("RollingNumber", {
  "rn-duration": { kind: "raw", responsive: false },
  "rn-timing-function": { kind: "raw", responsive: false },
});
