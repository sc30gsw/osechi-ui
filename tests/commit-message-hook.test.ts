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
const customScissors = "; ------------------------ >8 ------------------------";
const validSession = "https://claude.ai/code/session_01AbCdEfGhIjKlMn";
const isolatedGitEnv = {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  SOLIX_PRIVATE_TERMS: "",
};
const temporary: string[] = [];

afterEach(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function scratchHookRepository(): {
  repository: string;
  hooks: string;
  git: (args: string[], expectedStatus?: number, extraEnv?: Record<string, string>) => string;
  runHookGit: (
    args: string[],
    extraEnv?: Record<string, string>,
  ) => { status: number | null; stdout: string; stderr: string };
} {
  const repository = mkdtempSync(join(tmpdir(), "commit-msg-hook-"));
  temporary.push(repository);
  const hooks = join(repository, ".git/test-hooks");
  gitInScratchRepository(repository, ["init", "-q"]);
  gitInScratchRepository(repository, ["config", "user.name", "Test"]);
  gitInScratchRepository(repository, ["config", "user.email", "test@example.com"]);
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
        ...isolatedGitEnv,
        ...extraEnv,
      }),
    runHookGit: (args, extraEnv = {}) => {
      const result = spawnSync(
        "git",
        ["-c", "commit.gpgsign=false", "-c", `core.hooksPath=${hooks}`, ...args],
        {
          cwd: repository,
          encoding: "utf8",
          env: { ...process.env, ...isolatedGitEnv, ...extraEnv },
        },
      );
      return { status: result.status, stdout: result.stdout, stderr: result.stderr };
    },
  };
}

