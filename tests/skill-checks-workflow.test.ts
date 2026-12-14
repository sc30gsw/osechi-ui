import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository.ts";
import { matrixOf, mergedReceiptLine } from "#/scripts/skill-checks-ci.ts";
import { checkSkillNames } from "#/scripts/verification-skills.ts";
import { catalogVitePlus, workflowAt } from "#/tests/support/workflows.ts";
import { cronProblems } from "#/tests/support/weekly-workflow.ts";

const file = ".github/workflows/skill-checks.yml";

type SkillChecksTrigger = {
  schedule?: { cron?: string }[];
  push?: { "branches-ignore"?: string[] };
  workflow_dispatch?: { inputs?: Record<string, unknown> };
};

const checkout = {
  uses: "actions/checkout@v7",
  with: { "fetch-depth": 0, ref: "${{ inputs.ref }}" },
};

function setUp() {
  return {
    uses: "voidzero-dev/setup-vp@v1.22.0",
    with: { version: catalogVitePlus(), "node-version-file": "package.json", cache: true },
  };
}

const workflow = workflowAt<SkillChecksTrigger>(file);

test(
  "every check skill's breaks run weekly, on demand for the skills and the branch the dispatch names, and on a push to a branch whose head commit says Skill-Checks: run, for the skills the branch changes",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    const schedules = workflow.on?.schedule ?? [];
    expect(schedules.some(({ cron }) => cronProblems(cron).length === 0)).toBe(true);
    expect(workflow.on?.workflow_dispatch?.inputs).toEqual({
      skills: {
        description:
          "Check skills to run, separated by spaces or commas. Empty runs every check skill.",
        type: "string",
        default: "",
      },
      ref: {
        description:
          "Branch or commit to run against. Empty runs the branch the workflow was dispatched on.",
        type: "string",
        default: "",
      },
    });
    expect(workflow.on?.push).toEqual({ "branches-ignore": ["main"] });
    expect(workflow["run-name"]).toBe(
      "Skill checks for ${{ inputs.ref || github.ref_name }}: ${{ inputs.skills || (github.event_name == 'push' && 'the skills the branch changes') || 'every skill' }}",
    );
    expect(workflow.concurrency).toEqual({
      group:
        "skill-checks-${{ github.event_name == 'push' && contains(github.event.head_commit.message, 'Skill-Checks: run') && github.ref || github.run_id }}",
      "cancel-in-progress": "${{ github.event_name == 'push' }}",
    });
    expect(workflow.permissions).toEqual({ contents: "read" });
  },
);

test(
  "no job of the skill checks can be cancelled or continue past a failure, and the jobs are the plan, the legs and the receipts",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    expect(Object.keys(workflow.jobs ?? {})).toEqual(["plan", "checks", "receipts"]);
    for (const job of Object.values(workflow.jobs ?? {})) {
      expect(job).not.toHaveProperty("continue-on-error");
      expect(job["runs-on"]).toBe("ubuntu-latest");
    }
  },
);

test(
  "the plan job lists the legs from the checked out branch, and a push starts it only when its head commit says Skill-Checks: run",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    const plan = workflow.jobs?.plan;
    expect(plan).not.toHaveProperty("needs");
    expect(plan?.if).toBe(
      "${{ github.event_name != 'push' || contains(github.event.head_commit.message, 'Skill-Checks: run') }}",
    );
    expect(plan?.["timeout-minutes"]).toBe(10);
    expect(plan?.outputs).toEqual({
      matrix: "${{ steps.plan.outputs.matrix }}",
      count: "${{ steps.plan.outputs.count }}",
    });
    expect(plan?.steps).toEqual([
      checkout,
      setUp(),
      { run: "vp install" },
      {
        id: "plan",
        run: 'node scripts/skill-checks-ci.ts plan "$SKILLS" "$BASE" >> "$GITHUB_OUTPUT"',
        env: {
          SKILLS: "${{ inputs.skills }}",
          BASE: "${{ github.event_name == 'push' && 'origin/main' || '' }}",
        },
      },
    ]);
  },
);

