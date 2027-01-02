import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  overrides: [
    {
      files: ["packages/*/src/**"],
      rules: { "osechi/no-childless-part-call": "error" },
    },
  ],
};
