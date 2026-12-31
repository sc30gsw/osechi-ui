import { defineVariables } from "#/src/variables.ts";

export const blockquoteVariables = defineVariables("Blockquote", {
  "bq-bd": { kind: "raw", responsive: false },
  "bq-icon-color": { kind: "raw", responsive: false },
  "bq-icon-contrast": { kind: "raw", responsive: false },
  "bq-icon-size": { kind: "length", responsive: false },
  "bq-text-wrap": { kind: "raw", responsive: false },
});
