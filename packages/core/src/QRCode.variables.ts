import { defineVariables } from "#/src/variables.ts";

export const qrCodeVariables = defineVariables("QRCode", {
  "qr-color": { kind: "raw", scale: "color", responsive: false },
  "qr-logo-fit": {
    kind: "raw",
    responsive: false,
    children: [
      {
        path: ["*", "[src]"],
        set: (own) => ({ display: "block", height: "100%", "object-fit": own, width: "100%" }),
      },
    ],
  },
  "qr-size": { kind: "length", responsive: false },
});
