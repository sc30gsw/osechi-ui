import { defineVariables } from "#/src/variables.ts";

export const aspectRatioVariables = defineVariables("AspectRatio", {
  "ar-ratio": {
    kind: "raw",
    responsive: false,
    children: [
      {
        path: ["*:not(style)"],
        set: (own) => ({ "aspect-ratio": own, "box-sizing": "border-box", width: "100%" }),
      },
      { path: ["img"], set: () => ({ "object-fit": "cover" }) },
      { path: ["video"], set: () => ({ "object-fit": "cover" }) },
    ],
  },
});
