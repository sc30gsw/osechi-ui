import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, expect, test } from "vite-plus/test";
import { commitRulesOptions, slowRuleFiles, slowRuleFileSeconds } from "#/scripts/commit-rules.ts";
import {
  ceilingSeconds,
  commitSteps,
  hookCommand,
  runCommitSteps,
  type Step,
} from "#/scripts/pre-commit.ts";
import { testSeconds } from "#/scripts/test-seconds.ts";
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

async function run(steps: readonly Step[], ceilingMs: number) {
  const said: string[] = [];
  const status = await runCommitSteps(steps, { ceilingMs, say: (line) => said.push(line) });
  return { status, said: said.join("\n") };
}

const thousandTimesFaster = `
const realNow = Date.now;
const start = realNow();
const realSetTimeout = globalThis.setTimeout;
Date.now = () => start + (realNow() - start) * 1000;
globalThis.setTimeout = (callback, ms = 0, ...args) => realSetTimeout(callback, ms / 1000, ...args);
`;

function runHookScript(ci: string | undefined, vpCheckRealMs: number) {
  const copy = scratchFolder();
  cpSync(join(repositoryRoot, "scripts"), join(copy, "scripts"), { recursive: true });
  writeFileSync(join(copy, "scripts/commit-rules.ts"), "");
  writeFileSync(
    join(copy, "package.json"),
    JSON.stringify({ type: "module", imports: { "#/*": "./*" } }),
  );
  mkdirSync(join(copy, "node_modules/.bin"), { recursive: true });
  writeFileSync(
    join(copy, "node_modules/.bin/vp"),
    `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} -e "setTimeout(() => {}, ${vpCheckRealMs})"\n`,
    { mode: 0o755 },
  );
  writeFileSync(join(copy, "clock.mjs"), thousandTimesFaster);
  const { CI: _unset, ...env } = process.env;
  const run = spawnSync(
    process.execPath,
    ["--import", pathToFileURL(join(copy, "clock.mjs")).href, "scripts/pre-commit.ts"],
    { cwd: copy, env: ci === undefined ? env : { ...env, CI: ci }, encoding: "utf8" },
  );
  return { status: run.status, said: run.stderr };
}

function inTheCheckout(word: string): string {
  if (word === process.execPath) return "node";
  return isAbsolute(word) ? relative(repositoryRoot, word) : word;
}

test(
  "the pre-commit hook runs vp check --deny-warnings, the Solid lint and the commit rules and nothing else, so never the whole verify",
  { tags: ["rule:pre-commit-cheap-layers", "rule:pull-request-push-main"] },
  () => {
    expect(readFileSync(join(repositoryRoot, ".vite-hooks/pre-commit"), "utf8")).toBe(
      `${hookCommand}\n`,
    );
    expect(ceilingSeconds).toBe(30);
    expect(
      commitSteps.map(({ name, command, args }) => ({
        name,
        command: inTheCheckout(command),
        args: args.map(inTheCheckout),
      })),
    ).toEqual([
      {
        name: "vp check --deny-warnings",
        command: "node_modules/.bin/vp",
        args: ["check", "--deny-warnings"],
      },
      {
        name: "vp run lint:solid",
        command: "node_modules/.bin/vp",
        args: ["run", "lint:solid"],
      },
      { name: "rules tests", command: "node", args: ["scripts/commit-rules.ts"] },
    ]);
    expect(jobsRunning(workflowAt(".github/workflows/ci.yml"), hookCommand)).toEqual(["static"]);
  },
);

test(
  "the commit rules run the rules project's files but those slowRuleFiles names, without the global setup that builds the packages",
  { tags: ["rule:pre-commit-cheap-layers"] },
  () => {
    const options = commitRulesOptions();

    expect(options.config).toBe(false);
    expect(options.include).toEqual(["tests/rules/**/*.test.ts", "tests/property-runner.test.ts"]);
    expect(options.exclude).toEqual(slowRuleFiles);
    expect(
      [options.globalSetup ?? []].flat().map((file) => relative(repositoryRoot, file)),
    ).toEqual(["tests/support/git-free-environment.ts"]);
  },
);

test(
  "on a clock a thousand times faster, the hook script lets a step far past the ceiling finish and passes, in CI as on a contributor's machine, so a slow machine alone never refuses a change",
  { tags: ["rule:pre-commit-cheap-layers"] },
  () => {
    for (const ci of [undefined, "true"]) {
      const { status, said } = runHookScript(ci, 100);

      expect(status, said).toBe(0);
      expect(said).toContain("pre-commit: vp check --deny-warnings passed");
      expect(said).toContain(`over the ${ceilingSeconds} s ceiling`);
    }
  },
);

test(
  "the commit steps leave out every rules test file that the daily run measured as slow, so the hook stays quick whatever the machine",
  { tags: ["rule:pre-commit-cheap-layers"] },
  () => {
    const measured = Object.entries(testSeconds.rules ?? {});
    const slow = measured.flatMap(([file, seconds]) =>
      seconds >= slowRuleFileSeconds ? [file] : [],
    );

    expect(slow.length).toBeGreaterThan(0);
    expect(slow.filter((file) => !slowRuleFiles.includes(file))).toEqual([]);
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
      10_000,
    );

    expect(status).toBe(1);
    expect(said).toContain("pre-commit: passes passed");
    expect(said).toContain("pre-commit: fails failed with exit 3");
    expect(existsSync(marker)).toBe(false);
  },
);

test(
  "a step that cannot start stops the commit with the reason the system gave",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const missing = join(scratchFolder(), "no-such-command");
    const { status, said } = await run([{ name: "missing", command: missing, args: [] }], 10_000);

    expect(status).toBe(1);
    expect(said).toContain("pre-commit: missing could not start:");
    expect(said).toContain("ENOENT");
  },
);

test(
  "the commit passes when every step passes within the ceiling",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const { status, said } = await run([nodeStep("one", ""), nodeStep("two", "")], 10_000);

    expect(status).toBe(0);
    expect(said).toMatch(/pre-commit: passed in \d+\.\d s of the 10 s ceiling/);
  },
);

test(
  "a step past the ceiling finishes and the commit passes, saying it went over",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const { status, said } = await run([nodeStep("slow", "setTimeout(() => {}, 600)")], 200);

    expect(status).toBe(0);
    expect(said).toContain("pre-commit: slow passed");
    expect(said).toMatch(/pre-commit: passed in \d+\.\d s, over the 0\.2 s ceiling/);
  },
);
