import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const script = join(repositoryRoot, "scripts/check-push-to-main.ts");
const hookFile = join(repositoryRoot, ".vite-hooks/pre-push");
const tags = ["rule:only-the-owner-changes-main"];
let scratch = "";
let clone = "";

const git = (...args: string[]) => gitInScratchRepository(clone, args);
const tipOf = (branch: string) =>
  gitInScratchRepository(scratch, ["--git-dir", "remote.git", "rev-parse", branch]).trim();

function run(command: string, claude: boolean) {
  const { CLAUDECODE: _, ...env } = process.env;
  return spawnSync("sh", ["-c", command], {
    cwd: clone,
    encoding: "utf8",
    env: claude ? { ...env, CLAUDECODE: "1" } : env,
  });
}

beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), "push-to-main-"));
  clone = join(scratch, "clone");
  gitInScratchRepository(scratch, ["init", "-q", "--bare", "-b", "main", "remote.git"]);
  gitInScratchRepository(scratch, ["clone", "-q", "remote.git", "clone"]);
  git("checkout", "-q", "-B", "main");
  git("commit", "-q", "--allow-empty", "-m", "one");
  git("push", "-q", "-u", "origin", "main");
  git("checkout", "-q", "-b", "work");
  git("commit", "-q", "--allow-empty", "-m", "two");
  mkdirSync(join(scratch, "hooks"));
  writeFileSync(join(scratch, "hooks/pre-push"), `#!/bin/sh\nexec node ${script}\n`, {
    mode: 0o755,
  });
  git("config", "core.hooksPath", join(scratch, "hooks"));
});

afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
});

describe("the pre-push hook, run by git itself", () => {
  test.each([
    ["a push whose cd failed", "cd ../missing; git push -q origin HEAD:main"],
    ["a bare push with main checked out", "git checkout -q main && git merge -q work && git push"],
    ["a push of two branches", "git push origin work work:main"],
    ["a push of every branch", "git checkout -q main && git merge -q work && git push --all"],
    ["a deletion of main", "git push origin --delete main"],
  ])("refuses a Claude session %s, and main stays as it was", { tags }, (_name, command) => {
    const before = tipOf("main");
    const refused = run(command, true);

    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain("Refused: only the owner changes main of this repository.");
    expect(tipOf("main")).toBe(before);
  });

  test("lets a Claude session push its own branch, one named like main too", { tags }, () => {
    expect(run("git push origin work work:claude/main work:main-menu", true).status).toBe(0);
    expect(tipOf("claude/main")).toBe(tipOf("work"));
  });

  test("lets the owner push to main", { tags }, () => {
    expect(run("git push origin work:main", false).status).toBe(0);
    expect(tipOf("main")).toBe(git("rev-parse", "work").trim());
  });
});

test("the pre-push hook file runs the check the tests run", { tags }, () => {
  expect(readFileSync(hookFile, "utf8")).toContain("node scripts/check-push-to-main.ts");
});
