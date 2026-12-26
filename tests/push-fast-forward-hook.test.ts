import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";
import { gitInScratchRepository, runInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const script = join(repositoryRoot, "scripts/check-push-fast-forward.mjs");
const hookFile = join(repositoryRoot, ".vite-hooks/pre-push");
const rewrite =
  "this push rewrites refs/heads/work. Merge the remote branch or the base into yours with git merge -m, and push the merge.";
let scratch = "";
let clone = "";

function git(cwd: string, ...args: string[]): string {
  return gitInScratchRepository(cwd, args);
}

function commit(name: string): void {
  writeFileSync(join(clone, name), name);
  git(clone, "add", name);
  git(clone, "commit", "-q", "-m", name);
}

function push(...args: string[]): { status: number | null; said: string } {
  const run = runInScratchRepository(clone, [
    "-c",
    `core.hooksPath=${join(scratch, "hooks")}`,
    "push",
    ...args,
  ]);
  return { status: run.status, said: run.stderr };
}

beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), "push-hook-"));
  git(scratch, "init", "-q", "--bare", "remote.git");
  git(scratch, "clone", "-q", "remote.git", "clone");
  clone = join(scratch, "clone");
  const hooks = join(scratch, "hooks");
  mkdirSync(hooks);
  writeFileSync(join(hooks, "pre-push"), `#!/bin/sh\nexec node ${script}\n`, { mode: 0o755 });
  git(clone, "checkout", "-q", "-b", "work");
  commit("one");
  commit("two");
});

afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
});

describe("the pre-push hook, run by git itself", () => {
  test("lets a new branch and a fast-forward push through", () => {
    expect(push("-u", "origin", "work").status).toBe(0);
    commit("three");
    expect(push().status).toBe(0);
  });

  test("refuses a line it cannot read instead of letting the push through", () => {
    const run = spawnSync("node", [script], { input: "two words\n", encoding: "utf8" });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("cannot read what git sent it: two words");
  });

  test("lets a fast-forward through when its source is written with spaces", () => {
    push("-u", "origin", "work");
    commit("three");
    expect(push("origin", "HEAD@{0 seconds ago}:refs/heads/work").status).toBe(0);
  });

  test("lets the merge of a remote branch into yours through", () => {
    push("-u", "origin", "work");
    git(clone, "reset", "-q", "--hard", "HEAD~1");
    commit("local");
    git(clone, "fetch", "-q", "origin", "work");
    git(clone, "merge", "-q", "-m", "merge", "FETCH_HEAD");
    expect(push().status).toBe(0);
  });

  test.each([
    ["an amended commit", () => git(clone, "commit", "-q", "--amend", "-m", "two again")],
    [
      "a rebased branch",
      () => {
        git(clone, "checkout", "-q", "--orphan", "fresh");
        commit("base");
        git(clone, "checkout", "-q", "work");
        git(clone, "rebase", "-q", "--root", "--onto", "fresh");
      },
    ],
    [
      "a reset and a new commit",
      () => (git(clone, "reset", "-q", "--hard", "HEAD~1"), commit("other")),
    ],
  ])(
    "refuses a forced push of %s, and the remote keeps what it held",
    { tags: ["rule:push-keeps-remote-history"] },
    (_name, rewriteHistory) => {
      push("-u", "origin", "work");
      const before = git(scratch, "--git-dir", "remote.git", "rev-parse", "work").trim();
      rewriteHistory();
      const refused = push("--force");

      expect(refused.status).not.toBe(0);
      expect(refused.said).toContain(`Refused: ${rewrite}`);
      expect(git(scratch, "--git-dir", "remote.git", "rev-parse", "work").trim()).toBe(before);
    },
  );

  test(
    "refuses a forced push over a commit the clone never fetched, and the remote keeps it",
    { tags: ["rule:push-keeps-remote-history"] },
    () => {
      push("-u", "origin", "work");
      git(scratch, "clone", "-q", "-b", "work", "remote.git", "other");
      const other = join(scratch, "other");
      git(other, "commit", "-q", "--allow-empty", "-m", "theirs");
      git(other, "push", "-q", "origin", "work");
      const theirs = git(other, "rev-parse", "work").trim();
      commit("three");
      const refused = push("--force");

      expect(refused.status).not.toBe(0);
      expect(refused.said).toContain(`Refused: ${rewrite}`);
      expect(git(scratch, "--git-dir", "remote.git", "rev-parse", "work").trim()).toBe(theirs);
    },
  );

  test("lets a deletion of a branch the remote holds through to the remote's own rules", () => {
    push("-u", "origin", "work");
    expect(push("origin", "--delete", "work").status).toBe(0);
  });
});

test(
  "the pre-push hook file runs the check the tests run",
  { tags: ["rule:push-keeps-remote-history"] },
  () => {
    expect(readFileSync(hookFile, "utf8")).toContain("node scripts/check-push-fast-forward.mjs");
  },
);
