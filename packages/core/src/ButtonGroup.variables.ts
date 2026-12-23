import { defineVariables } from "#/src/variables.ts";

export const buttonGroupVariables = defineVariables("ButtonGroup", {
  "button-border-width": {
    kind: "length",
    responsive: false,
    children: [
      {
        when: '[data-orientation="horizontal"]',
        path: ["*:not(:last-child)"],
        set: (own) => ({
          "border-end-end-radius": "0px",
          "border-start-end-radius": "0px",
          "border-inline-end-width": own,
        }),
      },
      {
        when: '[data-orientation="horizontal"]',
        path: ["*:not(:first-child)"],
        set: (own) => ({
          "border-start-start-radius": "0px",
          "border-end-start-radius": "0px",
          "border-inline-start-width": own,
          "margin-inline-start": `calc(${own} * -1)`,
        }),
      },
      {
        when: '[data-orientation="vertical"]',
        path: ["*:not(:last-child)"],
        set: (own) => ({
          "border-end-start-radius": "0px",
          "border-end-end-radius": "0px",
          "border-block-end-width": own,
        }),
      },
      {
        when: '[data-orientation="vertical"]',
        path: ["*:not(:first-child)"],
        set: (own) => ({
          "border-start-start-radius": "0px",
          "border-start-end-radius": "0px",
          "border-block-start-width": own,
          "margin-block-start": `calc(${own} * -1)`,
        }),
      },
      {
        path: ["*:focus-visible"],
        set: () => ({ "z-index": "1" }),
      },
    ],
  },
});
