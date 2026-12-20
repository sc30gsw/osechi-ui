import { expect, test } from "vite-plus/test";
import { catalogVitePlus, type Step, workflowAt } from "#/tests/support/workflows.ts";

const file = ".github/workflows/ci-time-budget.yml";

const setUp = {
  uses: "voidzero-dev/setup-vp@v1.22.0",
  with: { version: catalogVitePlus(), "node-version-file": "package.json", cache: true },
};

test(
  "the CI time budget workflow runs each week and on demand, reads contents and actions, and hands the last successful main run to the check",
  { tags: ["rule:ci-time-budget"] },
  () => {
    const workflow = workflowAt<{
      schedule?: { cron?: string }[];
      workflow_dispatch?: unknown;
    }>(file);
    const job = workflow.jobs?.budget;
    const steps = job?.steps ?? [];

    expect(Object.keys(workflow).sort()).toEqual(["jobs", "name", "on", "permissions"]);
    expect(workflow.on?.schedule).toEqual([{ cron: "41 5 * * 1" }]);
    expect("workflow_dispatch" in (workflow.on ?? {})).toBe(true);
    expect(workflow.permissions).toEqual({ contents: "read", actions: "read" });
    expect(Object.keys(workflow.jobs ?? {})).toEqual(["budget"]);
    expect(job?.["timeout-minutes"]).toBe(10);
    expect(steps[0]).toEqual({
      uses: "actions/checkout@v7",
      with: { "fetch-depth": 0 },
    });
    expect(steps[1]).toEqual(setUp);
    expect(steps[2]).toEqual({ run: "vp install" });
    expect(steps[3]).toEqual({
      run: "node scripts/check-ci-time-budget.ts",
      env: {
        GH_TOKEN: "${{ github.token }}",
        GH_REPO: "${{ github.repository }}",
      },
    } satisfies Step);
    expect(steps).toHaveLength(4);
  },
);
