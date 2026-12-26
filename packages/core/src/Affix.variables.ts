import { defineVariables } from "#/src/variables.ts";

export const affixVariables = defineVariables("Affix", {
  "affix-z-index": { kind: "raw", responsive: false },
  "affix-top": { kind: "length", scale: "spacing", responsive: false },
  "affix-left": { kind: "length", scale: "spacing", responsive: false },
  "affix-bottom": { kind: "length", scale: "spacing", responsive: false },
  "affix-right": { kind: "length", scale: "spacing", responsive: false },
});
