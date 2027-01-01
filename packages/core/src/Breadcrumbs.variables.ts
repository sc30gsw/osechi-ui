import { defineVariables } from "#/src/variables.ts";

export const breadcrumbsVariables = defineVariables("Breadcrumbs", {
  "bc-separator-margin": { kind: "length", scale: "spacing", responsive: false },
  "bc-target": {
    kind: "length",
    responsive: false,
    children: [
      {
        media: "(pointer: coarse)",
        path: [
          "[data-breadcrumb]",
          ":is(:any-link, :enabled):is(:not([data-variant]), [data-underline])",
        ],
        set: (own) => ({
          "align-content": "center",
          "min-height": own,
          "min-width": `calc(${own} * 24 / 44)`,
          "text-align": "center",
        }),
      },
      {
        media: "(pointer: coarse)",
        path: [
          "[data-breadcrumb]",
          ":is(:any-link, :enabled):is(:not([data-variant]), [data-underline]):active",
        ],
        set: () => ({ opacity: "0.7" }),
      },
      {
        media: "(pointer: coarse)",
        path: [
          "[data-breadcrumbs-row] [data-breadcrumb]",
          ":is(:any-link, :enabled):is(:not([data-variant]), [data-underline])",
        ],
        set: (own) => ({
          "align-content": "center",
          "min-height": own,
          "min-width": `calc(${own} * 24 / 44)`,
          "text-align": "center",
        }),
      },
      {
        media: "(pointer: coarse)",
        path: [
          "[data-breadcrumbs-row] [data-breadcrumb]",
          ":is(:any-link, :enabled):is(:not([data-variant]), [data-underline]):active",
        ],
        set: () => ({ opacity: "0.7" }),
      },
      {
        media: "(pointer: coarse)",
        path: ["[data-breadcrumbs-row]", "[data-breadcrumbs-rest]", "*"],
        set: (own) => ({ "min-height": own, "min-width": own }),
      },
    ],
  },
});
