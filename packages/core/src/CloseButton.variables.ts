import { defineVariables } from "#/src/variables.ts";

export const closeButtonVariables = defineVariables("CloseButton", {
  "cb-icon-size": {
    kind: "length",
    responsive: false,
    children: [{ path: ['[aria-hidden="true"]'], set: (own) => ({ width: own, height: own }) }],
    keptUnstyled: true,
  },
  "cb-radius": { kind: "length", scale: "radius", responsive: false },
  "cb-size": { kind: "length", scale: "control-height", responsive: false },
});
