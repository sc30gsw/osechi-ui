import { defineVariables } from "#/src/variables.ts";

export const statVariables = defineVariables("Stat", {
  "stat-gap": { kind: "length", responsive: false },
  "stat-value-fz": { kind: "length", responsive: false },
  "stat-label-fz": { kind: "length", scale: "font-size", responsive: false },
  "stat-diff-fz": { kind: "length", scale: "font-size", responsive: false },
  "stat-icon-size": { kind: "length", responsive: false },
});
