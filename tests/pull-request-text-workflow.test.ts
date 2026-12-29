import { expect, test } from "vite-plus/test";
import { pinnedAction } from "#/tests/support/pinned-action.ts";
import { catalogVitePlus, workflowAt } from "#/tests/support/workflows.ts";

const file = ".github/workflows/pull-request-text.yml";

type PullRequestTrigger = { pull_request?: { types?: string[] } };

test(
  "the text job runs once, when a pull request opens, looks only for private names, so it sees none that a later edit adds, and reads the title and body from the environment and never from the script text",
  { tags: ["rule:pull-request-text-job"] },
  () => {
    const workflow = workflowAt<PullRequestTrigger>(file);
    const steps = workflow.jobs?.text?.steps ?? [];

    expect(Object.keys(workflow.jobs ?? {})).toEqual(["text"]);
    expect(workflow.on?.pull_request?.types).toEqual(["opened"]);
    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(steps[0]).toEqual({
      uses: pinnedAction("actions/checkout"),
      with: {
        ref: "${{ github.event.pull_request.head.sha }}",
        "persist-credentials": false,
      },
    });
    expect(steps[1]).toEqual({
      uses: pinnedAction("voidzero-dev/setup-vp"),
      with: { version: catalogVitePlus(), "node-version-file": "package.json", cache: true },
    });
    expect(steps[2]?.run).toBe(
      'printf \'%s\\n\\n%s\\n\' "$PULL_REQUEST_TITLE" "$PULL_REQUEST_BODY" > "$RUNNER_TEMP/pull-request.md"\nnode scripts/check-private-terms.mjs --text "$RUNNER_TEMP/pull-request.md"\n',
    );
    expect(steps[2]?.env).toEqual({
      PULL_REQUEST_TITLE: "${{ github.event.pull_request.title }}",
      PULL_REQUEST_BODY: "${{ github.event.pull_request.body }}",
      OSECHI_PRIVATE_TERMS: "${{ secrets.OSECHI_PRIVATE_TERMS }}",
    });
    expect(steps.some(({ run }) => run?.includes("${{"))).toBe(false);
    expect(steps).toHaveLength(3);
  },
);
