import { ghApiJson } from "#/scripts/github-api.ts";
import { pullRequestsIn, retargets } from "#/scripts/merged-pull-requests.ts";

const {
  GH_REPO: repository,
  DEFAULT_BRANCH: defaultBranch,
  MERGED_HEAD_REPOSITORY: headRepository = "",
  MERGED_HEAD: head,
  MERGED_BASE: base,
} = process.env;
if (!repository || !defaultBranch || !head || !base) {
  console.error(
    "usage: GH_REPO and DEFAULT_BRANCH name the repository, MERGED_HEAD_REPOSITORY, MERGED_HEAD and MERGED_BASE the merged pull request.",
  );
  process.exit(2);
}
const pages = ghApiJson(
  `repos/${repository}/pulls?state=open&base=${encodeURIComponent(head)}&per_page=100`,
  ["--paginate", "--slurp"],
);
const open = pullRequestsIn(Array.isArray(pages) ? pages.flat() : pages);
for (const { number, base: target } of retargets(
  open,
  { headRepository, head, base },
  { name: repository, defaultBranch },
)) {
  ghApiJson(`repos/${repository}/pulls/${number}`, ["-X", "PATCH", "-f", `base=${target}`]);
  console.log(`#${number} now targets ${target}, the branch ${head} merged into.`);
}
