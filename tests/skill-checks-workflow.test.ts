import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository.ts";
import { shardLoads } from "#/scripts/skill-check-costs.ts";
import { legsOf, mergedReceiptLine } from "#/scripts/skill-checks-ci.ts";
import { importChecks } from "#/scripts/skill-checks.ts";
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
  "every check skill's breaks run weekly, on demand for the skills and the branch the dispatch names, and on a push to a branch whose head commit says Skill-Checks: run or that brings in a commit another branch holds, such as a merge of main, for the skills the branch changes",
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
        "skill-checks-${{ github.event_name == 'push' && (contains(github.event.head_commit.message, 'Skill-Checks: run') || contains(github.event.commits.*.distinct, false)) && github.ref || github.run_id }}",
      "cancel-in-progress": "${{ github.event_name == 'push' }}",
    });
    expect(workflow.permissions).toEqual({ contents: "read" });
  },
);

test(
  "no job of the skill checks can be cancelled or continue past a failure, and the jobs are the plan, the legs, the receipts and the run again of receipts-fresh",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    expect(Object.keys(workflow.jobs ?? {})).toEqual([
      "plan",
      "checks",
      "receipts",
      "rerun-receipts-fresh",
    ]);
    for (const job of Object.values(workflow.jobs ?? {})) {
      expect(job).not.toHaveProperty("continue-on-error");
      expect(job["runs-on"]).toBe("ubuntu-latest");
    }
  },
);

