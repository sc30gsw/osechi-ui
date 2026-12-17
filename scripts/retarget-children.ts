import { ghApiJson } from "#/scripts/github-api.ts";
import { mayHaveChildren, pullRequestsIn, retargets } from "#/scripts/merged-pull-requests.ts";

const {
  GH_REPO: name,
  DEFAULT_BRANCH: defaultBranch,
  MERGED_HEAD_REPOSITORY: headRepository,
  MERGED_HEAD: head,
  MERGED_BASE: base,
} = process.env;
if (!name || !defaultBranch || !headRepository || !head || !base) {
  console.error(
    "usage: GH_REPO and DEFAULT_BRANCH name the repository, MERGED_HEAD_REPOSITORY, MERGED_HEAD and MERGED_BASE the merged pull request.",
  );
  process.exit(2);
}
const merged = { headRepository, head, base };
const repository = { name, defaultBranch };
if (!mayHaveChildren(merged, repository)) {
  console.log(
    `${headRepository}:${head} is not a branch of ${name} other than ${defaultBranch}, so no pull request is retargeted.`,
  );
  process.exit(0);
}
const pages = ghApiJson(
  `repos/${name}/pulls?state=open&base=${encodeURIComponent(head)}&per_page=100`,
  ["--paginate", "--slurp"],
);
const open = pullRequestsIn(Array.isArray(pages) ? pages.flat() : pages);
for (const { number, base: target } of retargets(open, merged, repository)) {
  ghApiJson(`repos/${name}/pulls/${number}`, ["-X", "PATCH", "-f", `base=${target}`]);
  console.log(`#${number} now targets ${target}, the branch ${head} merged into.`);
}
