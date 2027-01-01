import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { expect, test } from "vite-plus/test";
import { repositoryRoot, rootManifest } from "#/scripts/repository.ts";
import {
  breaksAtOnce,
  costedTasks,
  plansOf,
  repeatsATest,
  shardLoads,
  shardSecondsTarget,
} from "#/scripts/skill-check-costs.ts";
import { legsOf, machinesOf, mergedReceipts, type Leg } from "#/scripts/skill-checks-ci.ts";
import { importChecks } from "#/scripts/skill-checks.ts";
import { checkSkillNames } from "#/scripts/verification-skills.ts";
import { pinnedAction } from "#/tests/support/pinned-action.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { catalogVitePlus, workflowAt } from "#/tests/support/workflows.ts";
import { firesEveryDay } from "#/tests/support/daily-workflow.ts";
import { verifyChain } from "#/tests/support/verify-jobs.ts";

const file = ".github/workflows/skill-checks.yml";

type SkillChecksTrigger = {
  schedule?: { cron?: string }[];
  push?: { "branches-ignore"?: string[] };
  workflow_dispatch?: { inputs?: Record<string, unknown> };
};

const checkout = {
  uses: pinnedAction("actions/checkout"),
  with: { "fetch-depth": 0, ref: "${{ inputs.ref }}" },
};

function setUp() {
  return {
    uses: pinnedAction("voidzero-dev/setup-vp"),
    with: { version: catalogVitePlus(), "node-version-file": "package.json", cache: true },
  };
}

const workflow = workflowAt<SkillChecksTrigger>(file);

test(
  "every check skill's breaks run every day, on demand for the skills and the branch the dispatch names, and on a push to a branch whose head commit says Skill-Checks: run, for the skills the branch changes",
  { tags: ["rule:job-daily-skill-checks"] },
  () => {
    const schedules = workflow.on?.schedule ?? [];
    expect(schedules.some(({ cron }) => firesEveryDay(cron))).toBe(true);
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
    expect(workflow.env).toEqual({
      BESIDE_TESTS: "${{ github.event_name == 'schedule' && '--beside-tests' || '' }}",
    });
  },
);

test(
  "no job of the skill checks can be cancelled or continue past a failure, and the jobs are the plan, the legs, the receipts and the run again of receipts-fresh",
  { tags: ["rule:job-daily-skill-checks"] },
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
  "the plan job lists the legs from the checked out branch, and a push starts it only when its head commit says Skill-Checks: run",
  { tags: ["rule:job-daily-skill-checks"] },
  () => {
    const plan = workflow.jobs?.plan;
    expect(plan).not.toHaveProperty("needs");
    expect(plan?.if).toBe(
      "${{ github.event_name != 'push' || contains(github.event.head_commit.message, 'Skill-Checks: run') }}",
    );
    expect(plan?.["timeout-minutes"]).toBe(10);
    expect(plan?.permissions).toEqual({ contents: "read", actions: "read" });
    expect(plan?.outputs).toEqual({
      matrix: "${{ steps.plan.outputs.matrix }}",
      count: "${{ steps.plan.outputs.count }}",
      planned: "${{ steps.plan.outputs.planned }}",
      sha: "${{ steps.sha.outputs.sha }}",
      attempt: "${{ github.run_attempt }}",
    });
    expect(plan?.steps).toEqual([
      checkout,
      setUp(),
      { run: "vp install" },
      { id: "sha", run: 'echo "sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"' },
      {
        id: "plan",
        run: 'node scripts/skill-checks-ci.ts plan "$SKILLS" "$BASE" "$BRANCH" $BESIDE_TESTS >> "$GITHUB_OUTPUT"',
        env: {
          SKILLS: "${{ inputs.skills }}",
          BASE: "${{ github.event_name == 'push' && 'origin/main' || '' }}",
          BRANCH: "${{ github.ref_name }}",
          GH_TOKEN: "${{ github.token }}",
          GH_REPO: "${{ github.repository }}",
        },
      },
    ]);
  },
);

