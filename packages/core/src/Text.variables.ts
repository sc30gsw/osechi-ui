import { defineVariables } from "#/src/variables.ts";

export const textVariables = defineVariables("Text", {
  "text-fz": { kind: "length", scale: "font-size", responsive: false },
  "text-lh": { kind: "length", scale: "line-height", responsive: false },
  "text-gradient": { kind: "raw", responsive: false },
  "text-line-clamp": { kind: "raw", responsive: false },
  "text-text-wrap": { kind: "raw", responsive: false },
});
