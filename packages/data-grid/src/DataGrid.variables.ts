import { defineVariables } from "@osechi/core/authoring";

export const dataGridVariables = defineVariables("DataGrid", {
  "data-grid-border-color": { kind: "raw", scale: "color", responsive: false },
  "data-grid-height": { kind: "length", responsive: false },
  "data-grid-hover-color": { kind: "raw", scale: "color", responsive: false },
  "data-grid-min-height": { kind: "length", responsive: false },
  "data-grid-radius": { kind: "length", scale: "radius", responsive: false },
  "data-grid-selection-hit-area": { kind: "length", responsive: false },
  "data-grid-sticky-header-offset": { kind: "length", responsive: false },
  "data-grid-striped-color": { kind: "raw", scale: "color", responsive: false },
});