test(
  "each machine runs the legs the plan gives it, as many breaks at once as the plan counts on, and uploads the shard receipt line of each leg that passed, a failed one beside it or not",
  { tags: ["rule:job-daily-skill-checks"] },
  () => {
    const checks = workflow.jobs?.checks;
    expect(checks?.needs).toBe("plan");
    expect(checks?.if).toBe("${{ needs.plan.outputs.count != '0' }}");
    expect(checks?.["timeout-minutes"]).toBe(90);
    expect(checks?.strategy).toEqual({
      "fail-fast": false,
      matrix: "${{ fromJSON(needs.plan.outputs.matrix) }}",
    });
    const [
      firstCheckout,
      firstSetUp,
      install,
      keptPackages,
      aptReadsThem,
      browsers,
      packagesKept,
      run,
      receipt,
      upload,
      ...rest
    ] = checks?.steps ?? [];
    expect(firstCheckout).toEqual({
      uses: pinnedAction("actions/checkout"),
      with: { "fetch-depth": 0, ref: "${{ needs.plan.outputs.sha }}" },
    });
    expect(firstSetUp).toEqual(setUp());
    expect(install?.run).toBe("vp install");
    const packages = {
      path: "/tmp/browser-packages/*.deb",
      key: "browser-packages-${{ runner.arch }}-${{ github.run_id }}",
    };
    expect(keptPackages).toEqual({
      id: "packages",
      if: "${{ !(github.ref_name == 'main' && strategy.job-index == 0) }}",
      uses: pinnedAction("actions/cache/restore"),
      with: { ...packages, "restore-keys": "browser-packages-${{ runner.arch }}-" },
    });
    expect(aptReadsThem?.run).toContain('Dir::Cache::Archives "/tmp/browser-packages"');
    expect(browsers?.run).toBe("vp exec playwright install --with-deps chromium firefox webkit");
    expect(packagesKept).toEqual({
      if: "${{ strategy.job-index == 0 && !steps.packages.outputs.cache-matched-key }}",
      uses: pinnedAction("actions/cache/save"),
      with: packages,
    });
    expect(run).toEqual({
      shell: "bash",
      run: `node scripts/run-skill-checks.ts \${{ matrix.legs }} --jobs ${breaksAtOnce} $PLANNED $BESIDE_TESTS | tee skill-checks.log`,
      env: {
        PLANNED:
          "${{ needs.plan.outputs.planned && format('--planned {0}', needs.plan.outputs.planned) || '' }}",
      },
    });
    expect(receipt).toEqual({
      if: "${{ !cancelled() }}",
      run: "grep '^- Skill checks shard ' skill-checks.log > receipt-${{ strategy.job-index }}.txt",
    });
    expect(upload).toEqual({
      if: "${{ !cancelled() }}",
      uses: pinnedAction("actions/upload-artifact"),
      with: {
        name: "receipt-${{ needs.plan.outputs.attempt }}-${{ strategy.job-index }}",
        path: "receipt-${{ strategy.job-index }}.txt",
        "if-no-files-found": "error",
        overwrite: true,
        "retention-days": 14,
      },
    });
    expect(rest).toEqual([]);
  },
);

test(
  "the receipts job runs once every leg has ended, a failed one among them, and merges the lines of the legs of its own plan that passed",
  { tags: ["rule:job-daily-skill-checks"] },
  () => {
    const receipts = workflow.jobs?.receipts;
    expect(receipts?.needs).toEqual(["plan", "checks"]);
    expect(receipts?.if).toBe("${{ !cancelled() && needs.checks.result != 'skipped' }}");
    expect(receipts?.["timeout-minutes"]).toBe(5);
    expect(receipts?.steps).toEqual([
      { ...checkout, with: { ...checkout.with, ref: "${{ needs.plan.outputs.sha }}" } },
      setUp(),
      {
        uses: pinnedAction("actions/download-artifact"),
        with: {
          pattern: "receipt-${{ needs.plan.outputs.attempt }}-*",
          path: "receipts",
          "merge-multiple": true,
        },
      },
      {
        shell: "bash",
        run: 'node scripts/skill-checks-ci.ts merge receipts "$PLANNED" | tee -a "$GITHUB_STEP_SUMMARY"',
        env: { PLANNED: "${{ needs.plan.outputs.planned }}" },
      },
    ]);
  },
);

