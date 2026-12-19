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
const [owner] = name.split("/");
const sharing = ghApiJson(
  `repos/${name}/pulls?state=open&head=${encodeURIComponent(`${owner}:${head}`)}&per_page=1`,
);
if (!Array.isArray(sharing)) throw new Error("GitHub's answer is not a list of pull requests.");
if (sharing.length > 0) {
  console.log(
    `${head} is still the head of an open pull request, whose runs may be among its own, so no run is cancelled.`,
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
let cancelledRuns = 0;
for (const id of ids) {
  const cancelled = spawnSync(
    "gh",
    ["api", "-X", "POST", `repos/${name}/actions/runs/${id}/cancel`],
    {
      encoding: "utf8",
    },
  );
  if (cancelled.status === 0) {
    cancelledRuns += 1;
    console.log(`Cancelled run ${id} of ${head}.`);
  } else {
    const reason = cancelled.stderr?.trim() || cancelled.error?.message;
    console.log(`Left run ${id} of ${head}, which GitHub would not cancel: ${reason}`);
  }
}
console.log(`${cancelledRuns} of ${ids.length} run(s) of ${head} cancelled.`);
if (ids.length > 0 && cancelledRuns === 0) process.exit(1);
