import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository.ts";
import { verificationSkillKind } from "#/scripts/verification-skills.ts";
import { catalogVitePlus, workflowAt } from "#/tests/support/workflows.ts";
import { cronProblems } from "#/tests/support/weekly-workflow.ts";

const file = ".github/workflows/skill-checks.yml";

type SkillChecksTrigger = {
  schedule?: { cron?: string }[];
  workflow_dispatch?: unknown;
};

function checkSkills(): string[] {
  const root = join(repositoryRoot, ".agents/skills");
  return readdirSync(root)
    .filter((name) => {
      const directory = join(root, name);
      const kind = verificationSkillKind(directory);
      return (kind === "check" || kind === "formal") && existsSync(join(directory, "checks.ts"));
    })
    .sort();
}

test(
  "every check skill's breaks run weekly and on demand in a matrix that cannot skip or cancel a skill",
  { tags: ["rule:job-weekly-skill-checks"] },
  () => {
    const workflow = workflowAt<SkillChecksTrigger>(file);
    const schedules = workflow.on?.schedule ?? [];
    expect(workflow.on?.workflow_dispatch !== undefined).toBe(true);
    expect(schedules.some(({ cron }) => cronProblems(cron).length === 0)).toBe(true);
    expect(workflow.permissions).toEqual({ contents: "read" });

    const job = workflow.jobs?.checks;
    expect(job?.["timeout-minutes"]).toBe(90);
    expect(job?.["runs-on"]).toBe("ubuntu-latest");
    expect(job?.strategy).toEqual({
      "fail-fast": false,
      matrix: { skill: checkSkills() },
    });
    expect(job).not.toHaveProperty("if");
    expect(job).not.toHaveProperty("needs");
    expect(job).not.toHaveProperty("continue-on-error");

    const [checkout, setup, java, install, browsers, run, ...rest] = job?.steps ?? [];
    expect(checkout).toEqual({ uses: "actions/checkout@v7", with: { "fetch-depth": 0 } });
    expect(setup).toEqual({
      uses: "voidzero-dev/setup-vp@v1.22.0",
      with: { version: catalogVitePlus(), "node-version-file": "package.json", cache: true },
    });
    expect(java?.uses).toMatch(/^actions\/setup-java@/);
    expect(install?.run).toBe("vp install");
    expect(browsers?.run).toBe("vp exec playwright install --with-deps chromium firefox webkit");
    expect(run?.run).toBe("node scripts/run-skill-checks.ts ${{ matrix.skill }} --jobs 2");
    expect(rest).toEqual([]);
  },
);
