import { expect, test } from "vite-plus/test";
import type { Execute } from "#/scripts/pull-request-check/execute.ts";
import {
  formatReviewCheckoutReport,
  reviewCheckoutProblems,
  type ReviewCheckoutProbe,
  rulesProblemsIn,
} from "#/scripts/review-checkout.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const healthy: ReviewCheckoutProbe = {
  worktree: "/tmp/osechi-review-abc",
  worktreeCreated: true,
  dependenciesInstalled: true,
  nodeVersion: "26.15.0",
  requiredNodeRange: "^26.15.0",
  installedEngines: ["chromium", "firefox", "webkit"],
  expectedEngines: ["chromium", "firefox", "webkit"],
};

test(
  "reviewCheckoutProblems passes a ready checkout and refuses a checkout with no node_modules, wrong Node or missing browsers",
  { tags: ["rule:review-checkout-script"] },
  () => {
    expect(reviewCheckoutProblems(healthy)).toEqual([]);
    expect(
      reviewCheckoutProblems({ ...healthy, worktreeCreated: false, dependenciesInstalled: false }),
    ).toEqual([expect.stringContaining("Could not create git worktree")]);
    expect(reviewCheckoutProblems({ ...healthy, dependenciesInstalled: false })).toEqual([
      expect.stringContaining("Dependencies are missing"),
    ]);
    expect(reviewCheckoutProblems({ ...healthy, nodeVersion: "22.23.5" })).toEqual([
      expect.stringContaining("Node 22.23.5 does not satisfy engines.node (^26.15.0)"),
    ]);
    expect(reviewCheckoutProblems({ ...healthy, installedEngines: [] })).toEqual([
      expect.stringContaining("No Playwright browser engine is installed"),
    ]);
    expect(
      reviewCheckoutProblems({
        ...healthy,
        installedEngines: ["chromium"],
        requireAllEngines: false,
      }),
    ).toEqual([]);
    expect(
      reviewCheckoutProblems({
        ...healthy,
        installedEngines: ["chromium"],
        requireAllEngines: true,
      }),
    ).toEqual(["Missing Playwright browser engines: firefox, webkit."]);
  },
);

test("formatReviewCheckoutReport prints worktree, Node version and installed and missing engines", () => {
  const report = formatReviewCheckoutReport({
    ...healthy,
    installedEngines: ["chromium"],
  });

  expect(report).toContain("worktree: /tmp/osechi-review-abc");
  expect(report).toContain("node: 26.15.0 (requires ^26.15.0)");
  expect(report).toContain("engines installed: chromium");
  expect(report).toContain("engines missing: firefox, webkit");
});

test("a rules test that fails is a problem of the checkout, unless it fails on the base in the same way", async () => {
  const file = "tests/rules/names.test.ts";
  const red = { file, name: "names", why: "expected" };
  const ending =
    (state: "passed" | "failed"): Execute =>
    async (check) => ({
      check,
      exit: state === "passed" ? 0 : 1,
      tests: [state === "passed" ? { file, name: "names", state } : { ...red, state }],
    });
  const greenOnBase = async () => [];
  const redOnBase = async () => [{ check: "rules", ...red } as const];

  await inTemporaryTree({ [file]: "", "tests/rules/cases.ts": "" }, async (tree) => {
    expect(await rulesProblemsIn(tree, ending("passed"), greenOnBase)).toEqual([]);
    expect(await rulesProblemsIn(tree, ending("failed"), greenOnBase)).toEqual([
      `rules: ${file} failed.`,
    ]);
    expect(await rulesProblemsIn(tree, ending("failed"), redOnBase)).toEqual([]);
  });
});
