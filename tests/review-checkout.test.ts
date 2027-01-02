import { expect, test } from "vite-plus/test";
import type { Execute } from "#/scripts/pull-request-check/execute.ts";
import {
  formatReviewCheckoutReport,
  reviewCheckoutProblems,
  type ReviewCheckoutProbe,
  rulesProblems,
} from "#/scripts/review-checkout.ts";
import { git } from "#/scripts/git.ts";
import { rulesHavePassed } from "#/scripts/review-record.ts";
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

test("the rules tests count as passed on a commit unless one fails that the branch changed or the base passes, and run once", async () => {
  const file = "tests/rules/in/names.test.ts";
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
  const problem = [`rules: ${file} failed.`];

  await inTemporaryTree({ [file]: "", "tests/rules/cases.ts": "" }, async (tree) => {
    const commit = (text: string) =>
      git(
        [
          "-c",
          "user.name=a",
          "-c",
          "user.email=a@example.com",
          "commit",
          "--allow-empty",
          "-qm",
          text,
        ],
        { cwd: tree },
      );
    git(["init", "-q"], { cwd: tree });
    commit("first");
    const failing = ending("failed");
    expect(await rulesProblems(tree, { execute: failing, failedOnBase: greenOnBase }, [])).toEqual(
      problem,
    );
    expect(
      await rulesProblems(tree, { execute: failing, failedOnBase: redOnBase }, [file]),
    ).toEqual(problem);
    expect(rulesHavePassed(tree)).toBe(false);
    expect(await rulesProblems(tree, { execute: failing, failedOnBase: redOnBase }, [])).toEqual(
      [],
    );
    expect(rulesHavePassed(tree)).toBe(true);
    expect(await rulesProblems(tree, { execute: failing, failedOnBase: greenOnBase }, [])).toEqual(
      [],
    );

    commit("second");
    expect(rulesHavePassed(tree)).toBe(false);
    expect(
      await rulesProblems(tree, { execute: ending("passed"), failedOnBase: greenOnBase }, []),
    ).toEqual([]);
    expect(rulesHavePassed(tree)).toBe(true);
  });
});
