import { defineVariables } from "#/src/variables.ts";

export const qrCodeVariables = defineVariables("QRCode", {
  "qr-color": { kind: "raw", scale: "color", responsive: false },
  "qr-logo-fit": {
    kind: "raw",
    responsive: false,
    children: [
      {
        path: ["* :is([src],[srcset]):not(audio,embed,iframe,input,script,source,track,video)"],
        set: (own) => ({ display: "block", "object-fit": own, height: "100%", width: "100%" }),
      },
      {
        path: [
          "* :has(:is([src],[srcset]):not(audio,embed,iframe,input,script,source,track,video))",
        ],
        set: () => ({ height: "100%", width: "100%" }),
      },
    ],
  },
  "qr-size": { kind: "length", responsive: false },
});
