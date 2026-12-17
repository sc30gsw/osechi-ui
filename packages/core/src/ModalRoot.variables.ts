import { defineVariables } from "#/src/variables.ts";

export const modalRootVariables = defineVariables("ModalRoot", {
  "modal-size": { kind: "length", scale: "modal-size", responsive: false },
  "modal-radius": { kind: "length", scale: "radius", responsive: false },
  "mb-padding": { kind: "length", scale: "spacing", responsive: false },
  "mb-shadow": { kind: "raw", scale: "shadow", responsive: false },
  "mb-z-index": { kind: "raw", responsive: false },
  "modal-y-offset": { kind: "length", responsive: false },
  "modal-x-offset": { kind: "length", responsive: false },
});
