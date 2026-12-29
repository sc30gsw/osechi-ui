import { defineVariables } from "#/src/variables.ts";

export const qrCodeVariables = defineVariables("QRCode", {
  "qr-color": { kind: "raw", scale: "color", responsive: false },
  "qr-size": { kind: "length", responsive: false },
});