test(
  "the merge names each planned skill with a shard of its own that did not pass, and none that only shares a run with it, with the digest of its covered code, when others passed, when none did and when no machine left a file",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    const shard = "- Skill checks shard 1/1: verify-form 0123456789ab\n";
    const sharing = "- Skill checks shard 1/1: verify-form 0123456789ab + verify-primitives\n";
    await inTemporaryTree(
      { "some/receipt-0.txt": shard, "sharing/receipt-0.txt": sharing, "none/receipt-0.txt": "" },
      (root) => {
        const merge = (folder: string) =>
          spawnSync(
            process.execPath,
            [
              "scripts/skill-checks-ci.ts",
              "merge",
              join(root, folder),
              "verify-form,verify-primitives",
            ],
            { cwd: repositoryRoot, encoding: "utf8" },
          );
        const some = merge("some");
        expect(some.status).toBe(0);
        expect(some.stdout).toMatch(
          /^- Skill checks failed: verify-primitives [0-9a-f]{12}\n- Skill checks: verify-form 0123456789ab\n$/,
        );
        expect(merge("sharing").stdout).toMatch(
          /^- Skill checks failed: verify-primitives [0-9a-f]{12}\n$/,
        );
        for (const folder of ["none", "missing"]) {
          const none = merge(folder);
          expect(none.status).toBe(1);
          expect(none.stdout).toMatch(
            /^- Skill checks failed: verify-form [0-9a-f]{12}, verify-primitives [0-9a-f]{12}\n$/,
          );
        }
      },
    );
  },
);

function everySkill() {
  return Promise.all(
    checkSkillNames(repositoryRoot).map(async (skill) => ({
      skill,
      checks: await importChecks(repositoryRoot, skill),
    })),
  );
}

function skillsOf(legs: { skill: string }[]): string[] {
  return [...new Set(legs.map(({ skill }) => skill))];
}

test(
  "the plan runs every check skill unless the dispatch names some, each as the shards that cover its tasks",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    const all = checkSkillNames(repositoryRoot);
    expect(all).toContain("verify-formal-tabs");
    const legs = await legsOf(repositoryRoot, "");
    expect([...new Set(legs.map(({ skill }) => skill))].sort()).toEqual(all);
    expect(skillsOf(await legsOf(repositoryRoot, " , "))).toEqual(skillsOf(legs));
    const tabs = legs.filter(({ skill }) => skill === "verify-formal-tabs");
    const loads = shardLoads(
      costedTasks("verify-formal-tabs", await importChecks(repositoryRoot, "verify-formal-tabs")),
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
    expect(named).toContainEqual(
      expect.objectContaining({ skill: "verify-modal-protocol", shard: 1, shards: 1 }),
    );
  },
);

test(
  "a push runs the skills whose covered code the branch changes against main, and a named skill wins",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    expect(await legsOf(repositoryRoot, "", "HEAD")).toEqual([]);
    expect(await legsOf(repositoryRoot, "verify-modal-protocol", "HEAD")).toEqual([
      expect.objectContaining({ skill: "verify-modal-protocol", shard: 1, shards: 1 }),
    ]);
  },
);

