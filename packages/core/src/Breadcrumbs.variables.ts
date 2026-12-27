import { defineVariables } from "#/src/variables.ts";

export const breadcrumbsVariables = defineVariables("Breadcrumbs", {
  "bc-separator-margin": { kind: "length", scale: "spacing", responsive: false },
  "bc-target": {
    kind: "raw",
    responsive: false,
    children: [
      {
        path: [
          "[data-breadcrumb]",
          ":is(:any-link, :enabled):is(:not([data-variant]), [data-underline])",
        ],
        set: (own) => ({
          "align-content": "center",
          "min-height": own,
          "min-width": `min(${own}, 1.5rem)`,
          "text-align": "center",
        }),
      },
      {
        path: [
          "[data-breadcrumb]",
          ":is(:any-link, :enabled):is(:not([data-variant]), [data-underline]):active",
        ],
        set: () => ({ opacity: "0.7" }),
      },
    ],
  },
});
