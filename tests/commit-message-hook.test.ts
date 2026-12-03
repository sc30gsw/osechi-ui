import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { afterEach, expect, test } from "vite-plus/test";
import {
  aboveScissors,
  commitMessageProblems,
  committerEmailFromIdent,
  parseSessionTrailers,
  subjectOf,
} from "#/scripts/commit-message.ts";
import { claudeCode, sessionTrailer } from "#/scripts/pull-request-text.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const commitMessageHook = join(repositoryRoot, ".vite-hooks/commit-msg");
const checkScript = join(repositoryRoot, "scripts/check-commit-message.ts");
const scissors = "# ------------------------ >8 ------------------------";
const validSession = "https://claude.ai/code/session_01AbCdEfGhIjKlMn";
const temporary: string[] = [];

afterEach(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function scratchHookRepository(): {
  repository: string;
  hooks: string;
  git: (args: string[], expectedStatus?: number, extraEnv?: Record<string, string>) => string;
} {
  const repository = mkdtempSync(join(tmpdir(), "commit-msg-hook-"));
  temporary.push(repository);
  const hooks = join(repository, ".git/test-hooks");
  gitInScratchRepository(repository, ["init", "-q"]);
  mkdirSync(hooks);
  symlinkSync(join(repositoryRoot, "scripts"), join(repository, "scripts"));
  symlinkSync(join(repositoryRoot, "package.json"), join(repository, "package.json"));
  const hook = join(hooks, "commit-msg");
  writeFileSync(hook, `#!/bin/sh -e\n${readFileSync(commitMessageHook, "utf8")}`);
  chmodSync(hook, 0o755);
  return {
    repository,
    hooks,
    git: (args, expectedStatus = 0, extraEnv = {}) =>
      gitInScratchRepository(repository, args, expectedStatus, {
        ...process.env,
        ...extraEnv,
        SOLIX_PRIVATE_TERMS: "",
      }),
  };
}

test("pure commit-message helpers strip scissors, extract subjects and committer emails, and parse session trailers case-insensitively", () => {
  const message = [
    "# comment",
    "fix(core): guard input",
    "",
    "Body.",
    scissors,
    `${sessionTrailer}${validSession}`,
  ].join("\n");
  expect(aboveScissors(message)).not.toContain(validSession);
  expect(subjectOf("\n\n  fix(core): guard input  \n\nBody")).toBe("fix(core): guard input");
  expect(committerEmailFromIdent("Claude <noreply@anthropic.com> 1700000000 +0000")).toBe(
    "noreply@anthropic.com",
  );
  expect(
    parseSessionTrailers(
      `Co-Authored-By: Claude <noreply@anthropic.com>\nclaude-session: ${validSession}\n`,
    ),
  ).toEqual([validSession]);
  expect(
    commitMessageProblems({
      subject: "fix(core): broken",
      committerEmail: "owner@example.com",
      isMerge: false,
      stagedFiles: ["packages/core/src/Box.tsx"],
      sessions: [],
    }),
  ).toEqual([expect.stringContaining("is a fix that changes no file of verificationFiles")]);
  expect(
    commitMessageProblems({
      subject: "fix: merge branch",
      committerEmail: "owner@example.com",
      isMerge: true,
      stagedFiles: [],
      sessions: [],
    }),
  ).toEqual([]);
});

test("commit-msg refuses a fix commit that stages no verification file, allows one that does, and allows a merge commit named fix:", () => {
  const { repository, hooks, git } = scratchHookRepository();
  const commit = (message: string, expectedStatus = 0) =>
    git(["-c", `core.hooksPath=${hooks}`, "commit", "-q", "-m", message], expectedStatus);

  writeFileSync(join(repository, "app.ts"), "export const a = 1;\n");
  git(["add", "app.ts"]);
  commit("chore: initial");

  writeFileSync(join(repository, "app.ts"), "export const a = 2;\n");
  git(["add", "app.ts"]);
  commit("fix(core): change without test", 1);

  mkdirSync(join(repository, "tests"));
  writeFileSync(join(repository, "tests/app.test.ts"), "export {};\n");
  git(["add", "tests/app.test.ts"]);
  commit("fix(core): change with test", 0);

  git(["checkout", "-q", "-b", "side"]);
  writeFileSync(join(repository, "side.ts"), "export const side = 1;\n");
  git(["add", "side.ts"]);
  commit("feat: side branch");

  git(["checkout", "-q", "-"]);
  writeFileSync(join(repository, "main.ts"), "export const main = 1;\n");
  git(["add", "main.ts"]);
  commit("feat: main branch");

  git(["-c", `core.hooksPath=${hooks}`, "merge", "-q", "--no-ff", "-m", "fix: merge side", "side"]);
  expect(git(["log", "-1", "--format=%s"]).trim()).toBe("fix: merge side");
});

test("commit-msg refuses a Claude Code commit or merge without a Claude-Session trailer in its last paragraph and allows one with it or under another identity", () => {
  const { hooks, git } = scratchHookRepository();
  const claudeEnv = {
    GIT_COMMITTER_NAME: "Claude",
    GIT_COMMITTER_EMAIL: claudeCode.committerEmail,
  };
  const commitAsClaude = (message: string, expectedStatus = 0) =>
    git(
      ["-c", `core.hooksPath=${hooks}`, "commit", "-q", "--allow-empty", "-m", message],
      expectedStatus,
      claudeEnv,
    );

  commitAsClaude("docs: no trailer", 1);
  commitAsClaude("docs: co-author only\n\nCo-Authored-By: Claude Opus <noreply@anthropic.com>", 1);
  commitAsClaude(`docs: trailer not last\n\n${sessionTrailer}${validSession}\n\nTrailing note.`, 1);
  commitAsClaude(
    `docs: trailer below scissors\n\n${scissors}\n${sessionTrailer}${validSession}`,
    1,
  );
  commitAsClaude(
    `docs: valid trailer\n\nCo-Authored-By: Claude Opus <noreply@anthropic.com>\nclaude-session: ${validSession}`,
    0,
  );

  git(["checkout", "-q", "-b", "other"]);
  git(["commit", "-q", "--allow-empty", "-m", "chore: other"]);
  git(["checkout", "-q", "-"]);
  git(["commit", "-q", "--allow-empty", "-m", "chore: base"]);

  git(
    ["-c", `core.hooksPath=${hooks}`, "merge", "-q", "--no-ff", "--no-edit", "other"],
    1,
    claudeEnv,
  );
  git(["merge", "--abort"]);
  git(
    [
      "-c",
      `core.hooksPath=${hooks}`,
      "merge",
      "-q",
      "--no-ff",
      "-m",
      "Merge branch 'other'",
      "-m",
      `${sessionTrailer}${validSession}`,
      "other",
    ],
    0,
    claudeEnv,
  );
  expect(git(["log", "-1", "--format=%s"]).trim()).toBe("Merge branch 'other'");
});

test("check-commit-message.ts runs in under one second on a staged commit message", () => {
  const { repository } = scratchHookRepository();
  const messageFile = join(repository, "COMMIT_EDITMSG");
  writeFileSync(messageFile, "chore: measure speed\n");
  const start = performance.now();
  const run = spawnSync(process.execPath, [checkScript, messageFile], {
    cwd: repository,
    encoding: "utf8",
  });
  const elapsedMs = performance.now() - start;

  expect(run.status).toBe(0);
  expect(elapsedMs).toBeLessThan(1000);
});
