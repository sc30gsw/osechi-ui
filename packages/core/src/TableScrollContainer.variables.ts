import { defineVariables } from "#/src/variables.ts";

export const tableScrollContainerVariables = defineVariables("TableScrollContainer", {
  "table-max-height": { kind: "length", responsive: false },
  "table-min-width": { kind: "length", responsive: false },
  "table-overflow": { kind: "raw", responsive: false },
});
