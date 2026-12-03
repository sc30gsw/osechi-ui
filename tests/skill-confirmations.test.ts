import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  claudeCode,
  footer,
  type PullRequestChanges,
  type PullRequestCommit,
  problemsOf,
  reviewLines,
  sessionTrailer,
} from "#/scripts/pull-request-text.ts";
import { workspaceFile } from "#/scripts/pnpm-settings.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const textCheck = join(repositoryRoot, "scripts/check-pull-request-text.ts");
const title = "build(deps): bump the catalog";
const skill = ".agents/skills/verify-primitives/SKILL.md";
const covered = ["packages/primitives", workspaceFile];
const lagging = "was last confirmed against";
const session = "https://claude.ai/code/session_01AbCdEf";

function skillConfirmedAt(commit: string): string {
  return `# Verify primitives\n\nLast confirmed against commit \`${commit}\`. Run \`git diff ${commit} -- ${covered.join(" ")}\`. Move the commit forward only after you have confirmed the table.\n`;
}

function bodyReviewedAt(commit: string): string {
  return `## Scope\n\nText.\n\n## Verification\n\n${reviewLines["comment-sicko"]}${commit}.\n${reviewLines.Thermos}${commit}.\n\n${footer}\n\n${session}\n`;
}

function commitOf(sha: string, parent: string, files: readonly string[]): PullRequestCommit {
  return {
    sha,
    subject: "change",
    parents: [parent],
    committerEmail: claudeCode.committerEmail,
    sessions: [session],
    files,
    linesOf: () => ({ removed: [], added: [] }),
  };
}

function laggingProblems(confirmedAt: string, commits: readonly PullRequestCommit[]): string[] {
  const changes: PullRequestChanges = {
    files: [...new Set(commits.flatMap(({ files }) => files))],
    commits,
    confirmations: [{ skill, commit: confirmedAt, diffCommit: confirmedAt, paths: covered }],
  };
  return problemsOf({ title, body: "" }, changes).filter((problem) => problem.includes(lagging));
}

const bump = commitOf("b".repeat(40), "a".repeat(40), [workspaceFile]);
const notes = commitOf("c".repeat(40), bump.sha, ["docs/notes.md"]);
const code = commitOf("d".repeat(40), notes.sha, ["packages/primitives/src/index.ts"]);

test("a check skill confirmed before the pull request, whose covered code the pull request changes, is refused with the files it covers", () => {
  expect(laggingProblems("1234567", [bump, notes])).toEqual([
    `${skill} was last confirmed against 1234567, but the pull request's commits after it change ${workspaceFile}, which it covers. Confirm it against the last commit that changes them, as step 3 of open-pull-request says, and name that commit.`,
  ]);
});

test("a check skill confirmed against a commit outside the pull request's history passes while the pull request changes none of the code it covers", () => {
  expect(laggingProblems("1234567", [notes])).toEqual([]);
});

test("a check skill confirmed against a commit of the pull request is refused only for covered code a later commit changes", () => {
  expect(laggingProblems(bump.sha.slice(0, 7), [bump, notes])).toEqual([]);
  expect(laggingProblems(bump.sha.slice(0, 7), [bump, notes, code])).toEqual([
    expect.stringContaining("after it change packages/primitives/src/index.ts, which it covers"),
  ]);
  expect(laggingProblems(code.sha.slice(0, 7), [bump, notes, code])).toEqual([]);
});

test("a confirmation that names the start of two commits of the pull request asks for more of the hash", () => {
  const twin = commitOf(`${bump.sha.slice(0, 7)}${"e".repeat(33)}`, bump.sha, ["docs/notes.md"]);

  expect(laggingProblems(bump.sha.slice(0, 7), [bump, twin])).toEqual([
    `${skill} was last confirmed against ${bump.sha.slice(0, 7)}, which is the start of 2 commits of this pull request. Write more of its hash.`,
  ]);
});

test(
  "the text check refuses the state #54 was pushed in at 5a31471c, and passes once the skill is confirmed after review",
  { tags: ["rule:pull-request-text-one-minute"] },
  async () => {
    await inTemporaryTree({ [workspaceFile]: "catalog: {}\n" }, (root) => {
      const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
      const write = (file: string, text: string, message: string) => {
        mkdirSync(dirname(join(root, file)), { recursive: true });
        writeFileSync(join(root, file), text);
        git("add", "--all");
        git("commit", "--quiet", `--message=${message}\n\n${sessionTrailer}${session}`);
        return git("rev-parse", "--short=8", "HEAD");
      };
      const check = (body: string) => {
        writeFileSync(join(root, ".git/pull-request.md"), `${title}\n\n${body}`);
        return spawnSync(
          process.execPath,
          [textCheck, "--file", join(root, ".git/pull-request.md"), "--base", "main"],
          { cwd: root, encoding: "utf8", env: { ...process.env, SOLIX_PRIVATE_TERMS: "" } },
        ).stderr;
      };
      git("init", "--quiet", "--initial-branch=main");
      const base = write(skill, skillConfirmedAt("0000000"), "add the skill");
      write(skill, skillConfirmedAt(base), "confirm the skill");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "--create", "topic");
      const bumped = write(workspaceFile, "catalog: { a: 2 }\n", "bump a");

      expect(check(bodyReviewedAt(bumped))).toContain(
        `${skill} was last confirmed against ${base}, but the pull request's commits after it change ${workspaceFile}, which it covers.`,
      );
      write(skill, skillConfirmedAt(bumped), "confirm the skill at the bump");
      expect(check(bodyReviewedAt(bumped))).toBe("");
    });
  },
);
