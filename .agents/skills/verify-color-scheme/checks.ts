import { skillChecks } from "#/scripts/skill-checks.ts";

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
    { tool: "vitest", files: [
      "apps/storybook/src/Box.stories.tsx",
      "apps/storybook/src/Button.stories.tsx",
      "apps/storybook/src/ButtonGroup.stories.tsx",
      "apps/storybook/src/ButtonGroupSection.stories.tsx",
      "apps/storybook/src/Center.stories.tsx",
      "apps/storybook/src/Collapse.stories.tsx",
      "apps/storybook/src/ColorSchemeScript.stories.tsx",
      "apps/storybook/src/CommonProps.stories.tsx",
      "apps/storybook/src/Container.stories.tsx",
      "apps/storybook/src/CloseButton.stories.tsx",
      "apps/storybook/src/Disclosure.stories.tsx",
      "apps/storybook/src/Flex.stories.tsx",
      "apps/storybook/src/Grid.stories.tsx",
      "apps/storybook/src/GridCol.stories.tsx",
      "apps/storybook/src/Group.stories.tsx",
      "apps/storybook/src/Loader.stories.tsx",
      "apps/storybook/src/Modal.stories.tsx",
      "apps/storybook/src/SimpleGrid.stories.tsx",
      "apps/storybook/src/OsechiProvider.stories.tsx",
      "apps/storybook/src/Space.stories.tsx",
      "apps/storybook/src/Stack.stories.tsx",
      "apps/storybook/src/Tabs.stories.tsx",
      "apps/storybook/src/TabsIndicator.stories.tsx",
      "apps/storybook/src/TabsList.stories.tsx",
      "apps/storybook/src/TabsPanel.stories.tsx",
      "apps/storybook/src/TabsTab.stories.tsx",
      "apps/storybook/src/TextInput.stories.tsx",
      "apps/storybook/src/UnstyledButton.stories.tsx",
    ], projects: ["stories*"] },
    { tool: "e2e", files: ["apps/playground/tests/color-scheme.e2e.ts"] },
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
          run: { tool: "vitest", files: quickFiles, seed: 1 },
          expect: { fail: [{ file: "packages/core/tests/token-contrast.test.ts", test: "text and borders meet their contrast against the background" }] },
        },
        {
          run: {
            tool: "vitest",
            files: [
      "apps/storybook/src/Box.stories.tsx",
      "apps/storybook/src/Button.stories.tsx",
      "apps/storybook/src/Center.stories.tsx",
      "apps/storybook/src/ColorSchemeScript.stories.tsx",
      "apps/storybook/src/CommonProps.stories.tsx",
      "apps/storybook/src/Container.stories.tsx",
      "apps/storybook/src/Disclosure.stories.tsx",
      "apps/storybook/src/Flex.stories.tsx",
      "apps/storybook/src/Grid.stories.tsx",
      "apps/storybook/src/GridCol.stories.tsx",
      "apps/storybook/src/Group.stories.tsx",
      "apps/storybook/src/Modal.stories.tsx",
      "apps/storybook/src/SimpleGrid.stories.tsx",
      "apps/storybook/src/OsechiProvider.stories.tsx",
      "apps/storybook/src/Space.stories.tsx",
      "apps/storybook/src/Stack.stories.tsx",
      "apps/storybook/src/Tabs.stories.tsx",
      "apps/storybook/src/TabsIndicator.stories.tsx",
      "apps/storybook/src/TabsList.stories.tsx",
      "apps/storybook/src/TabsPanel.stories.tsx",
      "apps/storybook/src/TabsTab.stories.tsx",
      "apps/storybook/src/TextInput.stories.tsx",
    ],
            projects: ["stories in the dark scheme*"],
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
          replace: "          return store.subscribe((stored) => deliver({ stored }));\n",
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
