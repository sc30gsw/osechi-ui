import { ghApiJson, ghApiPages } from "#/scripts/github-api.ts";
import { mayHaveChildren, pullRequestsIn, retargets } from "#/scripts/merged-pull-requests.ts";

const {
  GH_REPO: name,
  DEFAULT_BRANCH: defaultBranch,
  MERGED_HEAD_REPOSITORY: headRepository,
  MERGED_HEAD: head,
  MERGED_BASE: base,
  MERGED_AT: mergedAt,
} = process.env;
if (!name || !defaultBranch || !headRepository || !head || !base || !mergedAt) {
  console.error(
    "usage: GH_REPO and DEFAULT_BRANCH name the repository, MERGED_HEAD_REPOSITORY, MERGED_HEAD, MERGED_BASE and MERGED_AT the merged pull request.",
  );
  process.exit(2);
}
const merged = { headRepository, head, base, mergedAt };
const repository = { name, defaultBranch };
if (!mayHaveChildren(merged, repository)) {
  console.log(
    `${headRepository}:${head} is not a branch of ${name} other than ${defaultBranch}, so no pull request is retargeted.`,
  );
  process.exit(0);
}
const targeting = pullRequestsIn(
  ghApiPages(`repos/${name}/pulls?state=all&base=${encodeURIComponent(head)}&per_page=100`).flat(),
);
for (const { number, base: target, reopen } of retargets(targeting, merged, repository)) {
  ghApiJson(`repos/${name}/pulls/${number}`, { flags: ["-X", "PATCH", "-f", `base=${target}`] });
  if (reopen) {
    ghApiJson(`repos/${name}/pulls/${number}`, { flags: ["-X", "PATCH", "-f", "state=open"] });
  }
  console.log(
    `#${number} now targets ${target}, the branch ${head} merged into${reopen ? ", and is open again" : ""}.`,
  );
}
