import { defineVariables } from "#/src/variables.ts";

export const breadcrumbsVariables = defineVariables("Breadcrumbs", {
  "bc-separator-margin": { kind: "length", scale: "spacing", responsive: false },
  "bc-target": {
    kind: "length",
    responsive: false,
    children: [
      ...(
        [
          ["[data-breadcrumb]"],
          ["[data-breadcrumbs-line]", "[data-breadcrumbs-item]", "[data-breadcrumb]"],
        ] as const
      ).flatMap(
        (breadcrumb) =>
          [
            {
              media: "(pointer: coarse)",
              path: [
                ...breadcrumb,
                ":is(:any-link, :enabled):is(:not([data-variant]), [data-underline])",
              ],
              set: (own: string) => ({
                "align-content": "center",
                "min-height": own,
                "min-width": `calc(${own} * 24 / 44)`,
                "text-align": "center",
              }),
            },
            {
              media: "(pointer: coarse)",
              path: [
                ...breadcrumb,
                ":is(:any-link, :enabled):is(:not([data-variant]), [data-underline]):active",
              ],
              set: () => ({ opacity: "0.7" }),
            },
          ] as const,
      ),
      {
        media: "(pointer: coarse)",
        path: ["[data-breadcrumbs-line]", "*", "[data-breadcrumbs-rest]", "*"],
        set: (own) => ({ "min-height": own, "min-width": own }),
      },
    ],
  },
});
