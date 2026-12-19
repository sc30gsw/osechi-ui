import { expect, test } from "vite-plus/test";
import {
  formatReviewCheckoutReport,
  reviewCheckoutProblems,
  type ReviewCheckoutProbe,
} from "#/scripts/review-checkout.ts";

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