test("pure commit-message helpers strip default and custom scissors, extract subjects and committer emails, and parse session trailers case-insensitively", () => {
  const message = [
    "# comment",
    "fix(core): guard input",
    "",
    "Body.",
    scissors,
    `${sessionTrailer}${validSession}`,
  ].join("\n");
  expect(aboveScissors(message)).not.toContain(validSession);
  expect(
    aboveScissors(["docs: custom", "", customScissors, "+ diff line"].join("\n")),
  ).not.toContain("+ diff line");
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

test(
  "commit-msg refuses a fix commit that stages no verification file with the shared reason, allows one that does, and allows a merge commit named fix:",
  { tags: ["rule:commit-conventional-type-fix"] },
  () => {
    const { repository, git, runHookGit } = scratchHookRepository();

    writeFileSync(join(repository, "app.ts"), "export const a = 1;\n");
    git(["add", "app.ts"]);
    expect(runHookGit(["commit", "-q", "-m", "chore: initial"]).status).toBe(0);

    writeFileSync(join(repository, "app.ts"), "export const a = 2;\n");
    git(["add", "app.ts"]);
    const refused = runHookGit(["commit", "-q", "-m", "fix(core): change without test"]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain("is a fix that changes no file of verificationFiles");

    mkdirSync(join(repository, "tests"));
    writeFileSync(join(repository, "tests/app.test.ts"), "export {};\n");
    git(["add", "tests/app.test.ts"]);
    expect(runHookGit(["commit", "-q", "-m", "fix(core): change with test"]).status).toBe(0);

    git(["checkout", "-q", "-b", "side"]);
    writeFileSync(join(repository, "side.ts"), "export const side = 1;\n");
    git(["add", "side.ts"]);
    expect(runHookGit(["commit", "-q", "-m", "feat: side branch"]).status).toBe(0);

    git(["checkout", "-q", "-"]);
    writeFileSync(join(repository, "main.ts"), "export const main = 1;\n");
    git(["add", "main.ts"]);
    expect(runHookGit(["commit", "-q", "-m", "feat: main branch"]).status).toBe(0);

    expect(runHookGit(["merge", "-q", "--no-ff", "-m", "fix: merge side", "side"]).status).toBe(0);
    expect(git(["log", "-1", "--format=%s"]).trim()).toBe("fix: merge side");
  },
);

test(
  "commit-msg refuses a Claude Code commit or merge without a Claude-Session trailer in its last paragraph, handles custom commentChar scissors, and allows non-Claude commits without one",
  { tags: ["rule:commit-pull-request-adds"] },
  () => {
    const { git, runHookGit } = scratchHookRepository();
    const claudeEnv = {
      GIT_COMMITTER_NAME: "Claude",
      GIT_COMMITTER_EMAIL: claudeCode.committerEmail,
    };
    const missingTrailer = `has no "${sessionTrailer}https://claude.ai/code/session_<id>" trailer`;

    for (const message of [
      "docs: no trailer",
      "docs: co-author only\n\nCo-Authored-By: Claude Opus <noreply@anthropic.com>",
      `docs: trailer not last\n\n${sessionTrailer}${validSession}\n\nTrailing note.`,
      `docs: trailer below scissors\n\n${scissors}\n${sessionTrailer}${validSession}`,
    ]) {
      const refused = runHookGit(["commit", "-q", "--allow-empty", "-m", message], claudeEnv);
      expect(refused.status, message).toBe(1);
      expect(refused.stderr, message).toContain(missingTrailer);
    }

    expect(
      runHookGit(
        [
          "commit",
          "-q",
          "--allow-empty",
          "-m",
          `docs: valid trailer\n\nCo-Authored-By: Claude Opus <noreply@anthropic.com>\nclaude-session: ${validSession}`,
        ],
        claudeEnv,
      ).status,
    ).toBe(0);

    expect(
      runHookGit(
        [
          "commit",
          "-q",
          "--allow-empty",
          "-m",
          `docs: divider before trailer\n\n---\n\n${sessionTrailer}${validSession}`,
        ],
        claudeEnv,
      ).status,
    ).toBe(0);

    expect(
      runHookGit(
        [
          "-c",
          "core.commentChar=;",
          "commit",
          "-q",
          "--allow-empty",
          "-m",
          `docs: custom scissors\n\n${sessionTrailer}${validSession}\n${customScissors}\ndiff --git a/x b/x\n+added`,
        ],
        claudeEnv,
      ).status,
    ).toBe(0);

    git(["checkout", "-q", "-b", "other"]);
    expect(runHookGit(["commit", "-q", "--allow-empty", "-m", "chore: other"]).status).toBe(0);
    git(["checkout", "-q", "-"]);
    expect(runHookGit(["commit", "-q", "--allow-empty", "-m", "chore: base"]).status).toBe(0);

    const refusedMerge = runHookGit(["merge", "-q", "--no-ff", "--no-edit", "other"], claudeEnv);
    expect(refusedMerge.status).toBe(1);
    expect(refusedMerge.stderr).toContain(missingTrailer);
    git(["merge", "--abort"]);

    expect(
      runHookGit(
        [
          "merge",
          "-q",
          "--no-ff",
          "-m",
          "Merge branch 'other'",
          "-m",
          `${sessionTrailer}${validSession}`,
          "other",
        ],
        claudeEnv,
      ).status,
    ).toBe(0);
    expect(git(["log", "-1", "--format=%s"]).trim()).toBe("Merge branch 'other'");
  },
);

test("check-commit-message.ts runs cleanly under isolated git config and exits 2 on bad arguments", () => {
  const { repository } = scratchHookRepository();
  const messageFile = join(repository, "COMMIT_EDITMSG");
  writeFileSync(messageFile, "chore: standalone check\n");
  const ok = spawnSync(process.execPath, [checkScript, messageFile], {
    cwd: repository,
    encoding: "utf8",
    env: { ...process.env, ...isolatedGitEnv },
  });
  const badUsage = spawnSync(process.execPath, [checkScript], {
    cwd: repository,
    encoding: "utf8",
    env: { ...process.env, ...isolatedGitEnv },
  });

  expect(ok.status).toBe(0);
  expect(ok.stderr).toBe("");
  expect(badUsage.status).toBe(2);
});
