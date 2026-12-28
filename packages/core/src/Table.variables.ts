import { defineVariables } from "#/src/variables.ts";

export const tableVariables = defineVariables("Table", {
  "table-border-color": { kind: "raw", scale: "color", responsive: false },
  "table-caption-side": { kind: "raw", responsive: false },
  "table-highlight-on-hover-color": { kind: "raw", scale: "color", responsive: false },
  "table-horizontal-spacing": { kind: "length", scale: "spacing", responsive: false },
  "table-layout": { kind: "raw", responsive: false },
  "table-sticky-header-offset": { kind: "length", responsive: false },
  "table-striped-color": { kind: "raw", scale: "color", responsive: false },
  "table-vertical-spacing": { kind: "length", scale: "spacing", responsive: false },
});
