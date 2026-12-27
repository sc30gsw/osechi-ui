import { defineVariables } from "#/src/variables.ts";

export const pinInputVariables = defineVariables("PinInput", {
  "pin-input-gap": { kind: "length", scale: "spacing", responsive: false },
  "pin-input-size": { kind: "length", responsive: false },
});
