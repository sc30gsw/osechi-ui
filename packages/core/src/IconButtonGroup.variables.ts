import { defineVariables, joinedNeighbours } from "#/src/variables.ts";

export const iconButtonGroupVariables = defineVariables("IconButtonGroup", {
  "ai-border-width": {
    kind: "length",
    responsive: false,
    children: joinedNeighbours,
  },
});
