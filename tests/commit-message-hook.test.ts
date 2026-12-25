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
  raisedTimeouts,
  subjectOf,
  unmeasuredTimeoutProblems,
} from "#/scripts/commit-message.ts";
import type { GitRun } from "#/scripts/git.ts";
import { claudeCode, sessionTrailer } from "#/scripts/pull-request-text.ts";
import { gitInScratchRepository, runInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const commitMessageHook = join(repositoryRoot, ".vite-hooks/commit-msg");
const checkScript = join(repositoryRoot, "scripts/check-commit-message.ts");
const scissors = "# ------------------------ >8 ------------------------";
const customScissors = "; ------------------------ >8 ------------------------";
const validSession = "https://claude.ai/code/session_01AbCdEfGhIjKlMn";
const isolatedGitEnv = {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  OSECHI_PRIVATE_TERMS: "",
};
const temporary: string[] = [];

afterEach(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function scratchHookRepository(): {
  repository: string;
  hooks: string;
  git: (args: string[], expectedStatus?: number, extraEnv?: Record<string, string>) => string;
  runHookGit: (args: string[], extraEnv?: Record<string, string>) => GitRun;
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
      gitInScratchRepository(repository, args, expectedStatus, { ...isolatedGitEnv, ...extraEnv }),
    runHookGit: (args, extraEnv = {}) =>
      runInScratchRepository(repository, ["-c", `core.hooksPath=${hooks}`, ...args], {
        ...isolatedGitEnv,
        ...extraEnv,
      }),
  };
}

test("pure commit-message helpers strip default and custom scissors, extract subjects and committer emails, parse session trailers case-insensitively, and refuse a fix that changes no verification file but not a merge named fix:", () => {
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
      message: "fix(core): broken\n",
      diff: "",
      committerEmail: "owner@example.com",
      isMerge: false,
      stagedFiles: ["packages/core/src/Box.tsx"],
      sessions: [],
    }),
  ).toEqual([expect.stringContaining("is a fix that changes no file of verificationFiles")]);
  expect(
    commitMessageProblems({
      subject: "fix: merge branch",
      message: "fix: merge branch\n",
      diff: "",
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
  "the refusal of a docs commit says that a comment outside a script file and Markdown in a fixtures folder are code, and gives the way out of an amend that takes the code out",
  { tags: ["rule:commit-docs-changes-no-code"] },
  () => {
    const { repository, git, runHookGit } = scratchHookRepository();
    const write = (file: string, text: string) => {
      writeFileSync(join(repository, file), text);
      git(["add", file]);
    };
    mkdirSync(join(repository, "fixtures"));
    write("fixtures/a.md", "a\n");
    write("a.yml", "a: 1\n");
    write("a.ts", "f();\n");
    write("a.md", "a\n");
    expect(runHookGit(["commit", "-q", "-m", "chore: initial"]).status).toBe(0);

    write("a.yml", "# One.\na: 1\n");
    const commented = runHookGit(["commit", "-q", "-m", "docs: explain a"]);
    expect(commented.status).toBe(1);
    expect(commented.stderr).toContain(
      "comments in script files (.ts, .mjs, .tsx). A file of any other kind is code, its comments included, and so is a script file added, deleted or changed in mode.",
    );
    git(["reset", "-q", "--hard"]);

    write("fixtures/a.md", "b\n");
    expect(runHookGit(["commit", "-q", "-m", "docs: explain a"]).stderr).toContain(
      "changes code in fixtures/a.md. A docs commit changes only documentationFiles in scripts/docs-commits.ts outside a fixtures folder,",
    );
    git(["reset", "-q", "--hard"]);

    write("a.ts", "g();\n");
    write("a.md", "b\n");
    expect(runHookGit(["commit", "-q", "-m", "feat: g"]).status).toBe(0);
    git(["checkout", "-q", "HEAD^", "--", "a.ts"]);
    const amended = runHookGit(["commit", "-q", "--amend", "-m", "docs: b"]);
    expect(amended.status).toBe(1);
    expect(amended.stderr).toContain("run git reset --soft HEAD^ and make a new commit");
    git(["reset", "-q", "--soft", "HEAD^"]);
    expect(runHookGit(["commit", "-q", "-m", "docs: b"]).status).toBe(0);
  },
);

test(
  "commit-msg refuses a docs commit that renames a script file, naming both paths, with rename detection on in git",
  { tags: ["rule:commit-docs-changes-no-code"] },
  () => {
    const { repository, git, runHookGit } = scratchHookRepository();
    git(["config", "diff.renames", "true"]);
    writeFileSync(join(repository, "a.ts"), "f();\n");
    git(["add", "a.ts"]);
    expect(runHookGit(["commit", "-q", "-m", "chore: initial"]).status).toBe(0);

    git(["mv", "a.ts", "b.ts"]);
    const renamed = runHookGit(["commit", "-q", "-m", "docs: move a"]);
    expect(renamed.status).toBe(1);
    expect(renamed.stderr).toContain("changes code in a.ts, b.ts.");
  },
);

test(
  "commit-msg refuses a docs commit that adds a submodule, whose entry git cannot read as a file",
  { tags: ["rule:commit-docs-changes-no-code"] },
  () => {
    const { git, runHookGit } = scratchHookRepository();
    git(["update-index", "--add", "--cacheinfo", `160000,${"1".repeat(40)},vendor`]);

    expect(runHookGit(["commit", "-q", "-m", "docs: add vendor"]).stderr).toContain(
      '"docs: add vendor" is a docs commit that changes code in vendor.',
    );
  },
);

const defineVariables = (rows: string, comment: string) =>
  `/** ${comment} */
export function defineVariables<const Rows extends VariableRows>(
  component: string,
  rows: ${rows},
): Variables<Rows> {
  return { component, rows };
}
`;
const rowsBefore = "Rows";
const rowsAfter = "Rows & { readonly [Name in keyof Rows]: { readonly within?: keyof Rows } }";

test(
  "commit-msg refuses a docs commit that changes a type beside a README, as 26868ff8 did, and lets through one that changes the README and a doc comment, and a merge named docs:",
  { tags: ["rule:commit-docs-changes-no-code"] },
  () => {
    const { repository, git, runHookGit } = scratchHookRepository();
    const write = (file: string, text: string) => {
      mkdirSync(join(repository, file, ".."), { recursive: true });
      writeFileSync(join(repository, file), text);
      git(["add", file]);
    };
    write("packages/core/README.md", "Keeps nothing.\n");
    write("packages/core/src/variables.ts", defineVariables(rowsBefore, "The rows."));
    expect(runHookGit(["commit", "-q", "-m", "docs: initial"]).stderr).toContain(
      "is a docs commit that changes code in packages/core/src/variables.ts",
    );
    expect(runHookGit(["commit", "-q", "-m", "chore: initial"]).status).toBe(0);

    write("packages/core/README.md", "Keeps the values.\n");
    write("packages/core/src/variables.ts", defineVariables(rowsAfter, "The rows."));
    const subject = "docs(core): say that unstyled keeps the values layout props set";
    const refused = runHookGit(["commit", "-q", "-m", subject]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain(
      `"${subject}" is a docs commit that changes code in packages/core/src/variables.ts.`,
    );

    write("packages/core/src/variables.ts", defineVariables(rowsBefore, "The rows, by name."));
    expect(runHookGit(["commit", "-q", "-m", subject]).status).toBe(0);

    write("packages/core/src/variables.ts", defineVariables(rowsBefore, "The rows."));
    git(["update-index", "--chmod=+x", "packages/core/src/variables.ts"]);
    expect(runHookGit(["commit", "-q", "-m", subject]).stderr).toContain(
      "changes code in packages/core/src/variables.ts",
    );
    git(["reset", "-q", "--hard"]);

    git(["checkout", "-q", "-b", "side"]);
    write("packages/core/src/variables.ts", defineVariables(rowsAfter, "The rows, by name."));
    expect(runHookGit(["commit", "-q", "-m", "refactor: type the rows"]).status).toBe(0);
    git(["checkout", "-q", "-"]);
    expect(runHookGit(["merge", "-q", "--no-ff", "-m", "docs: merge side", "side"]).status).toBe(0);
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

const rulesTable = "| Id | Rule | Level | Enforced by |\n| --- | --- | --- | --- |\n";
const keptRow = "| kept-rule | Kept. | test | `tests/app.test.ts`. |\n";
const addedRow = "| added-rule | Added. | test | `tests/app.test.ts`. |\n";
const cannotCredit = "is a fix that fails-first cannot credit";
const waysOut =
  "Add a test that fails at run time without the fix, land a new row and its test in an earlier commit that is not a fix, or type this commit feat.";

test(
  "commit-msg refuses a fix whose test is tagged with a row the same commit adds, as #192 and #243 were, and a fix whose only tests are type tests, as #170's were, and lets each through typed feat or with a test or spec entry that can fail there",
  { tags: ["rule:fix-commit-fails-first-credit"] },
  () => {
    const { repository, git, runHookGit } = scratchHookRepository();
    const write = (file: string, text: string) => {
      mkdirSync(join(repository, file, ".."), { recursive: true });
      writeFileSync(join(repository, file), text);
      git(["add", file]);
    };
    write("AGENTS.md", `${rulesTable}${keptRow}`);
    write("app.ts", "export const a = 1;\n");
    write("tests/app.test.ts", "export {};\n");
    expect(runHookGit(["commit", "-q", "-m", "chore: initial"]).status).toBe(0);

    write("AGENTS.md", `${rulesTable}${keptRow}${addedRow}`);
    write("app.ts", "export const a = 2;\n");
    write("tests/app.test.ts", 'test("a", { tags: ["rule:added-rule"] }, () => {});\n');
    const rowAndTest = runHookGit(["commit", "-q", "-m", "fix(core): a, with its rule"]);
    expect(rowAndTest.status).toBe(1);
    expect(rowAndTest.stderr).toContain(
      `"fix(core): a, with its rule" ${cannotCredit}, since no test it changes can fail on its parent: tests/app.test.ts is tagged rule:added-rule, which this same commit adds to AGENTS.md, so it cannot load there. ${waysOut}`,
    );
    expect(runHookGit(["commit", "-q", "-m", "feat(core): a, with its rule"]).status).toBe(0);

    write("AGENTS.md", `${rulesTable}${keptRow.replace("Kept.", "Kept, reworded.")}${addedRow}`);
    write("app.ts", "export const a = 3;\n");
    write("tests/app.test.ts", 'test("a", { tags: ["rule:kept-rule"] }, () => {});\n');
    expect(runHookGit(["commit", "-q", "-m", "fix(core): a, under a reworded row"]).status).toBe(0);

    write("app.ts", "export const a = 4;\n");
    write("tests/app-types.test.ts", "expectTypeOf(a).toBeNumber();\n");
    const typesOnly = runHookGit(["commit", "-q", "-m", "fix(core): a's type"]);
    expect(typesOnly.status).toBe(1);
    expect(typesOnly.stderr).toContain(
      `"fix(core): a's type" ${cannotCredit}, since no test it changes can fail on its parent: tests/app-types.test.ts is a type test, which passes there at run time. ${waysOut}`,
    );
    write("tests/app.test.ts", 'test("a", () => expect(a).toBe(4));\n');
    expect(runHookGit(["commit", "-q", "-m", "fix(core): a's type and value"]).status).toBe(0);

    write("app.ts", "export const a = 5;\n");
    write("tests/app-types.test.ts", "expectTypeOf(a).toEqualTypeOf<number>();\n");
    write("packages/core/spec/Button.ts", "export const buttonSpec = {};\n");
    expect(runHookGit(["commit", "-q", "-m", "fix(core): a's type and entry"]).status).toBe(0);
  },
);

test(
  "commit-msg lets through a fix with a test that can fail on its parent beside one tagged with a row the same commit adds, and refuses a fix whose only test left, once a deleted one is set aside, is a type test",
  { tags: ["rule:fix-commit-fails-first-credit"] },
  () => {
    const { repository, git, runHookGit } = scratchHookRepository();
    const write = (file: string, text: string) => {
      mkdirSync(join(repository, file, ".."), { recursive: true });
      writeFileSync(join(repository, file), text);
      git(["add", file]);
    };
    write("AGENTS.md", `${rulesTable}${keptRow}`);
    write("app.ts", "export const a = 1;\n");
    write("tests/old.test.ts", 'test("old", () => expect(a).toBe(1));\n');
    write("tests/foo-types.test.ts", "expectTypeOf(a).toBeNumber();\n");
    expect(runHookGit(["commit", "-q", "-m", "chore: initial"]).status).toBe(0);

    write("AGENTS.md", `${rulesTable}${keptRow}${addedRow}`);
    write("app.ts", "export const a = 2;\n");
    write("tests/a.test.ts", 'test("a", { tags: ["rule:kept-rule"] }, () => expect(a).toBe(2));\n');
    write("tests/b.test.ts", 'test("b", { tags: ["rule:added-rule"] }, () => {});\n');
    expect(
      runHookGit(["commit", "-q", "-m", "fix(core): a, with a new rule beside"]),
    ).toMatchObject({ status: 0, stderr: expect.not.stringContaining(cannotCredit) });

    write("app.ts", "export const a = 3;\n");
    write("tests/foo-types.test.ts", "expectTypeOf(a).toEqualTypeOf<number>();\n");
    git(["rm", "-q", "tests/old.test.ts"]);
    const typesLeft = runHookGit(["commit", "-q", "-m", "fix(core): a's type, old test gone"]);
    expect(typesLeft.status).toBe(1);
    expect(typesLeft.stderr).toContain(
      `"fix(core): a's type, old test gone" ${cannotCredit}, since no test it changes can fail on its parent: tests/foo-types.test.ts is a type test, which passes there at run time. ${waysOut}`,
    );
  },
);

const replayLimitSubject = "test(skills): give the model replay of verify-formal-tabs 15 minutes";
const replayLimitDiff = [
  "diff --git a/.agents/skills/verify-formal-tabs/checks.ts b/.agents/skills/verify-formal-tabs/checks.ts",
  "index 1c936bf2..683b800d 100644",
  "--- a/.agents/skills/verify-formal-tabs/checks.ts",
  "+++ b/.agents/skills/verify-formal-tabs/checks.ts",
  "@@ -29 +29 @@ export default skillChecks({",
  '-    { tool: "e2e", files: replayFiles, timeoutMs: 600_000 },',
  '+    { tool: "e2e", files: replayFiles, timeoutMs: 900_000 },',
  "",
].join("\n");
const replayLimitMessage = [
  replayLimitSubject,
  "",
  "The replay run took 493 s and 502 s in CI before main was merged, and 614 s and 616 s after",
  "it, which ended at the 600 s limit twice.",
  "",
].join("\n");
const unmeasured = "with no measurement. Measure what fills the wait";

function diffOf(file: string, removed: readonly string[], added: readonly string[]): string {
  return [
    `diff --git a/${file} b/${file}`,
    `--- a/${file}`,
    `+++ b/${file}`,
    "@@ -1 +1 @@",
    ...removed.map((line) => `-${line}`),
    ...added.map((line) => `+${line}`),
    "",
  ].join("\n");
}

test("raisedTimeouts reads only the changed lines and pairs each timeout with the one its hunk removes", () => {
  expect(raisedTimeouts(replayLimitDiff)).toEqual([
    {
      file: ".agents/skills/verify-formal-tabs/checks.ts",
      key: "timeoutMs",
      from: 600_000,
      to: 900_000,
    },
  ]);
  expect(
    raisedTimeouts(
      [
        diffOf(
          ".github/workflows/ci.yml",
          ["    timeout-minutes: 30"],
          ["    timeout-minutes: 60"],
        ),
        diffOf(
          "a.test.ts",
          ['test("a", { "timeout": 1000 }, run);'],
          ['test("a", { "timeout": 2000 }, run);'],
        ),
        diffOf(
          "b.ts",
          ["const replayTimeoutMs = 10 * 60_000;"],
          ["const replayTimeoutMs = 15 * 60_000;"],
        ),
        diffOf("c.ts", ["  testTimeout: 5000,"], ["  testTimeout: 4000,"]),
        diffOf("d.ts", [], ["const buildTimeout = 90_000;"]),
        diffOf("e.ts", ["const retries = 2;"], ["const retries = 3;"]),
      ].join(""),
    ),
  ).toEqual([
    { file: ".github/workflows/ci.yml", key: "timeout-minutes", from: 30, to: 60 },
    { file: "a.test.ts", key: "timeout", from: 1000, to: 2000 },
    { file: "b.ts", key: "replayTimeoutMs", from: 600_000, to: 900_000 },
  ]);
});

test(
  "raisedTimeouts pairs a timeout only with the removed one of its own text up to its key under the same owning lines of its hunk, and names each raise once per file and key, which 0e3e7cf named seven times",
  { tags: ["rule:commit-raises-timeout-measured"] },
  () => {
    expect(
      raisedTimeouts(
        [
          diffOf(
            "a.test.ts",
            ['test("quick", { timeout: 1_000 }, run);', 'test("slow", { timeout: 60_000 }, run);'],
            ['test("slow", { timeout: 60_000 }, runSlowly);'],
          ),
          diffOf(
            ".github/workflows/ci.yml",
            ["  lint:", "    runs-on: ubuntu-latest", "    timeout-minutes: 5"],
            ["  e2e:", "    runs-on: ubuntu-latest", "    timeout-minutes: 30"],
          ),
        ].join(""),
      ),
    ).toEqual([]);
    expect(
      raisedTimeouts(
        [
          diffOf(
            ".github/workflows/ci.yml",
            ["  lint:", "    runs-on: ubuntu-latest", "    timeout-minutes: 5"],
            ["  lint:", "    runs-on: ubuntu-24.04", "    timeout-minutes: 30"],
          ),
          ...["a", "b"].map((skill) =>
            diffOf(
              "checks.ts",
              [`  { skill: "${skill}", timeoutMs: 600_000 },`],
              [`  { skill: "${skill}", timeoutMs: 1_200_000 },`],
            ),
          ),
        ].join(""),
      ),
    ).toEqual([
      { file: ".github/workflows/ci.yml", key: "timeout-minutes", from: 5, to: 30 },
      { file: "checks.ts", key: "timeoutMs", from: 600_000, to: 1_200_000 },
    ]);
  },
);

test(
  "raisedTimeouts sees a raise whose line gains other text after the key, a key once in each side of its hunk under the same owners, b73ba04e's among them, and a call the formatter wraps, and pairs equal places in order",
  { tags: ["rule:commit-raises-timeout-measured"] },
  () => {
    const longerPattern = (pattern: string, timeoutMs: string) =>
      `      steps: [{ run: { tool: "vitest", files: [interfaceFile], testNamePattern: "${pattern}", timeoutMs: ${timeoutMs} }, expect: { fail: [{ file: interfaceFile, test: "a control changed in the configurator" }] } }],`;
    expect(
      raisedTimeouts(
        [
          diffOf(
            "vite.config.ts",
            ["    timeout: 5_000"],
            ["    timeout: 60_000,", "    retry: 2,"],
          ),
          diffOf(
            ".github/workflows/ci.yml",
            ["    timeout-minutes: 10"],
            ["    timeout-minutes: 30 # slow runner"],
          ),
          diffOf(
            ".agents/skills/verify-story-contract/checks.ts",
            [longerPattern("a control changed in the configurator", "600_000")],
            [
              longerPattern(
                "a control changed in the configurator's canvas changes the Controls panel, and a control changed in the panel changes the configurator's preview, code and field, one state",
                "900_000",
              ),
            ],
          ),
          diffOf(
            "a.test.ts",
            [
              '  test("renders the whole table", { timeout: 9_000 }, async () => {',
              "    await rendered();",
              "  });",
            ],
            [
              "  test(",
              '    "renders the whole table",',
              "    { timeout: 120_000 },",
              "    async () => {",
              "      await rendered();",
              "    },",
              "  );",
            ],
          ),
        ].join(""),
      ),
    ).toEqual([
      { file: "vite.config.ts", key: "timeout", from: 5_000, to: 60_000 },
      { file: ".github/workflows/ci.yml", key: "timeout-minutes", from: 10, to: 30 },
      {
        file: ".agents/skills/verify-story-contract/checks.ts",
        key: "timeoutMs",
        from: 600_000,
        to: 900_000,
      },
      { file: "a.test.ts", key: "timeout", from: 9_000, to: 120_000 },
    ]);
    expect(
      raisedTimeouts(
        diffOf(
          "checks.ts",
          ["    timeoutMs: 600_000,", "    timeoutMs: 60_000,"],
          ["    timeoutMs: 300_000,", "    timeoutMs: 60_000,"],
        ),
      ),
    ).toEqual([]);
  },
);

test(
  "a commit that raises a numeric timeout is refused until its message holds a Measured: line with a number and a unit, as 28bf3dc8's raise of the replay limit from 600 s to 900 s is",
  { tags: ["rule:commit-raises-timeout-measured"] },
  () => {
    const replayLimit = {
      sha: "28bf3dc8e",
      subject: replayLimitSubject,
      message: replayLimitMessage,
      diff: replayLimitDiff,
    };
    expect(unmeasuredTimeoutProblems(replayLimit)).toEqual([
      `28bf3dc "${replayLimitSubject}" raises timeoutMs from 600000 to 900000 in .agents/skills/verify-formal-tabs/checks.ts ${unmeasured} and give it in the message as a line such as "Measured: 612 s on a 4-core runner", or keep the limit and fix what makes the run slow.`,
    ]);
    for (const line of [
      "Measured: 614 s",
      "measured: 2 frames in 3000 ms under load",
      "Measured: 95 % CPU",
    ]) {
      expect(
        unmeasuredTimeoutProblems({ ...replayLimit, message: `${replayLimitMessage}\n${line}\n` }),
        line,
      ).toEqual([]);
    }
    for (const line of [
      "Measured: slow runners",
      "Measured: 614",
      "Measured: 4 shards",
      "Took 614 s.",
    ]) {
      expect(
        unmeasuredTimeoutProblems({ ...replayLimit, message: `${replayLimitMessage}\n${line}\n` }),
        line,
      ).toHaveLength(1);
    }

    const { repository, git, runHookGit } = scratchHookRepository();
    const checks = join(repository, "checks.ts");
    writeFileSync(checks, "export const checks = { timeoutMs: 600_000 };\n");
    git(["add", "checks.ts"]);
    expect(runHookGit(["commit", "-q", "-m", "test: replay"]).status).toBe(0);
    writeFileSync(checks, "export const checks = { timeoutMs: 900_000 };\n");
    git(["add", "checks.ts"]);
    const refused = runHookGit(["commit", "-q", "-m", replayLimitMessage]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain(
      `raises timeoutMs from 600000 to 900000 in checks.ts ${unmeasured}`,
    );
    expect(
      runHookGit([
        "commit",
        "-q",
        "-m",
        `${replayLimitMessage}\nMeasured: 614 s on the CI runner\n`,
      ]).status,
    ).toBe(0);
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
