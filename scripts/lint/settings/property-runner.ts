import type { LintSettings } from "#/scripts/lint/settings.ts";

const propertyRunner = "tests/support/properties.ts";

export const settings: LintSettings = {
  rules: {
    "osechi/no-fast-check-runner": "error",
  },
  overrides: [
    {
      files: [propertyRunner],
      rules: { "osechi/no-fast-check-runner": "off" },
    },
  ],
};
