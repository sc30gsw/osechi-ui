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
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { afterEach, expect, test } from "vite-plus/test";
import { commitRulesOptions, slowRuleFiles } from "#/scripts/commit-rules.ts";
import {
  type Ceiling,
  ceilingIn,
  ceilingSeconds,
  ceilingSecondsInCi,
  commitSteps,
  hookCommand,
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
    expect([ceilingSeconds, ceilingSecondsInCi]).toEqual([30, 60]);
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
  "the ceiling refuses only where CI is true, as GitHub Actions sets it, and not where CI is unset, empty, 0 or false",
  { tags: ["rule:pre-commit-cheap-layers"] },
  () => {
    const refusesWith = (env: NodeJS.ProcessEnv) => ceilingIn(env).refuses;

    expect(ceilingIn({ CI: "true" })).toEqual({ ms: ceilingSecondsInCi * 1000, refuses: true });
    expect(ceilingIn({}).ms).toBe(ceilingSeconds * 1000);
    expect([{}, { CI: "" }, { CI: "0" }, { CI: "false" }].map(refusesWith)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  },
);

test(
  "the hook script takes its ceiling from its own CI variable: on a clock a thousand times faster, a step past the ceiling finishes with CI unset and is stopped with CI=true",
  { tags: ["rule:pre-commit-cheap-layers"] },
  () => {
    const unset = runHookScript(undefined, 100);
    const inCi = runHookScript("true", 10_000);

    expect(unset.status).toBe(0);
    expect(unset.said).toContain("pre-commit: vp check --deny-warnings passed");
    expect(unset.said).toContain(`over the ${ceilingSeconds} s ceiling`);
    expect(inCi.status).toBe(1);
    expect(inCi.said).toContain(
      `pre-commit: vp check --deny-warnings was still running at the ${ceilingSecondsInCi} s ceiling`,
    );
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
  "a step that cannot start stops the commit with the reason the system gave",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const missing = join(scratchFolder(), "no-such-command");
    const { status, said } = await run([{ name: "missing", command: missing, args: [] }], {
      ms: 10_000,
      refuses: true,
    });

    expect(status).toBe(1);
    expect(said).toContain("pre-commit: missing could not start:");
    expect(said).toContain("ENOENT");
  },
);

test(
  "where the ceiling stops the rules step, the refusal names slowRuleFiles and the command that times each rules file, with the reporter that prints those times in an agent's session too",
  { tags: ["rule:pre-commit-cheap-layers"] },
  async () => {
    const rules = commitSteps.find(({ name }) => name === "rules tests");
    if (rules === undefined) throw new Error("the commit steps have no rules tests step.");
    const { status, said } = await run(
      [{ ...rules, command: process.execPath, args: ["-e", "setTimeout(() => {}, 60000)"] }],
      { ms: 300, refuses: true },
    );

    expect(status).toBe(1);
    expect(said).toContain("slowRuleFiles");
    expect(said).toContain("vp test --project rules --reporter=default");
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
