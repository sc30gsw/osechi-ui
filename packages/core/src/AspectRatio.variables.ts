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
      {
        path: ["*:not(canvas,embed,input,object)"],
        set: () => ({ "object-fit": "var(--image-object-fit, cover)" }),
      },
    ],
  },
});
