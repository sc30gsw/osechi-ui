import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const script = join(repositoryRoot, "scripts/start-source-ci.ts");
const started = "ci start ci --ref change -f base=parent";
const localJobs = ["ci run ci static --input base=parent", "ci run ci fixes --input base=parent"];

type Forge = { usedMilli?: number; failingJob?: string; movesDuring?: string };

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
        `if [ "$1" = billing ]; then echo '${JSON.stringify({ publicCi })}'; exit 0; fi`,
        `echo "$*" >> '${calls}'`,
        `if [ "$4" = '${forge.movesDuring ?? "no job"}' ]; then git -C '${work}' push --quiet source change; fi`,
        `if [ "$4" = '${forge.failingJob ?? "no job"}' ]; then exit 1; fi`,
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
    "starts the run after both local jobs pass",
    { tags: ["rule:source-ci-starts-after-local-jobs"] },
    async () => {
      const { status, ran } = await startWith(["change", "parent"]);
      expect(ran).toEqual([...localJobs, started]);
      expect(status).toBe(0);
    },
  );

  test.each([
    ["static", localJobs.slice(0, 1)],
    ["fixes", localJobs],
  ])(
    "starts no run when %s fails here",
    { tags: ["rule:source-ci-starts-after-local-jobs"] },
    async (failingJob, expected) => {
      const { status, stderr, ran } = await startWith(["change", "parent"], { failingJob });
      expect(ran).toEqual(expected);
      expect(stderr).toContain(`${failingJob} failed here`);
      expect(status).toBe(1);
    },
  );

  test(
    "starts no run when the branch moves while the jobs run",
    { tags: ["rule:source-ci-starts-after-local-jobs"] },
    async () => {
      const { status, stderr, ran } = await startWith(["change", "parent"], {
        movesDuring: "fixes",
      });
      expect(ran).toEqual(localJobs);
      expect(stderr).toContain("moved while the jobs ran");
      expect(status).toBe(1);
    },
  );

  test.each([
    ["a pull request into main", ["change", "main"], {}, "GitHub's CI checks"],
    ["a branch that is not pushed", ["other", "parent"], {}, "is not on source"],
    ["499 free minutes", ["change", "parent"], { usedMilli: 4_501_000 }, "499 free minutes"],
  ])(
    "runs nothing for %s",
    { tags: ["rule:source-ci-starts-after-local-jobs"] },
    async (_case, args, forge, reason) => {
      const { status, stderr, ran } = await startWith(args, forge);
      expect(ran).toEqual([]);
      expect(stderr).toContain(reason);
      expect(status).toBe(1);
    },
  );
});
