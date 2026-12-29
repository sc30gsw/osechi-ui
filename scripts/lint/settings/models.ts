import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  overrides: [
    {
      files: ["formal/**/*.tla.ts"],
      rules: { "no-unassigned-vars": "off" },
    },
  ],
};
