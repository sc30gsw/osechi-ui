import { field } from "#/scripts/github-api.ts";

type LeftBehind = { branch: string; merged: string; commits: string[] };

function subjectOf(message: unknown): string {
  return typeof message === "string" ? (message.split("\n")[0] ?? "") : "";
}

export function commitsAhead(comparison: unknown): string[] {
  const commits = field(comparison, "commits");
  if (!Array.isArray(commits)) throw new Error("GitHub's comparison holds no list of commits.");
  const ahead = field(comparison, "ahead_by");
  if (typeof ahead !== "number" || ahead === 0) return [];
  return commits.map((commit: unknown) => {
    const sha = field(commit, "sha");
    if (typeof sha !== "string") throw new Error("GitHub's comparison holds a commit with no sha.");
    return `${sha.slice(0, 7)} ${subjectOf(field(field(commit, "commit"), "message"))}`;
  });
}

export function leftBehindMessage({ branch, merged, commits }: LeftBehind): string {
  return `${branch} holds ${commits.length} commit${commits.length === 1 ? "" : "s"} the pull request did not merge, pushed after the head ${merged.slice(0, 7)} that merged:\n${commits.map((commit) => `  ${commit}`).join("\n")}\nOpen a pull request for them from a branch started again from the base, or tell the owner.`;
}