test(
  "each leg runs one skill's checks with one worktree and uploads the receipt line it printed",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    const checks = workflow.jobs?.checks;
    expect(checks?.needs).toBe("plan");
    expect(checks?.if).toBe("${{ needs.plan.outputs.count != '0' }}");
    expect(checks?.["timeout-minutes"]).toBe(90);
    expect(checks?.strategy).toEqual({
      "fail-fast": false,
      matrix: "${{ fromJSON(needs.plan.outputs.matrix) }}",
    });
    const [firstCheckout, firstSetUp, java, install, browsers, run, receipt, upload, ...rest] =
      checks?.steps ?? [];
    expect(firstCheckout).toEqual(checkout);
    expect(firstSetUp).toEqual(setUp());
    expect(java?.uses).toMatch(/^actions\/setup-java@/);
    expect(install?.run).toBe("vp install");
    expect(browsers?.run).toBe("vp exec playwright install --with-deps chromium firefox webkit");
    expect(run).toEqual({
      shell: "bash",
      run: "node scripts/run-skill-checks.ts ${{ matrix.skill }} --jobs 1 | tee skill-checks.log",
    });
    expect(receipt?.run).toBe(
      "grep '^- Skill checks: ' skill-checks.log > receipt-${{ matrix.skill }}.txt",
    );
    expect(upload).toEqual({
      uses: "actions/upload-artifact@v7",
      with: {
        name: "receipt-${{ matrix.skill }}",
        path: "receipt-${{ matrix.skill }}.txt",
        "if-no-files-found": "error",
        "retention-days": 14,
      },
    });
    expect(rest).toEqual([]);
  },
);

test(
  "the receipts job runs only after every leg passed and merges their lines",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    const receipts = workflow.jobs?.receipts;
    expect(receipts?.needs).toBe("checks");
    expect(receipts).not.toHaveProperty("if");
    expect(receipts?.["timeout-minutes"]).toBe(5);
    expect(receipts?.steps).toEqual([
      checkout,
      setUp(),
      {
        uses: "actions/download-artifact@v8",
        with: { pattern: "receipt-*", path: "receipts", "merge-multiple": true },
      },
      {
        shell: "bash",
        run: 'node scripts/skill-checks-ci.ts merge receipts | tee -a "$GITHUB_STEP_SUMMARY"',
      },
    ]);
  },
);

test(
  "the plan runs every check skill unless the dispatch names some",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    const all = checkSkillNames(repositoryRoot);
    expect(all).toContain("verify-formal-tabs");
    expect(matrixOf(repositoryRoot, "")).toEqual({ skill: all });
    expect(matrixOf(repositoryRoot, " , ")).toEqual({ skill: all });
    expect(
      matrixOf(repositoryRoot, "verify-modal-protocol, verify-formal-tabs verify-modal-protocol"),
    ).toEqual({
      skill: ["verify-formal-tabs", "verify-modal-protocol"],
    });
  },
);

test(
  "the plan refuses a skill that is not a check skill, naming it and the ones that are",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    expect(() => matrixOf(repositoryRoot, "verify-modal-protocol verify-playground nope")).toThrow(
      /No check skill named verify-playground, nope\. The check skills are verify-color-scheme, /,
    );
  },
);

test(
  "the receipts job writes one line with each leg's receipt, sorted by skill",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    expect(
      mergedReceiptLine([
        "- Skill checks: verify-primitives 0123456789ab\n",
        "- Skill checks: verify-formal-tabs fedcba987654, verify-color-scheme 111111111111\n",
      ]),
    ).toBe(
      "- Skill checks: verify-color-scheme 111111111111, verify-formal-tabs fedcba987654, verify-primitives 0123456789ab",
    );
    expect(() => mergedReceiptLine([])).toThrow("No receipt to merge.");
    expect(() => mergedReceiptLine(["verify-primitives 0123456789ab"])).toThrow(
      "Not a receipt line",
    );
    expect(() => mergedReceiptLine(["- Skill checks: verify-primitives 0123"])).toThrow(
      "Not a receipt entry",
    );
    expect(() =>
      mergedReceiptLine([
        "- Skill checks: verify-primitives 0123456789ab",
        "- Skill checks: verify-primitives 0123456789ac",
      ]),
    ).toThrow("verify-primitives has two digests");
  },
);
