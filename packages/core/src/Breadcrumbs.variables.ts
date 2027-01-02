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
        path: ["[data-breadcrumbs-rest][data-styled]", "[data-expanded]"],
        set: () => ({ "background-color": "var(--ai-hover, var(--osechic-variant-hover))" }),
      },
      {
        path: ["[data-breadcrumbs-rest]"],
        set: () => ({
          "align-items": "center",
          "min-height": "1lh",
          position: "relative",
        }),
      },
      {
        path: ["[data-breadcrumbs-rest]", "*::after"],
        set: (own) => ({
          content: '""',
          position: "absolute",
          "inset-block": `min(0px, calc((100% - ${own} * 24 / 44) / 2))`,
          "inset-inline": "0px",
        }),
      },
      {
        media: "(pointer: coarse)",
        path: ["[data-breadcrumbs-rest]"],
        set: (own) => ({ "min-height": own }),
      },
      {
        media: "(pointer: coarse)",
        path: ["[data-breadcrumbs-rest]", "*::after"],
        set: (own) => ({
          "inset-block": `min(0px, calc((100% - ${own}) / 2))`,
          "inset-inline-end": `min(0px, calc(100% + 1px - ${own}))`,
        }),
      },
      {
        media: "(pointer: coarse)",
        path: ['[data-breadcrumbs-rest="end"]', "*::after"],
        set: (own) => ({ "inset-inline": `min(0px, calc(100% + 1px - ${own})) 0px` }),
      },
      {
        media: "(pointer: coarse)",
        path: [":is([data-breadcrumbs-item] > *):not([data-breadcrumb])"],
        set: (own) => ({
          "min-width": `calc(${own} * 20 / 44 - 2 * var(--bc-separator-margin, 0.25rem))`,
          "pointer-events": "none",
        }),
      },
    ],
  },
});
