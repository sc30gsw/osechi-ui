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
import { tableMarker } from "#/scripts/agents-md.ts";
import { maxRuleCellLength } from "#/scripts/rules-table.ts";
import { gitInScratchRepository, runInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const hookFile = join(repositoryRoot, ".vite-hooks/pre-push");
const header = "| Id | Rule | Level | Enforced by |\n| --- | --- | --- | --- |\n";
const goodRow = "| kept-rule | Kept. | test | `tests/app.test.ts`. |\n";
const longRow = `| long-rule | ${"x".repeat(maxRuleCellLength + 1)} | test | \`tests/app.test.ts\`. |\n`;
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
  scratch = mkdtempSync(join(tmpdir(), "pushed-rows-"));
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
    "AGENTS.md": `${header}${goodRow}`,
    "app.ts": "export const a = 1;\n",
  });
  expect(runInScratchRepository(clone, ["push", "-u", "origin", "main"]).status).toBe(0);
  git(clone, "checkout", "-q", "-b", "work");
});

afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
});

test(
  "pre-push refuses a branch whose AGENTS.md holds a row over the cell limit, the shape of the 1013-character row pushed in #274, and the remote keeps no copy of it",
  { tags: ["rule:pushed-rules-table-valid"] },
  () => {
    commit("docs(agents): add a long row", { "AGENTS.md": `${header}${goodRow}${longRow}` });
    const refused = push("-u", "origin", "work");

    expect(refused.status).not.toBe(0);
    expect(refused.said).toContain("the Rule cell is");
    expect(refused.said).toContain(`over the limit of ${maxRuleCellLength}`);
    expect(remoteHas("work")).toBe(false);

    commit("docs(agents): shorten it", { "AGENTS.md": `${header}${goodRow}` });
    expect(push("-u", "origin", "work").status).toBe(0);
  },
);

test(
  "pre-push refuses a merge whose resolution writes a row over the cell limit, the shape of the 1013-character row that main's merge made in #274, though neither parent holds it",
  { tags: ["rule:pushed-rules-table-valid"] },
  () => {
    const shortRow = (id: string, text: string) =>
      `| ${id} | ${text} | test | \`tests/app.test.ts\`. |\n`;
    commit("docs(agents): work's row", {
      "AGENTS.md": `${header}${goodRow}${shortRow("shared", "a".repeat(600))}`,
    });
    expect(push("-u", "origin", "work").status).toBe(0);
    git(clone, "checkout", "-q", "main");
    commit("docs(agents): main's row", {
      "AGENTS.md": `${header}${goodRow}${shortRow("shared", "b".repeat(600))}`,
    });
    expect(runInScratchRepository(clone, ["push", "origin", "main"]).status).toBe(0);
    git(clone, "checkout", "-q", "work");
    expect(runInScratchRepository(clone, ["merge", "--no-commit", "--no-ff", "main"]).status).toBe(
      1,
    );
    writeFileSync(
      join(clone, "AGENTS.md"),
      `${header}${goodRow}${shortRow("shared", "c".repeat(maxRuleCellLength + 1))}`,
    );
    git(clone, "add", "AGENTS.md");
    git(clone, "commit", "-q", "-m", "merge: main into work");
    const refused = push();

    expect(refused.status).not.toBe(0);
    expect(refused.said).toContain(`over the limit of ${maxRuleCellLength}`);

    writeFileSync(join(clone, "AGENTS.md"), `${header}${goodRow}${shortRow("shared", "c")}`);
    git(clone, "add", "AGENTS.md");
    git(clone, "commit", "-q", "--amend", "--no-edit");
    expect(push().status).toBe(0);
  },
);

test(
  "pre-push refuses a long row in a rule file whose AGENTS.md was not written again, so the table the hook reads is the one the rule files make",
  { tags: ["rule:pushed-rules-table-valid"] },
  () => {
    commit("docs(agents): a long rule file", {
      ".agents/rules/_page.md": `# Rules\n\n${tableMarker}\n`,
      ".agents/rules/kept-rule.md": goodRow,
      ".agents/rules/long-rule.md": longRow,
    });
    const refused = push("-u", "origin", "work");

    expect(refused.status).not.toBe(0);
    expect(refused.said).toContain(`over the limit of ${maxRuleCellLength}`);
    expect(refused.said).toContain("refs/heads/work: ");
    expect(remoteHas("work")).toBe(false);

    commit("docs(agents): shorten it", {
      ".agents/rules/long-rule.md": "| long-rule | Short. | test | `tests/app.test.ts`. |\n",
    });
    expect(push("-u", "origin", "work").status).toBe(0);
  },
);
