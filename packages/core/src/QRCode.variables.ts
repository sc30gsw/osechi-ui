import { defineVariables } from "#/src/variables.ts";

const image = ":is([src],[srcset]):not(audio,embed,iframe,input,script,source,track,video)";
const wholePlace = { height: "100%", width: "100%" };

export const qrCodeVariables = defineVariables("QRCode", {
  "qr-color": { kind: "raw", scale: "color", responsive: false },
  "qr-logo-fit": {
    kind: "raw",
    responsive: false,
    children: [
      {
        path: [`* ${image}`],
        set: (own) => ({ display: "block", "object-fit": own, ...wholePlace }),
      },
      { path: [`* :has(${image})`], set: () => wholePlace },
    ],
  },
  "qr-size": { kind: "length", responsive: false },
});
