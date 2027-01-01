import { defineVariables } from "@osechi/core/authoring";

export const expandingStatusVariables = defineVariables("ExpandingStatus", {
  "expanding-status-duration": { kind: "raw", responsive: false },
  "expanding-status-height": { kind: "length", scale: "control-height", responsive: false },
  "expanding-status-radius": { kind: "length", scale: "radius", responsive: false },
});
