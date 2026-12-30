import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  rules: {
    "import/no-default-export": "error",
  },
  overrides: [
    {
      files: [
        "vite.config.ts",
        "e2e.config.ts",
        "e2e.dev.config.ts",
        "e2e.agents.config.ts",
        "e2e.storybook.config.ts",
        ".source/workflows/*.ts",
        ".agents/skills/*/checks.ts",
        "e2e.stylex.config.ts",
        "apps/*/vite.config.ts",
        "apps/*/src/App.tsx",
        "apps/playground/src/Document.tsx",
        "apps/playground/src/middleware.ts",
        "apps/storybook/**/vite.config.ts",
        "apps/storybook/**/.storybook/*.ts",
        "apps/storybook/**/*.stories.tsx",
        "apps/storybook/tests/support/story-reporter.ts",
        "scripts/lint/osechi.ts",
        "stryker.config.mjs",
        "scripts/observed-tests-reporter.ts",
      ],
      rules: { "import/no-default-export": "off" },
    },
  ],
};
