import { skillChecks } from "#/scripts/skill-checks.ts";
import { storyFiles } from "#/scripts/story-files.ts";

const quickFiles = [
  "packages/core/tests/token-contrast.test.ts",
  "packages/core/tests/color-scheme.test.tsx",
  "packages/core/tests/build-output.test.ts",
  "tests/tokens-per-scheme.test.ts",
  "apps/playground/tests/color-scheme.test.ts",
  "apps/storybook/tests/broken-stories.test.ts",
  "apps/storybook/tests/stories-in-verify.test.ts",
];

export default skillChecks({
  run: [
    { tool: "vitest", files: quickFiles, seed: 1 },
    { tool: "vitest", files: storyFiles, projects: ["stories*(chromium)"], timeoutMs: 1_200_000 },
    { tool: "vitest", files: storyFiles, projects: ["stories*(firefox)"], timeoutMs: 1_200_000 },
    { tool: "vitest", files: storyFiles, projects: ["stories*(webkit)"], timeoutMs: 1_200_000 },
    {
      tool: "e2e",
      files: [
        "apps/playground/tests/color-scheme.e2e.ts",
        "apps/playground/tests/color-scheme-manager.e2e.ts",
        "apps/playground/tests/color-scheme-hidden.e2e.ts",
      ],
    },
  ],
  breaks: [
    {
      name: "the dark text token fails contrast",
      why: "Every color token's dark value must keep its contrast in the dark scheme.",
      edits: [
        {
          file: "packages/core/src/tokens.stylex.ts",
          replace: '  "--osechi-color-text": "light-dark(oklch(0.2103 0.0059 285.89), oklch(0.9911 0 0))",',
          with: '  "--osechi-color-text": "light-dark(oklch(0.2103 0.0059 285.89), oklch(0.42 0.01 268))",',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/token-contrast.test.ts"] },
          expect: { fail: [{ file: "packages/core/tests/token-contrast.test.ts", test: "text and borders meet their contrast against the background" }] },
        },
        {
          run: {
            tool: "vitest",
            files: ["apps/storybook/src/Button.stories.tsx"],
            projects: ["stories in the dark scheme*"],
            timeoutMs: 1_200_000,
          },
          expect: { fail: [{ file: "apps/storybook/src/Button.stories.tsx", test: "Every Variant" }] },
        },
      ],
    },
    {
      name: "the color scheme never follows storage",
      why: "After hydration the provider must subscribe to stored scheme changes.",
      edits: [
        {
          file: "packages/core/src/color-scheme.ts",
          replace: "          store.subscribe(push);\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "e2e", files: ["apps/playground/tests/color-scheme.e2e.ts"], timeoutMs: 600_000 },
          expect: { fail: [{ file: "apps/playground/tests/color-scheme.e2e.ts", test: "reaches this one through the storage event" }] },
        },
      ],
    },
  ],
});
