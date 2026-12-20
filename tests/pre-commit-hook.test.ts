import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { afterEach, expect, test } from "vite-plus/test";
import { slowRuleFiles } from "#/scripts/commit-rules.ts";
import {
  type Ceiling,
  ceilingSeconds,
  commitSteps,
  runCommitSteps,
  type Step,
} from "#/scripts/pre-commit.ts";
import { jobsRunning, workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const temporary: string[] = [];

afterEach(() => {
  for (const folder of temporary.splice(0)) rmSync(folder, { recursive: true, force: true });
});

function scratchFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), "pre-commit-"));
  temporary.push(folder);
  return folder;
}

function nodeStep(name: string, source: string): Step {
  return { name, command: process.execPath, args: ["-e", source] };
}

async function run(steps: readonly Step[], ceiling: Ceiling) {
  const said: string[] = [];
  const status = await runCommitSteps(steps, { ceiling, say: (line) => said.push(line) });
  return { status, said: said.join("\n") };
}

test(
  "the pre-commit hook runs the commit steps and nothing else, and no step runs the whole verify",
  { tags: ["rule:pre-commit-cheap-layers"] },
  () => {
    expect(readFileSync(join(repositoryRoot, ".vite-hooks/pre-commit"), "utf8")).toBe(
      "node scripts/pre-commit.ts\n",
    );
    expect(ceilingSeconds).toBe(30);
    const words = commitSteps.flatMap(({ command, args }) => [command, ...args]);
    expect(words.filter((word) => word.includes("verify"))).toEqual([]);
    expect(
      jobsRunning(workflowAt(".github/workflows/ci.yml"), "node scripts/pre-commit.ts"),
    ).toEqual(["static"]);
  },
);

test(
  "every rules test file the commit steps leave out as slow still exists",
  { tags: ["rule:pre-commit-cheap-layers"] },
  () => {
    expect(slowRuleFiles.filter((file) => !existsSync(join(repositoryRoot, file)))).toEqual([]);
  },
);

test(
  "the steps run in order, and the first that fails stops the commit with its name",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const folder = scratchFolder();
    const marker = join(folder, "third-ran");
    const { status, said } = await run(
      [
        nodeStep("passes", ""),
        nodeStep("fails", "process.exit(3)"),
        nodeStep("never runs", `require("node:fs").writeFileSync(${JSON.stringify(marker)}, "")`),
      ],
      { ms: 10_000, refuses: true },
    );

    expect(status).toBe(1);
    expect(said).toContain("pre-commit: passes passed");
    expect(said).toContain("pre-commit: fails failed with exit 3");
    expect(existsSync(marker)).toBe(false);
  },
);

test(
  "where the ceiling refuses, as in CI, a step still running at it is stopped with every process it started, and the run is refused",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const folder = scratchFolder();
    const late = join(folder, "grandchild-wrote");
    const grandchild = `setTimeout(() => require("node:fs").writeFileSync(${JSON.stringify(late)}, ""), 1500)`;
    const started = Date.now();
    const { status, said } = await run(
      [
        nodeStep(
          "outlives the ceiling",
          `require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(grandchild)}], { stdio: "ignore" }); setTimeout(() => {}, 60000)`,
        ),
      ],
      { ms: 500, refuses: true },
    );
    const waited = Date.now() - started;
    await sleep(2000);

    expect(status).toBe(1);
    expect(said).toContain("outlives the ceiling was still running at the 0.5 s ceiling");
    expect(waited).toBeLessThan(1500);
    expect(existsSync(late)).toBe(false);
  },
);

test(
  "the commit passes when every step passes within the ceiling",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const { status, said } = await run([nodeStep("one", ""), nodeStep("two", "")], {
      ms: 10_000,
      refuses: true,
    });

    expect(status).toBe(0);
    expect(said).toMatch(/pre-commit: passed in \d+\.\d s of the 10 s ceiling/);
  },
);

test(
  "where the ceiling does not refuse, as on a busy contributor machine, a step past it finishes and the commit passes, saying it went over",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const { status, said } = await run([nodeStep("slow", "setTimeout(() => {}, 600)")], {
      ms: 200,
      refuses: false,
    });

    expect(status).toBe(0);
    expect(said).toContain("pre-commit: slow passed");
    expect(said).toMatch(/pre-commit: passed in \d+\.\d s, over the 0\.2 s ceiling/);
  },
);
