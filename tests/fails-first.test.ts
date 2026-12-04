import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vite-plus/test";
import { findingOf, trialOf, type FixCommit } from "#/scripts/fails-first.ts";
import type { Observed, ObservedTest } from "#/scripts/skill-checks.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

function fix(kept: readonly string[], deleted: readonly string[] = []): FixCommit {
  return {
    sha: "5b1089723a4e",
    subject: "fix(skills): hash the trees a skill covers",
    kept,
    deleted,
  };
}

function observed(...states: ObservedTest["state"][]): Observed {
  return {
    exit: states.includes("failed") ? 1 : 0,
    output: "",
    tests: states.map((state, index) => ({
      file: "tests/skill-checks.test.ts",
      name: `test ${index}`,
      state,
      messages: [],
      ms: 1,
    })),
  };
}

test(
  "a fix runs its changed test files on its parent with every verification file it adds, changes or deletes applied, and none of its sources",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    expect(
      trialOf(
        fix(
          [
            "apps/playground/tests/support/tabs.ts",
            "apps/playground/tests/tabs-protocol.test.ts",
            "formal/tabs/drive-click.chart.ts",
            "AGENTS.md",
          ],
          ["apps/playground/tests/support/key-scroll.ts", "formal/tabs/drive-click.model.ts"],
        ),
      ),
    ).toEqual({
      kind: "run",
      written: [
        "apps/playground/tests/support/tabs.ts",
        "apps/playground/tests/tabs-protocol.test.ts",
      ],
      deleted: ["apps/playground/tests/support/key-scroll.ts"],
      tests: ["apps/playground/tests/tabs-protocol.test.ts"],
      sources: "code",
    });
  },
);

test(
  "a fix that changes only verification files is skipped, because its parent has the same sources",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    expect(
      trialOf(
        fix(
          ["tests/support/git.ts", "tests/pull-request-checks.test.ts"],
          ["tests/support/old.ts"],
        ),
      ),
    ).toMatchObject({ kind: "skip", reason: expect.stringContaining("only verification files") });
  },
);

test(
  "a fix with no test file that Vitest runs alone is skipped: a skill's checks.ts, or the story spec that runs after the stories projects",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    for (const kept of [
      [".agents/skills/verify-color-scheme/checks.ts", "scripts/run-skill-checks.ts"],
      ["apps/storybook/tests/story-spec.test.ts", "scripts/story-controls.ts"],
    ]) {
      expect(trialOf(fix(kept))).toMatchObject({
        kind: "skip",
        reason: expect.stringContaining("no test file that Vitest runs alone"),
      });
    }
  },
);

test(
  "a fix's tests hold it when one fails on its parent, and are a problem when all pass, none runs or they time out",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const trial = trialOf(fix(["scripts/run-skill-checks.ts", "tests/skill-checks.test.ts"]));
    if (trial.kind !== "run") throw new Error("expected a run");

    expect(findingOf("5b10897", trial, observed("passed", "failed"))).toEqual({
      ok: true,
      line: "5b10897: its tests (tests/skill-checks.test.ts) fail on its parent.",
    });
    expect(findingOf("5b10897", trial, observed("passed", "skipped"))).toEqual({
      ok: false,
      line: "5b10897 is a fix whose tests (tests/skill-checks.test.ts) pass on its parent with only the commit's verification files applied: all 1 passed. Add a test that fails without the fix's change to its sources.",
    });
    for (const run of [
      observed("skipped"),
      { ...observed(), exit: null, timedOut: true },
      observed(),
    ]) {
      expect(findingOf("5b10897", trial, run).ok).toBe(false);
    }
  },
);

test(
  "a fix whose tests pass on its parent holds when outside verification files it changes only Markdown, and a Markdown fix a test reads still runs",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const trial = trialOf(
      fix([
        ".agents/skills/verify-served-page/SKILL.md",
        "AGENTS.md",
        "apps/playground/tests/support/opening.ts",
        "apps/playground/tests/tabs-protocol.test.ts",
      ]),
    );

    if (trial.kind !== "run") throw new Error("expected a run");

    expect(trial.sources).toBe("Markdown");
    expect(findingOf("f7dac3c", trial, observed("passed")).ok).toBe(true);
  },
);

test(
  "the pull request workflow runs the fails-first check over the commits the pull request adds, in a step that only calls the script",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const workflow = readFileSync(
      join(repositoryRoot, ".github/workflows/pull-request.yml"),
      "utf8",
    );

    expect(workflow).toContain(
      '      - run: node scripts/check-fails-first.ts "$PULL_REQUEST_BASE" "$PULL_REQUEST_HEAD"\n        env:\n          PULL_REQUEST_BASE: ${{ github.event.pull_request.base.sha }}\n          PULL_REQUEST_HEAD: ${{ github.event.pull_request.head.sha }}\n',
    );
  },
);

const failsFirstCheck = join(repositoryRoot, "scripts/check-fails-first.ts");

