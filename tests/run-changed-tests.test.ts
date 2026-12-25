import { expect, test } from "vite-plus/test";
import { testsToRun } from "#/scripts/run-changed-tests.ts";

test(
  "the merge checks run the rules, and the tests and stories the branch changes",
  { tags: ["rule:source-ci-starts-after-local-checks"] },
  () => {
    expect(
      testsToRun([
        "packages/core/src/Toggle.tsx",
        "packages/core/tests/toggle.browser.test.tsx",
        "apps/storybook/src/Toggle.stories.tsx",
        "apps/playground/tests/toggle.e2e.ts",
        "tests/fixtures/broken/one.test.ts",
        "tests/rules/agents-md.test.ts",
      ]),
    ).toEqual([
      "tests/rules/",
      "packages/core/tests/toggle.browser.test.tsx",
      "apps/storybook/src/Toggle.stories.tsx",
    ]);
  },
);