test(
  "the plan leaves out each skill that passed at its digest already, unless the dispatch names it",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    const passed = ["verify-modal-protocol"];
    const legs = await legsOf(repositoryRoot, "", "", passed);
    expect(skillsOf(legs).sort()).toEqual(
      checkSkillNames(repositoryRoot).filter((skill) => !passed.includes(skill)),
    );
    expect(skillsOf(await legsOf(repositoryRoot, "verify-modal-protocol", "", passed))).toEqual(
      passed,
    );
  },
);

test(
  "the plan refuses a skill that is not a check skill, naming it and the ones that are",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    await expect(
      legsOf(repositoryRoot, "verify-modal-protocol verify-playground nope"),
    ).rejects.toThrow(
      /No check skill named verify-playground, nope\. The check skills are verify-color-scheme, /,
    );
  },
);

test(
  "the receipts job writes one line of the skills whose every shard passed, sorted by skill, names each skill of which only some shards passed, and fails when no skill passed whole",
  { tags: ["rule:job-daily-skill-checks"] },
  () => {
    const line = (skill: string, shard: number, shards: number, digest: string) =>
      `- Skill checks shard ${shard}/${shards}: ${skill} ${digest}\n`;
    expect(
      mergedReceipts([
        line("verify-primitives", 1, 2, "0123456789ab"),
        line("verify-formal-tabs", 2, 2, "fedcba987654"),
        line("verify-primitives", 2, 2, "0123456789ab"),
        line("verify-formal-tabs", 1, 2, "fedcba987654"),
        line("verify-color-scheme", 1, 1, "111111111111"),
        line("verify-headless-seam", 2, 3, "222222222222"),
      ]),
    ).toEqual({
      line: "- Skill checks: verify-color-scheme 111111111111, verify-formal-tabs fedcba987654, verify-primitives 0123456789ab",
      leftOut: ["verify-headless-seam (1 of 3 shards passed)"],
    });
    expect(() => mergedReceipts([])).toThrow("No receipt to merge.");
    expect(() => mergedReceipts(["- Skill checks: verify-primitives 0123456789ab"])).toThrow(
      "Not a shard receipt line",
    );
    expect(() =>
      mergedReceipts([
        line("verify-primitives", 1, 3, "0123456789ab"),
        line("verify-primitives", 3, 3, "0123456789ab"),
      ]),
    ).toThrow("No skill passed whole: verify-primitives (2 of 3 shards passed).");
    expect(() =>
      mergedReceipts([
        line("verify-primitives", 1, 2, "0123456789ab"),
        line("verify-primitives", 2, 2, "0123456789ac"),
      ]),
    ).toThrow("verify-primitives has shard receipts of different runs");
    expect(() =>
      mergedReceipts([
        line("verify-primitives", 1, 2, "0123456789ab"),
        line("verify-primitives", 1, 2, "0123456789ab"),
      ]),
    ).toThrow("verify-primitives has two receipts for shard 1");
  },
);

test(
  "a skill that shares a run gets no receipt until every shard of the skill that holds the run has passed too",
  { tags: ["rule:job-daily-skill-checks"] },
  () => {
    const holder = [1, 2].map(
      (shard) => `- Skill checks shard ${shard}/2: verify-a 0123456789ab\n`,
    );
    const sharing = "- Skill checks shard 1/1: verify-b fedcba987654 + verify-a\n";
    const both = "verify-b (it shares a run with verify-a, which did not pass whole)";
    expect(mergedReceipts([...holder, sharing]).line).toBe(
      "- Skill checks: verify-a 0123456789ab, verify-b fedcba987654",
    );
    expect(() => mergedReceipts([sharing])).toThrow(`No skill passed whole: ${both}.`);
    expect(
      mergedReceipts([
        sharing,
        ...holder.slice(1),
        "- Skill checks shard 1/1: verify-c 111111111111\n",
      ]),
    ).toEqual({
      line: "- Skill checks: verify-c 111111111111",
      leftOut: [both, "verify-a (1 of 2 shards passed)"],
    });
  },
);

