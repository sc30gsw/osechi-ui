import { spawnSync } from "node:child_process";
import { ghApiJson } from "#/scripts/github-api.ts";
import {
  activeStatuses,
  isOwnBranch,
  runsIn,
  runsToCancel,
} from "#/scripts/closed-pull-request-runs.ts";

const {
  GH_REPO: name,
  DEFAULT_BRANCH: defaultBranch,
  CLOSED_HEAD_REPOSITORY: headRepository,
  CLOSED_HEAD: head,
  CLOSED_AT: closedAt,
  GITHUB_RUN_ID: ownRun,
} = process.env;
if (!name || !defaultBranch || !headRepository || !head || !closedAt || !ownRun) {
  console.error(
    "usage: GH_REPO and DEFAULT_BRANCH name the repository, CLOSED_HEAD_REPOSITORY, CLOSED_HEAD and CLOSED_AT the closed pull request, GITHUB_RUN_ID the run to leave alone.",
  );
  process.exit(2);
}
const closed = { headRepository, head, closedAt };
const repository = { name, defaultBranch };
if (!isOwnBranch(closed, repository)) {
  console.log(
    `${headRepository}:${head} is not a branch of ${name} other than ${defaultBranch}, so no run is cancelled.`,
  );
  process.exit(0);
}
const runs = activeStatuses.flatMap((status) =>
  runsIn(
    ghApiJson(
      `repos/${name}/actions/runs?branch=${encodeURIComponent(head)}&status=${status}&per_page=100`,
      ["--paginate", "--slurp"],
    ),
  ),
);
const ids = runsToCancel(runs, closed, repository, Number(ownRun));
for (const id of ids) {
  const cancelled = spawnSync(
    "gh",
    ["api", "-X", "POST", `repos/${name}/actions/runs/${id}/cancel`],
    {
      encoding: "utf8",
    },
  );
  console.log(
    cancelled.status === 0
      ? `Cancelled run ${id} of ${head}.`
      : `Left run ${id} of ${head}, which GitHub would not cancel: ${cancelled.stderr.trim()}`,
  );
}
console.log(`${ids.length} run(s) of ${head} were queued or running when its pull request closed.`);
