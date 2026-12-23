import { defineVariables } from "#/src/variables.ts";

export const modalContentVariables = defineVariables("ModalContent", {
  "modal-content-radius": { kind: "length", scale: "radius", responsive: false },
  "modal-content-shadow": { kind: "raw", scale: "shadow", responsive: false },
});