const vitestStandIn = `
const { existsSync, readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const [, , , , ...args] = process.argv;
let report = "";
let filtered = false;
let passWithNoTests = false;
const files = [];
for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === "--project") {
    filtered = true;
    index += 1;
  } else if (arg.startsWith("--outputFile=")) report = arg.slice("--outputFile=".length);
  else if (arg === "--passWithNoTests") passWithNoTests = true;
  else if (!arg.startsWith("-")) files.push(arg);
}
if (existsSync("build.fails")) {
  console.error("Error: the packages did not build");
  process.exit(1);
}
const textOf = (path) => (existsSync(path) ? readFileSync(path, "utf8") : "");
const outcomeOf = (claim) => {
  if (filtered) return "The run is filtered: it cannot tell the order of every project.";
  const [path, verb, text] = claim.split(" ");
  const holds = textOf(path).includes(text) === (verb === "has");
  return holds ? undefined : "expected " + claim;
};
const suites = files
  .filter((file) => existsSync(file) && !file.startsWith("tests/fixtures/"))
  .map((file) => {
    const { loads = [], tests } = JSON.parse(readFileSync(file, "utf8"));
    const name = join(process.cwd(), file);
    if (loads.some((path) => !existsSync(path))) {
      return { name, status: "failed", message: "Cannot find module", assertionResults: [] };
    }
    return {
      name,
      status: "passed",
      assertionResults: Object.entries(tests).map(([title, claim]) => {
        const failure = outcomeOf(claim);
        return {
          fullName: title,
          title,
          status: failure === undefined ? "passed" : "failed",
          failureMessages: failure === undefined ? [] : [failure],
        };
      }),
    };
  });
writeFileSync(report, JSON.stringify({ testResults: suites }));
const failed = suites.some(
  (suite) => suite.status === "failed" || suite.assertionResults.some((test) => test.status === "failed"),
);
process.exit(failed || (suites.length === 0 && !passWithNoTests) ? 1 : 0);
`;

type Change = Record<string, string | null>;

type CheckRun = {
  readonly status: number | null;
  readonly held: readonly string[];
  readonly skipped: readonly string[];
  readonly flagged: readonly string[];
  readonly stderr: string;
};

type Scratch = {
  readonly base: string;
  readonly commit: (subject: string, change: Change) => string;
  readonly git: (...args: string[]) => string;
  readonly check: (base: string, head: string) => CheckRun;
};

function testOf(tests: Record<string, string>, loads: readonly string[] = []): string {
  return JSON.stringify({ loads, tests });
}

function subjectsIn(text: string, kept: (line: string) => boolean): string[] {
  return text
    .split("\n")
    .filter(kept)
    .flatMap((line) => /^[0-9a-f]{7} "([^"]+)"/.exec(line)?.slice(1) ?? []);
}

async function inScratchRepository(
  baseFiles: Change,
  use: (scratch: Scratch) => void,
): Promise<void> {
  await inTemporaryTree({ "repository/.keep": "", "tmp/.keep": "" }, (root) => {
    const repository = join(root, "repository");
    const vp = join(root, "bin/vp");
    mkdirSync(dirname(vp));
    writeFileSync(vp, `#!${process.execPath}\n${vitestStandIn}`);
    chmodSync(vp, 0o755);
    const git = (...args: string[]) => gitInScratchRepository(repository, args).trim();
    const commit = (subject: string, change: Change) => {
      for (const [path, text] of Object.entries(change)) {
        const file = join(repository, path);
        if (text === null) {
          rmSync(file);
          continue;
        }
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, text);
      }
      git("add", "--all");
      git("commit", "--quiet", `--message=${subject}`);
      return git("rev-parse", "HEAD");
    };
    git("init", "--quiet", "--initial-branch=main");
    const base = commit("base", baseFiles);
    const check = (from: string, to: string): CheckRun => {
      const run = spawnSync(process.execPath, [failsFirstCheck, from, to], {
        cwd: repository,
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: `${dirname(vp)}:${process.env.PATH}`,
          TMPDIR: join(root, "tmp"),
        },
      });
      return {
        status: run.status,
        held: subjectsIn(run.stdout, (line) => !line.includes(": skipped, because")),
        skipped: subjectsIn(run.stdout, (line) => line.includes(": skipped, because")),
        flagged: subjectsIn(run.stderr, () => true),
        stderr: run.stderr,
      };
    };
    use({ base, commit, git, check });
  });
}

const brokenSources = { "src/a.ts": "broken\n", "src/b.ts": "old\n" };

test(
  "the check runs a fix's tests in every project and holds a fix only when its parent, with only the commit's verification files applied, fails them",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, check }) => {
      commit("fix: a", {
        "src/a.ts": "fixed\n",
        "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
      });
      const vacuous = commit("fix: b", {
        "src/b.ts": "new\n",
        "tests/b.test.ts": testOf({ "a is still fixed": "src/a.ts has fixed" }),
      });

      expect(check(base, vacuous)).toMatchObject({
        status: 1,
        held: ["fix: a"],
        flagged: ["fix: b"],
        skipped: [],
      });
    });
  },
);

test(
  "the check applies a verification file the fix deletes to its parent, and flags a test that passes there",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      { ...brokenSources, "tests/support/legacy.ts": "legacy\n" },
      ({ base, commit, check }) => {
        const head = commit("fix: b", {
          "src/b.ts": "new\n",
          "tests/support/legacy.ts": null,
          "tests/b.test.ts": testOf({
            "the legacy support is gone": "tests/support/legacy.ts lacks legacy",
          }),
        });

        expect(check(base, head)).toMatchObject({ status: 1, held: [], flagged: ["fix: b"] });
      },
    );
  },
);

test(
  "the check reads no merge commit, whatever its message, and skips a fix that changes only verification files",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, git, check }) => {
      git("switch", "--quiet", "--create", "side");
      commit("feat: side", { "src/c.ts": "side\n" });
      git("switch", "--quiet", "main");
      commit("feat: tests", {
        "tests/a.test.ts": testOf({ "a is broken": "src/a.ts has broken" }),
      });
      git("merge", "--quiet", "--no-ff", "--message=fix: merge the side branch", "side");
      const head = commit("fix(tests): name the broken source", {
        "tests/a.test.ts": testOf({ "a is still broken": "src/a.ts has broken" }),
      });

      expect(check(base, head)).toMatchObject({
        status: 0,
        held: [],
        skipped: ["fix(tests): name the broken source"],
        flagged: [],
      });
    });
  },
);
