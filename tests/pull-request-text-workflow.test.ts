import { expect, test } from "vite-plus/test";
import { requiredChecks } from "#/scripts/gate.ts";
import { catalogVitePlus, workflowAt } from "#/tests/support/workflows.ts";

const file = ".github/workflows/pull-request-text.yml";

type PullRequestTrigger = { pull_request?: { types?: string[] } };

test(
  "the text job runs on every opening, edit, push and reopening, reads the title and body from the environment and never from the script text, and leaves the footer to the local check",
  { tags: ["rule:pull-request-text-one-minute"] },
  () => {
    const workflow = workflowAt<PullRequestTrigger>(file);
    const steps = workflow.jobs?.text?.steps ?? [];

    expect(Object.keys(workflow.jobs ?? {})).toEqual(["text"]);
    expect(workflow.on?.pull_request?.types).toEqual([
      "opened",
      "edited",
      "synchronize",
      "reopened",
    ]);
    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(steps[0]).toEqual({
      uses: "actions/checkout@v7",
      with: {
        ref: "${{ github.event.pull_request.head.sha }}",
        "fetch-depth": 0,
        "persist-credentials": false,
      },
    });
    expect(steps[1]).toEqual({
      uses: "voidzero-dev/setup-vp@v1.22.0",
      with: { version: catalogVitePlus(), "node-version-file": "package.json", cache: true },
    });
    expect(steps[2]).toEqual({ run: "vp install" });
    expect(steps[3]?.run).toBe(
      'printf \'%s\\n\\n%s\\n\' "$PULL_REQUEST_TITLE" "$PULL_REQUEST_BODY" > "$RUNNER_TEMP/pull-request.md"\nnode scripts/check-pull-request-text.ts --file "$RUNNER_TEMP/pull-request.md" --base "$PULL_REQUEST_BASE" --ignore-footer\n',
    );
    expect(steps[3]?.env).toEqual({
      PULL_REQUEST_TITLE: "${{ github.event.pull_request.title }}",
      PULL_REQUEST_BODY: "${{ github.event.pull_request.body }}",
      PULL_REQUEST_BASE: "${{ github.event.pull_request.base.ref }}",
      OSECHI_PRIVATE_TERMS: "${{ secrets.OSECHI_PRIVATE_TERMS }}",
    });
    expect(steps.some(({ run }) => run?.includes("${{"))).toBe(false);
    expect(steps).toHaveLength(4);
  },
);

test(
  "the ruleset is to require the text job, so a title or body that fails the text check stops an automatic merge",
  { tags: ["rule:pull-request-text-one-minute"] },
  () => {
    expect(requiredChecks).toContainEqual({
      name: "text",
      workflow: file,
      requiredByRuleset: true,
    });
  },
);
