import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  rules: {
    "typescript/no-deprecated": [
      "error",
      {
        allow: [
          {
            from: "lib",
            name: [
              "addListener",
              "cancelBubble",
              "event",
              "execCommand",
              "keyCode",
              "removeListener",
              "write",
            ],
          },
          { from: "package", package: "@solidjs/signals", name: "createTrackedEffect" },
        ],
      },
    ],
  },
};
