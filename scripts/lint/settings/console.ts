import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  rules: {
    "no-console": "error",
  },
  overrides: [
    {
      files: ["scripts/**", "packages/*/build.mjs"],
      rules: { "no-console": "off" },
    },
    {
      files: [
        "packages/core/src/development-warning.ts",
        "packages/primitives/src/internal-storage.ts",
      ],
      rules: { "no-console": ["error", { allow: ["warn"] }] },
    },
    {
      files: ["packages/primitives/src/create-logger.ts"],
      rules: { "no-console": ["error", { allow: ["log"] }] },
    },
  ],
};