test(
  "the plan job lists the legs from the checked out branch, and a push starts it only when its head commit says Skill-Checks: run or it brings in a commit another branch holds",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    const plan = workflow.jobs?.plan;
    expect(plan).not.toHaveProperty("needs");
    expect(plan?.if).toBe(
      "${{ github.event_name != 'push' || contains(github.event.head_commit.message, 'Skill-Checks: run') || contains(github.event.commits.*.distinct, false) }}",
    );
    expect(plan?.["timeout-minutes"]).toBe(10);
    expect(plan?.outputs).toEqual({
      matrix: "${{ steps.plan.outputs.matrix }}",
      count: "${{ steps.plan.outputs.count }}",
      sha: "${{ steps.sha.outputs.sha }}",
    });
    expect(plan?.steps).toEqual([
      checkout,
      setUp(),
      { run: "vp install" },
      { id: "sha", run: 'echo "sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"' },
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
  "each leg runs one shard of one skill's checks with one worktree and uploads the shard receipt line it printed",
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
    expect(firstCheckout).toEqual({
      uses: "actions/checkout@v7",
      with: { "fetch-depth": 0, ref: "${{ needs.plan.outputs.sha }}" },
    });
    expect(firstSetUp).toEqual(setUp());
    expect(java?.uses).toMatch(/^actions\/setup-java@/);
    expect(install?.run).toBe("vp install");
    expect(browsers?.run).toBe("vp exec playwright install --with-deps chromium firefox webkit");
    expect(run).toEqual({
      shell: "bash",
      run: "node scripts/run-skill-checks.ts ${{ matrix.skill }} --shard ${{ matrix.shard }}/${{ matrix.shards }} --jobs 1 | tee skill-checks.log",
    });
    expect(receipt?.run).toBe(
      "grep '^- Skill checks shard ' skill-checks.log > receipt-${{ matrix.skill }}-${{ matrix.shard }}.txt",
    );
    expect(upload).toEqual({
      uses: "actions/upload-artifact@v7",
      with: {
        name: "receipt-${{ matrix.skill }}-${{ matrix.shard }}",
        path: "receipt-${{ matrix.skill }}-${{ matrix.shard }}.txt",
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

function skillsOf(legs: { skill: string }[]): string[] {
  return [...new Set(legs.map(({ skill }) => skill))];
}

test(
  "the plan runs every check skill unless the dispatch names some, each as the shards that cover its tasks",
  { tags: ["rule:job-weekly-skill-checks"] },
  async () => {
    const all = checkSkillNames(repositoryRoot);
    expect(all).toContain("verify-formal-tabs");
    const legs = await legsOf(repositoryRoot, "");
    expect([...new Set(legs.map(({ skill }) => skill))].sort()).toEqual(all);
    expect(skillsOf(await legsOf(repositoryRoot, " , "))).toEqual(skillsOf(legs));
    const tabs = legs.filter(({ skill }) => skill === "verify-formal-tabs");
    const loads = shardLoads(
      "verify-formal-tabs",
      await importChecks(repositoryRoot, "verify-formal-tabs"),
    );
    expect(tabs.map(({ shard }) => shard).sort((a, b) => a - b)).toEqual(
      loads.map((_, index) => index + 1),
    );
    expect(tabs.every(({ shards }) => shards === loads.length)).toBe(true);
    const named = await legsOf(
      repositoryRoot,
      "verify-modal-protocol, verify-formal-tabs verify-modal-protocol",
    );
    expect(named).toHaveLength(loads.length + 1);
    expect(named).toContainEqual({ skill: "verify-modal-protocol", shard: 1, shards: 1 });
  },
);

test(
  "a push runs the skills whose covered code the branch changes against main, and a named skill wins",
  { tags: ["rule:job-weekly-skill-checks"] },
  async () => {
    expect(await legsOf(repositoryRoot, "", "HEAD")).toEqual([]);
    expect(await legsOf(repositoryRoot, "verify-modal-protocol", "HEAD")).toEqual([
      { skill: "verify-modal-protocol", shard: 1, shards: 1 },
    ]);
  },
);

test(
  "the plan refuses a skill that is not a check skill, naming it and the ones that are",
  { tags: ["rule:job-weekly-skill-checks"] },
  async () => {
    await expect(
      legsOf(repositoryRoot, "verify-modal-protocol verify-playground nope"),
    ).rejects.toThrow(
      /No check skill named verify-playground, nope\. The check skills are verify-color-scheme, /,
    );
  },
);

test(
  "the receipts job writes one line only when every shard of a skill passed, sorted by skill",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    const line = (skill: string, shard: number, shards: number, digest: string) =>
      `- Skill checks shard ${shard}/${shards}: ${skill} ${digest}\n`;
    expect(
      mergedReceiptLine([
        line("verify-primitives", 1, 2, "0123456789ab"),
        line("verify-formal-tabs", 2, 2, "fedcba987654"),
        line("verify-primitives", 2, 2, "0123456789ab"),
        line("verify-formal-tabs", 1, 2, "fedcba987654"),
        line("verify-color-scheme", 1, 1, "111111111111"),
      ]),
    ).toBe(
      "- Skill checks: verify-color-scheme 111111111111, verify-formal-tabs fedcba987654, verify-primitives 0123456789ab",
    );
    expect(() => mergedReceiptLine([])).toThrow("No receipt to merge.");
    expect(() => mergedReceiptLine(["- Skill checks: verify-primitives 0123456789ab"])).toThrow(
      "Not a shard receipt line",
    );
    expect(() =>
      mergedReceiptLine([
        line("verify-primitives", 1, 3, "0123456789ab"),
        line("verify-primitives", 3, 3, "0123456789ab"),
      ]),
    ).toThrow("Shards are missing for verify-primitives (2 of 3)");
    expect(() =>
      mergedReceiptLine([
        line("verify-primitives", 1, 2, "0123456789ab"),
        line("verify-primitives", 2, 2, "0123456789ac"),
      ]),
    ).toThrow("verify-primitives has shard receipts of different runs");
    expect(() =>
      mergedReceiptLine([
        line("verify-primitives", 1, 2, "0123456789ab"),
        line("verify-primitives", 1, 2, "0123456789ab"),
      ]),
    ).toThrow("verify-primitives has two receipts for shard 1");
  },
);

test(
  "the plan lists the legs that run longest first, so the last to start is not a long one",
  { tags: ["rule:job-weekly-skill-checks"] },
  async () => {
    const legs = await legsOf(repositoryRoot, "");
    const seconds = await Promise.all(
      legs.map(
        async ({ skill, shard }) =>
          shardLoads(skill, await importChecks(repositoryRoot, skill))[shard - 1],
      ),
    );
    expect(seconds).toEqual([...seconds].sort((a, b) => (b ?? 0) - (a ?? 0)));
  },
);
