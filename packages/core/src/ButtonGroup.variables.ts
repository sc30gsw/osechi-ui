import { defineVariables, joinedNeighbours } from "#/src/variables.ts";

export const buttonGroupVariables = defineVariables("ButtonGroup", {
  "button-border-width": {
    kind: "length",
    responsive: false,
    children: joinedNeighbours,
  },
});
