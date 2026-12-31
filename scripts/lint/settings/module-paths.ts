import type { LintSettings } from "#/scripts/lint/settings.ts";

const e2eModules = [
  "**/*.e2e.ts",
  "apps/playground/tests/support/e2e-playground.ts",
  "apps/playground/tests/support/readiness.ts",
  "apps/playground/tests/support/targets.ts",
  "tests/support/console-recorder.ts",
  "tests/support/development-diagnostics-service.ts",
  "tests/support/development-e2e-config.ts",
  "tests/support/e2e-files.ts",
  "e2e.dev.config.ts",
  "e2e.agents.config.ts",
  "e2e.storybook.config.ts",
  "e2e.stylex.config.ts",
];

export const settings: LintSettings = {
  rules: {
    "import/no-duplicates": "error",
  },
  overrides: [
    {
      files: e2eModules,
      rules: {
        "import/extensions": ["error", "always", { ignorePackages: true }],
        "import/no-duplicates": ["error", { preferInline: true }],
      },
    },
  ],
};
