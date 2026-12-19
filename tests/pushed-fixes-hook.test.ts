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
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { gitInScratchRepository, runInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const hookFile = join(repositoryRoot, ".vite-hooks/pre-push");
const rulesTable = "| Id | Rule | Level | Enforced by |\n| --- | --- | --- | --- |\n";
const cannotCredit = "is a fix that fails-first cannot credit";
let scratch = "";
let clone = "";

function git(cwd: string, ...args: string[]): string {
  return gitInScratchRepository(cwd, args).trim();
}

function commit(subject: string, files: Record<string, string>): void {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(join(clone, file, ".."), { recursive: true });
    writeFileSync(join(clone, file), text);
    git(clone, "add", file);
  }
  git(clone, "commit", "-q", "-m", subject);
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

function remoteHas(branch: string): boolean {
  return (
    runInScratchRepository(scratch, ["--git-dir", "remote.git", "rev-parse", "--verify", branch])
      .status === 0
  );
}

beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), "pushed-fixes-"));
  git(scratch, "init", "-q", "--bare", "remote.git");
  git(scratch, "clone", "-q", "remote.git", "clone");
  clone = join(scratch, "clone");
  for (const linked of ["scripts", "package.json"]) {
    symlinkSync(join(repositoryRoot, linked), join(clone, linked));
  }
  mkdirSync(join(scratch, "hooks"));
  const hook = join(scratch, "hooks/pre-push");
  writeFileSync(hook, `#!/bin/sh -e\n${readFileSync(hookFile, "utf8")}`);
  chmodSync(hook, 0o755);
  git(clone, "checkout", "-q", "-b", "main");
  commit("chore: initial", {
    "AGENTS.md": `${rulesTable}| kept-rule | Kept. | test | \`tests/app.test.ts\`. |\n`,
    "app.ts": "export const a = 1;\n",
    "tests/app.test.ts": "export {};\n",
  });
  expect(push("-u", "origin", "main").status).toBe(0);
  git(clone, "checkout", "-q", "-b", "work");
});

afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
});

test(
  "pre-push refuses a branch that holds a fix whose test is tagged with a row the same commit adds, the shape of #243's c219493d, and the remote keeps no copy of it",
  { tags: ["rule:fix-commit-fails-first-credit"] },
  () => {
    commit("feat: b", { "b.ts": "export const b = 1;\n" });
    commit("fix(playground): answer the probe after the render", {
      "AGENTS.md": `${rulesTable}| kept-rule | Kept. | test | \`tests/app.test.ts\`. |\n| playground-ready-when-rendered | Ready. | test | \`tests/app.test.ts\`. |\n`,
      "app.ts": "export const a = 2;\n",
      "tests/app.test.ts":
        'test("a", { tags: ["rule:playground-ready-when-rendered"] }, () => {});\n',
    });
    const refused = push("-u", "origin", "work");

    expect(refused.status).not.toBe(0);
    expect(refused.said).toContain(
      `"fix(playground): answer the probe after the render" ${cannotCredit}, since no test it changes can fail on its parent: tests/app.test.ts is tagged rule:playground-ready-when-rendered, which this same commit adds to AGENTS.md`,
    );
    expect(remoteHas("work")).toBe(false);
  },
);

test(
  "pre-push refuses a fix whose only tests are type tests, reads only the commits the remote lacks, and lets a feat with the same files through",
  { tags: ["rule:fix-commit-fails-first-credit"] },
  () => {
    commit("feat(core): a's type", {
      "app.ts": "export const a = 2;\n",
      "tests/app-types.test.ts": "expectTypeOf(a).toBeNumber();\n",
    });
    expect(push("-u", "origin", "work").status).toBe(0);
    commit("fix(core): keep a's type", {
      "app.ts": "export const a = 3;\n",
      "tests/app-types.test.ts": "expectTypeOf(a).toEqualTypeOf<number>();\n",
    });
    const refused = push();
    expect(refused.status).not.toBe(0);
    expect(refused.said).toContain(
      `"fix(core): keep a's type" ${cannotCredit}, since no test it changes can fail on its parent: tests/app-types.test.ts is a type test, which passes there at run time.`,
    );
    expect(refused.said).not.toContain("feat(core): a's type");

    git(clone, "commit", "-q", "--amend", "-m", "feat(core): keep a's type");
    expect(push().status).toBe(0);
  },
);
