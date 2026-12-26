import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { gitInScratchRepository, runInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

test("git refuses a rebase in this repository, whichever tool runs it, and leaves the branch as it was", () => {
  const scratch = mkdtempSync(join(tmpdir(), "rebase-hook-"));
  const git = (...args: string[]) => gitInScratchRepository(scratch, args).trim();
  const commit = (name: string) => {
    writeFileSync(join(scratch, name), name);
    git("add", name);
    git("commit", "-q", "-m", name);
  };
  try {
    git("init", "-q", "-b", "main");
    commit("one");
    git("checkout", "-q", "-b", "work");
    commit("two");
    git("checkout", "-q", "main");
    commit("three");
    git("checkout", "-q", "work");
    const head = git("rev-parse", "HEAD");
    const hook = readFileSync(join(repositoryRoot, ".vite-hooks/pre-rebase"), "utf8");
    writeFileSync(join(scratch, ".git/hooks/pre-rebase"), `#!/bin/sh -e\n${hook}`, { mode: 0o755 });

    const run = runInScratchRepository(scratch, [
      "-c",
      `core.hooksPath=${join(scratch, ".git/hooks")}`,
      "rebase",
      "main",
    ]);

    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain("Merge main into the branch with git merge -m instead.");
    expect(git("rev-parse", "HEAD")).toBe(head);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
