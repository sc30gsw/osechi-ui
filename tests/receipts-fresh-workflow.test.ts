import { expect, test } from "vite-plus/test";
import { runTitleStartOf } from "#/scripts/receipts-fresh.ts";
import { pinnedAction } from "#/tests/support/pinned-action.ts";
import { catalogVitePlus, type Step, workflowAt } from "#/tests/support/workflows.ts";

const file = ".github/workflows/receipts-fresh.yml";
const skillChecks = ".github/workflows/skill-checks.yml";
const pullRequestTypes = ["opened", "edited", "synchronize", "reopened"];

type PullRequestTrigger = { pull_request?: { types?: string[] } };
type SkillChecksJob = {
  needs?: string | string[];
  if?: string;
  permissions?: unknown;
  steps?: Step[];
};

const setUp = {
  uses: pinnedAction("voidzero-dev/setup-vp"),
  with: { version: catalogVitePlus(), "node-version-file": "package.json", cache: true },
};

test(
  "the receipts-fresh job runs on every opening, edit, push and reopening with read access to runs, checks out the head, and hands the event's values to the script through the environment",
  { tags: ["rule:pull-request-receipts-fresh"] },
  () => {
    const workflow = workflowAt<PullRequestTrigger>(file);
    const steps = workflow.jobs?.["receipts-fresh"]?.steps ?? [];

    expect(Object.keys(workflow.jobs ?? {})).toEqual(["receipts-fresh"]);
    expect(workflow.on?.pull_request?.types).toEqual(pullRequestTypes);
    expect(workflow.permissions).toEqual({ contents: "read", actions: "read" });
    expect(steps[0]).toEqual({
      uses: pinnedAction("actions/checkout"),
      with: {
        ref: "${{ github.event.pull_request.head.sha }}",
        "fetch-depth": 0,
        "persist-credentials": false,
      },
    });
    expect(steps[1]).toEqual(setUp);
    expect(steps[2]).toEqual({ run: "vp install" });
    expect(steps[3]).toEqual({
      run: 'node scripts/check-receipts-fresh.ts --base "refs/remotes/origin/$BASE_REF" --head "$HEAD_SHA" --branch "$HEAD_REF"',
      env: {
        BASE_REF: "${{ github.event.pull_request.base.ref }}",
        HEAD_SHA: "${{ github.event.pull_request.head.sha }}",
        HEAD_REF: "${{ github.event.pull_request.head.ref }}",
        GH_TOKEN: "${{ github.token }}",
        GH_REPO: "${{ github.repository }}",
      },
    });
    expect(steps).toHaveLength(4);
  },
);

test(
  "the skill checks run, once its receipts job has ended, passed, failed or cancelled, runs the branch's receipts-fresh run again in a job that holds actions: write and nothing else that writes",
  { tags: ["rule:pull-request-receipts-fresh"] },
  () => {
    const job = workflowAt(skillChecks).jobs?.["rerun-receipts-fresh"] as SkillChecksJob;

    expect(job.needs).toEqual(["plan", "receipts"]);
    expect(workflowAt(skillChecks)["run-name"]).toContain(
      runTitleStartOf("${{ inputs.ref || github.ref_name }}"),
    );
    expect(job.if).toBe(
      "${{ always() && needs.plan.result == 'success' && needs.plan.outputs.count != '0' && github.event_name != 'schedule' }}",
    );
    expect(job.permissions).toEqual({ contents: "read", actions: "write" });
    expect(job.steps?.[0]).toEqual({
      uses: pinnedAction("actions/checkout"),
      with: { "fetch-depth": 0, ref: "${{ inputs.ref }}", "persist-credentials": false },
    });
    expect(job.steps?.at(-1)).toEqual({
      run: 'node scripts/rerun-receipts-fresh.ts "$BRANCH"',
      env: {
        BRANCH: "${{ inputs.ref || github.ref_name }}",
        GH_TOKEN: "${{ github.token }}",
        GH_REPO: "${{ github.repository }}",
      },
    });
  },
);
