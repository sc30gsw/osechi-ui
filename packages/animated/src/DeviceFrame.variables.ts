import { defineVariables } from "@osechi/core/authoring";

export const deviceFrameVariables = defineVariables("DeviceFrame", {
  "df-ratio": {
    kind: "raw",
    responsive: false,
    children: [
      {
        path: ["*", "*", ":is(img,video)"],
        set: () => ({ display: "block", height: "100%", "object-fit": "cover", width: "100%" }),
      },
    ],
  },
});
