import { readFileSync } from "node:fs";
import { fixesFailsFirstCannotCredit } from "#/scripts/fixes-carry-tests.ts";
import { git, gitRun, pathsIn } from "#/scripts/git.ts";

const pushLine = /^.* (?<localSha>\S+) \S+ (?<remoteSha>\S+)$/;
const unset = /^0+$/;

function remoteHolds(sha: string): string[] {
  return unset.test(sha) || gitRun(["cat-file", "-e", `${sha}^{commit}`]).status !== 0 ? [] : [sha];
}

function pushedCommits(line: string): string[] {
  const { localSha = "", remoteSha = "" } = pushLine.exec(line)?.groups ?? {};
  if (localSha === "" || unset.test(localSha)) return [];
  return git(["rev-list", "--no-merges", localSha, "--not", "--remotes", ...remoteHolds(remoteSha)])
    .split("\n")
    .filter((sha) => sha !== "");
}

const shas = [...new Set(readFileSync(0, "utf8").split("\n").flatMap(pushedCommits))];
const problems = fixesFailsFirstCannotCredit(
  shas.map((sha) => ({
    sha,
    subject: git(["log", "-1", "--format=%s", sha]).trim(),
    files: pathsIn(
      git([
        "diff-tree",
        "-r",
        "-z",
        "--name-only",
        "--no-renames",
        "--root",
        "--no-commit-id",
        sha,
      ]),
    ),
    diff: git(["show", "--format=", "-U0", "--no-color", "--no-ext-diff", "--no-renames", sha]),
  })),
);
for (const problem of problems) console.error(`Refused: ${problem}`);
process.exit(problems.length === 0 ? 0 : 1);
