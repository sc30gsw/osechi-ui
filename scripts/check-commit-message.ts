import { readFileSync } from "node:fs";
import {
  aboveScissors,
  commitMessageProblems,
  committerEmailFromIdent,
  parseSessionTrailers,
  subjectOf,
} from "#/scripts/commit-message.ts";
import { docsCommitsChangingCode } from "#/scripts/docs-commits.ts";
import { git, gitRun, pathsIn } from "#/scripts/git.ts";

const amendedCodeAdvice =
  "This hook compares the index with HEAD, so it also refuses an amend that takes the code out of a commit you have not pushed. For that, run git reset --soft HEAD^ and make a new commit.";
const usage = "usage: check-commit-message.ts <commit message file>";

const [messageFile, ...extra] = process.argv.slice(2);
if (messageFile === undefined || extra.length > 0) {
  console.error(usage);
  process.exit(2);
}

const raw = aboveScissors(readFileSync(messageFile, "utf8"));
const cleaned = gitRun(["stripspace", "--strip-comments"], { input: Buffer.from(raw, "utf8") });
if (cleaned.status !== 0) {
  console.error(`git stripspace --strip-comments failed:\n${cleaned.stderr.trim()}`);
  process.exit(1);
}
const trailers = gitRun(["interpret-trailers", "--parse", "--unfold", "--no-divider"], {
  input: Buffer.from(cleaned.stdout, "utf8"),
});
if (trailers.status !== 0) {
  console.error(`git interpret-trailers --parse --unfold failed:\n${trailers.stderr.trim()}`);
  process.exit(1);
}

const isMerge = gitRun(["rev-parse", "-q", "--verify", "MERGE_HEAD"]).status === 0;
const committerEmail = committerEmailFromIdent(git(["var", "GIT_COMMITTER_IDENT"]));
const stagedFiles = isMerge
  ? []
  : pathsIn(git(["diff", "--cached", "--name-only", "--no-renames", "-z"]));
const diff = isMerge
  ? ""
  : git(["diff", "--cached", "-U0", "--no-color", "--no-ext-diff", "--no-renames"]);

const subject = subjectOf(cleaned.stdout);
const problems = [
  ...commitMessageProblems({
    subject,
    message: cleaned.stdout,
    diff,
    committerEmail,
    isMerge,
    stagedFiles,
    sessions: parseSessionTrailers(trailers.stdout),
  }),
  ...(isMerge
    ? []
    : docsCommitsChangingCode([{ sha: "staged", subject, compared: ["--cached"] }]).map(
        (problem) => `${problem} ${amendedCodeAdvice}`,
      )),
];

for (const problem of problems) console.error(problem);
process.exit(problems.length === 0 ? 0 : 1);
