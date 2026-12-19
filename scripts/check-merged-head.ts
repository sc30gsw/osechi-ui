import { ghApiJson, field } from "#/scripts/github-api.ts";
import { commitsAhead, leftBehindMessage } from "#/scripts/merged-head.ts";

const {
  GH_REPO: name,
  MERGED_HEAD_REPOSITORY: headRepository,
  MERGED_HEAD: branch,
  MERGED_HEAD_SHA: merged,
} = process.env;
if (!name || !headRepository || !branch || !merged) {
  console.error(
    "usage: GH_REPO names the repository, MERGED_HEAD_REPOSITORY, MERGED_HEAD and MERGED_HEAD_SHA the merged pull request's head.",
  );
  process.exit(2);
}
if (headRepository !== name) {
  console.log(`${headRepository}:${branch} is a branch of a fork, so its tip is not read.`);
  process.exit(0);
}

function tipOf(): string | undefined {
  try {
    const sha = field(
      field(ghApiJson(`repos/${name}/git/ref/heads/${encodeURIComponent(branch ?? "")}`), "object"),
      "sha",
    );
    if (typeof sha !== "string") throw new Error("GitHub's answer has no sha for the branch.");
    return sha;
  } catch (error) {
    if (error instanceof Error && error.message.includes("Not Found")) return undefined;
    throw error;
  }
}

const tip = tipOf();
if (tip === undefined || tip === merged) {
  console.log(`${branch} has no commit beyond the head ${merged.slice(0, 7)} that merged.`);
  process.exit(0);
}
const commits = commitsAhead(ghApiJson(`repos/${name}/compare/${merged}...${tip}`));
if (commits.length === 0) {
  console.log(`${branch} has no commit beyond the head ${merged.slice(0, 7)} that merged.`);
  process.exit(0);
}
console.error(leftBehindMessage({ branch, merged, commits }));
process.exit(1);