test(
  "in this repository the skills planned together run each check once, and the two that need every story share those runs",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    const skills = await everySkill();
    const plans = plansOf(skills, false);
    const ran = skills.flatMap(({ skill, checks }) => {
      const orders = plans.find((plan) => plan.skill === skill)?.tasks.map(({ order }) => order);
      const breaks = checks.breaks.map((_, index) => checks.run.length + index);
      expect(orders).toEqual(expect.arrayContaining(breaks));
      return checks.run.filter((_, order) => orders?.includes(order));
    });
    for (const { checks } of skills) {
      for (const run of checks.run) {
        expect(ran.filter((other) => isDeepStrictEqual(other, run))).toHaveLength(1);
      }
    }
    expect(plans.find(({ skill }) => skill === "verify-story-contract")?.needs).toEqual([
      "verify-color-scheme",
    ]);
  },
);

test(
  "the plan lists the legs that run longest first, so the last to start is not a long one",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    const legs = await legsOf(repositoryRoot, "");
    const plans = plansOf(await everySkill(), false);
    const seconds = legs.map(
      ({ skill, shard }) =>
        shardLoads(plans.find((plan) => plan.skill === skill)?.tasks ?? [])[shard - 1],
    );
    expect(seconds).toEqual([...seconds].sort((a, b) => (b ?? 0) - (a ?? 0)));
  },
);

test(
  "the plan puts each leg on one machine, fills a machine up to the target time, and gives a longer leg a machine of its own",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    const leg = (skill: string, share: number): Leg => ({
      skill,
      shard: 1,
      shards: 1,
      seconds: share * shardSecondsTarget,
    });
    const long = leg("verify-long", 1.4);
    const [half, third, sixth, last] = [0.5, 0.35, 0.15, 0.1].map((share, index) =>
      leg(`verify-${index}`, share),
    ) as [Leg, Leg, Leg, Leg];
    expect(machinesOf([long, half, third, sixth, last]).map(({ legs }) => legs)).toEqual([
      [long],
      [half, third, sixth],
      [last],
    ]);
    const planned = await legsOf(repositoryRoot, "", "", [], true);
    const machines = machinesOf(planned);
    expect(machines.flatMap(({ legs }) => legs)).toHaveLength(planned.length);
    expect(new Set(machines.flatMap(({ legs }) => legs))).toEqual(new Set(planned));
    const seconds = planned.reduce((sum, each) => sum + each.seconds, 0);
    expect(machines.length).toBeLessThan((2 * seconds) / shardSecondsTarget + 1);
  },
);

function e2eConfigsOfTheDailyTests(): string[] {
  const scripts = rootManifest().scripts ?? {};
  return verifyChain()
    .filter((command) => command.startsWith("vp run e2e:"))
    .map((command) => {
      const script = scripts[command.slice("vp run ".length)] ?? "";
      return /--config (\S+)/.exec(script)?.[1] ?? "e2e.config.ts";
    });
}

test(
  "the daily run starts when the daily tests do, and each e2e run it leaves out uses a config of those tests",
  { tags: ["rule:job-daily-skill-checks"] },
  async () => {
    const crons = (path: string) =>
      workflowAt<SkillChecksTrigger>(path).on?.schedule?.map(({ cron }) => cron);
    expect(crons(file)).toEqual(crons(".github/workflows/ci.yml"));
    const daily = e2eConfigsOfTheDailyTests();
    expect(daily).toContain("e2e.config.ts");
    expect(daily).toContain("e2e.agents.config.ts");
    const checks = await Promise.all(
      checkSkillNames(repositoryRoot).map((skill) => importChecks(repositoryRoot, skill)),
    );
    const leftOut = checks.flatMap(({ run }) => run).filter(repeatsATest);
    const configs = leftOut.flatMap((run) =>
      run.tool === "e2e" ? [run.config ?? "e2e.config.ts"] : [],
    );
    expect(configs.length).toBeGreaterThan(0);
    expect(configs.filter((config) => !daily.includes(config))).toEqual([]);
  },
);
