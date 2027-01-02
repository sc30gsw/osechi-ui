import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  overrides: [
    {
      files: ["packages/animated/src/**"],
      rules: { "osechi/no-raw-button": "error" },
    },
  ],
};
