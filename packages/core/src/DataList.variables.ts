import { defineVariables } from "#/src/variables.ts";

export const dataListVariables = defineVariables("DataList", {
  "data-list-fz": { kind: "length", scale: "font-size", responsive: false },
  "data-list-lh": { kind: "length", scale: "line-height", responsive: false },
  "data-list-gap": { kind: "length", scale: "spacing", responsive: false },
  "data-list-label-width": { kind: "length", responsive: false },
});
