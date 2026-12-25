import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const script = join(repositoryRoot, "scripts/start-source-ci.ts");
const checksHere = "ci run merge checks --input base=parent";
const started = "ci start merge --ref change -f base=parent";

type Forge = { usedMilli?: number; planMilli?: number; checksFail?: boolean; moves?: boolean };

function startWith(args: readonly string[], forge: Forge = {}) {
  return inTemporaryTree({ "work/file.txt": "one\n" }, (root) => {
    const work = join(root, "work");
    const bare = join(root, "source.git");
    const calls = join(root, "calls");
    gitInScratchRepository(root, ["init", "--quiet", "--bare", bare]);
    gitInScratchRepository(work, ["init", "--quiet", "--initial-branch=change"]);
    gitInScratchRepository(work, ["add", "."]);
    gitInScratchRepository(work, ["commit", "--quiet", "-m", "one"]);
    gitInScratchRepository(work, ["remote", "add", "source", bare]);
    gitInScratchRepository(work, ["push", "--quiet", "source", "change"]);
    gitInScratchRepository(work, ["commit", "--quiet", "--allow-empty", "-m", "not pushed"]);
    const publicCi = { usedMilli: forge.usedMilli ?? 0, freeMilli: 5_000_000 };
    writeFileSync(
      join(root, "src"),
      [
        "#!/bin/sh",
        `if [ "$1" = billing ]; then echo '${JSON.stringify({ publicCi, left: { ciMilli: forge.planMilli ?? 0 } })}'; exit 0; fi`,
        `echo "$*" >> '${calls}'`,
        `if ${forge.moves ?? false} && [ "$2" = run ]; then git -C '${work}' push --quiet source change; fi`,
        `if ${forge.checksFail ?? false}; then exit 1; fi`,
        "",
      ].join("\n"),
    );
    chmodSync(join(root, "src"), 0o755);
    const { status, stderr } = spawnSync(process.execPath, [script, ...args], {
      cwd: work,
      encoding: "utf8",
      env: { ...process.env, PATH: `${root}:${process.env.PATH}` },
    });
    const ran = existsSync(calls) ? readFileSync(calls, "utf8").trim().split("\n") : [];
    return { status, stderr, ran };
  });
}

describe("start-source-ci", () => {
  test(
    "starts the run after the checks pass here",
    { tags: ["rule:source-ci-starts-after-local-checks"] },
    async () => {
      const { status, ran } = await startWith(["change", "parent"]);
      expect(ran).toEqual([checksHere, started]);
      expect(status).toBe(0);
    },
  );

  test(
    "starts no run when the checks fail here",
    { tags: ["rule:source-ci-starts-after-local-checks"] },
    async () => {
      const { status, stderr, ran } = await startWith(["change", "parent"], { checksFail: true });
      expect(ran).toEqual([checksHere]);
      expect(stderr).toContain("The checks failed here");
      expect(status).toBe(1);
    },
  );

  test(
    "starts no run when the branch moves while the checks run",
    { tags: ["rule:source-ci-starts-after-local-checks"] },
    async () => {
      const { status, stderr, ran } = await startWith(["change", "parent"], { moves: true });
      expect(ran).toEqual([checksHere]);
      expect(stderr).toContain("moved while the checks ran");
      expect(status).toBe(1);
    },
  );

  test.each([
    ["a branch that is not pushed", ["other", "parent"], {}, "is not on source"],
    [
      "49 minutes left",
      ["change", "parent"],
      { usedMilli: 5_000_000, planMilli: 49_000 },
      "49 minutes",
    ],
  ])(
    "runs nothing for %s",
    { tags: ["rule:source-ci-starts-after-local-checks"] },
    async (_case, args, forge, reason) => {
      const { status, stderr, ran } = await startWith(args, forge);
      expect(ran).toEqual([]);
      expect(stderr).toContain(reason);
      expect(status).toBe(1);
    },
  );
});
