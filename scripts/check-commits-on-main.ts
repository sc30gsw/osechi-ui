import { spawnSync } from "node:child_process";
import { earlierRuns, hasJudged } from "#/scripts/commits-on-main.ts";
import { git } from "#/scripts/git.ts";
import { ghApiJson } from "#/scripts/github-api.ts";

const {
  GH_REPO: repository,
  WORKFLOW_FILE: workflow,
  DEFAULT_BRANCH: branch,
  GITHUB_RUN_ID: run,
} = process.env;
const [script, ...leftOver] = process.argv.slice(2);
if (!repository || !workflow || !branch || !run || !script || leftOver.length > 0) {
  console.error(
    "usage: check-commits-on-main.ts <check>, with the repository in GH_REPO, the workflow's file name in WORKFLOW_FILE, the default branch in DEFAULT_BRANCH and the run in GITHUB_RUN_ID.",
  );
  process.exit(2);
}
const runs = earlierRuns(
  ghApiJson(
    `repos/${repository}/actions/workflows/${workflow}/runs?branch=${branch}&status=completed&per_page=100`,
  ),
  Number(run),
);
const last = runs.find(({ id }) =>
  hasJudged(ghApiJson(`repos/${repository}/actions/runs/${id}/jobs?per_page=100`), script),
);
const base =
  last?.head ?? git(["rev-list", "-1", "--first-parent", "--before=24.hours", "HEAD"]).trim();
console.log(
  `${script}: the commits of ${base}..HEAD, ${last ? `those since run ${last.id}, the last that judged` : "those of the last day, since no earlier run judged"}.`,
);
const { status } = spawnSync(process.execPath, [script, base, "HEAD"], { stdio: "inherit" });
process.exit(status ?? 1);
