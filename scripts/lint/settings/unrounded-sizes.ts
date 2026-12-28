import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  overrides: [
    {
      files: ["apps/playground/tests/**"],
      rules: { "osechi/no-unrounded-size": "error" },
    },
  ],
};
