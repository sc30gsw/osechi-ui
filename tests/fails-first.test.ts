import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vite-plus/test";
import { contractBody, contractFiles } from "#/packages/core/tests/contract-share.ts";
import { engineNames } from "#/scripts/browser-engines.ts";
import {
  commitFindingOf,
  parentFindingOf,
  planOf,
  storySpec,
  type RunPlan,
} from "#/scripts/fails-first.ts";
import { specSuites } from "#/scripts/fixes-carry-tests.ts";
import type { Commit } from "#/scripts/git.ts";
import type { Observed, ObservedTest } from "#/scripts/skill-checks.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";
import { defaultExecute } from "#/scripts/worktree-run.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { gateJobProblems, workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const failsFirstCheck = join(repositoryRoot, "scripts/check-fails-first.ts");

const vitestStandIn = `
const { spawnSync } = require("node:child_process");
const { appendFileSync, existsSync, readFileSync, readdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
if (process.argv[2] === "--version") {
  const versionFile = join(__dirname, "vp.version");
  const version = existsSync(versionFile) ? readFileSync(versionFile, "utf8").trim() : "9.9.9";
  console.log("vp v" + version);
  process.exit(0);
}
if (process.argv[2] === "exec") {
  appendFileSync(join(__dirname, "vp.calls"), process.cwd() + " " + process.argv.slice(2).join(" ") + "\\n");
  if (process.argv[3] === "node" && existsSync("webkit-cannot-start")) process.exit(1);
  process.exit(0);
}
appendFileSync(
  join(__dirname, "reaches"),
  (process.env.OSECHI_ENGINES || "every engine") + (process.argv.includes("--bail=1") ? ", first failure" : "") + "\\n",
);
appendFileSync(join(__dirname, "path.first"), process.env.PATH.split(":")[0] + "\\n");
if (process.env.TMPDIR) {
  const versionFile = join(__dirname, "vp.version");
  appendFileSync(
    join(process.env.TMPDIR, "vp.version.seen"),
    (existsSync(versionFile) ? readFileSync(versionFile, "utf8").trim() : "9.9.9") + "\\n",
  );
  const pnpm = spawnSync("pnpm", ["--version"], { encoding: "utf8" });
  appendFileSync(join(process.env.TMPDIR, "pnpm.version.seen"), (pnpm.stdout || "").trim() + "\\n");
}
const [, , , , ...args] = process.argv;
let filtered = false;
let passWithNoTests = false;
let namePattern = /(?:)/;
const filters = [];
for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === "--project") {
    filtered = true;
    index += 1;
  } else if (arg === "--testNamePattern") {
    index += 1;
    namePattern = new RegExp(args[index]);
  } else if (arg === "--passWithNoTests") passWithNoTests = true;
  else if (!arg.startsWith("-")) filters.push(arg.toLowerCase());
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
const tests = readdirSync(".", { recursive: true })
  .filter((file) => /\\.test\\.(ts|tsx|mjs)$/.test(file) && !file.startsWith("tests/fixtures/"))
  .filter((file) => filters.some((filter) => file.toLowerCase().includes(filter)))
  .sort()
  .flatMap((file) => {
    const projects = [JSON.parse(readFileSync(file, "utf8"))].flat();
    return projects.filter(({ engine }) => !engine || !process.env.OSECHI_ENGINES || engine === process.env.OSECHI_ENGINES).flatMap(({ loads = [], tests }) => {
      if (loads.some((path) => !existsSync(path))) {
        return [{ file, name: "the file's collection", state: "failed", messages: ["Cannot find module"], ms: 0, collectionError: true }];
      }
      return Object.entries(tests).map(([titles, claim]) => {
        const name = titles.replaceAll("::", " ");
        if (!namePattern.test(titles.replaceAll("::", " > "))) return { file, name, state: "skipped", messages: [], ms: 0 };
        const failure = outcomeOf(claim);
        return {
          file,
          name,
          state: failure === undefined ? "passed" : "failed",
          messages: failure === undefined ? [] : [failure],
          ms: 0,
        };
      });
    });
  });
writeFileSync(process.env.OSECHI_OBSERVED_TESTS, tests.map((test) => JSON.stringify(test)).join("\\n"));
const failed = tests.some((test) => test.state === "failed");
process.exit(failed || (tests.length === 0 && !passWithNoTests) ? 1 : 0);
`;

const pnpmStandIn = `#!${process.execPath}
const { appendFileSync, chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { dirname, join } = require("node:path");
const args = process.argv.slice(2);
if (args[0] === "install") {
  appendFileSync(join(dirname(process.argv[1]), "pnpm.calls"), args.join(" ") + "\\n");
}
if (args[0] === "--version") {
  console.log("12.30.1");
  process.exit(0);
}
if (args[0] === "config" && args[1] === "list") {
  console.log(JSON.stringify({ userAgent: "pnpm/12.30.1 npm/? node/? linux x64" }));
  process.exit(0);
}
if (existsSync("pnpm-lock.yaml") && readFileSync("pnpm-lock.yaml", "utf8").includes("unresolvable")) {
  console.error("ERR_PNPM_NO_MATCHING_VERSION No version of a matches");
  process.exit(1);
}
if (args[0] === "install" && existsSync("pnpm-lock.yaml")) {
  const bin = join("node_modules", ".bin");
  mkdirSync(bin, { recursive: true });
  const pathVp = (process.env.PATH || "")
    .split(":")
    .map((dir) => join(dir, "vp"))
    .find((file) => existsSync(file));
  if (pathVp) {
    copyFileSync(pathVp, join(bin, "vp"));
    chmodSync(join(bin, "vp"), 0o755);
  }
  let version = "0.0.0";
  if (existsSync("pnpm-workspace.yaml")) {
    const match = /vite-plus:\\s*(\\S+)/.exec(readFileSync("pnpm-workspace.yaml", "utf8"));
    if (match) version = match[1];
  }
  writeFileSync(join(bin, "vp.version"), version + "\\n");
  mkdirSync(join("node_modules", "vite-plus"), { recursive: true });
  writeFileSync(
    join("node_modules", "vite-plus", "package.json"),
    JSON.stringify({ name: "vite-plus", version }) + "\\n",
  );
}
`;

const npmStandIn = `#!${process.execPath}
const { chmodSync, mkdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const args = process.argv.slice(2);
const prefixAt = args.indexOf("--prefix");
const prefix = prefixAt === -1 ? undefined : args[prefixAt + 1];
const spec = args.find((arg) => arg.startsWith("pnpm@"));
if (prefix === undefined || spec === undefined) process.exit(1);
const version = spec.slice("pnpm@".length);
const bin = join(prefix, "bin");
mkdirSync(bin, { recursive: true });
const body = [
  "#!${process.execPath}",
  'const { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } = require("node:fs");',
  'const { join } = require("node:path");',
  "const args = process.argv.slice(2);",
  'if (args[0] === "--version") { console.log("' + version + '"); process.exit(0); }',
  'if (args[0] === "config" && args[1] === "list") {',
  '  console.log(JSON.stringify({ userAgent: "pnpm/' + version + ' npm/? node/? linux x64" }));',
  "  process.exit(0);",
  "}",
  'if (existsSync("pnpm-lock.yaml") && readFileSync("pnpm-lock.yaml", "utf8").includes("unresolvable")) {',
  '  console.error("ERR_PNPM_NO_MATCHING_VERSION No version of a matches");',
  "  process.exit(1);",
  "}",
  'if (args[0] === "install" && existsSync("pnpm-lock.yaml")) {',
  '  const treeBin = join("node_modules", ".bin");',
  "  mkdirSync(treeBin, { recursive: true });",
  '  const pathVp = (process.env.PATH || "").split(":").map((dir) => join(dir, "vp")).find((file) => existsSync(file));',
  "  if (pathVp) {",
  '    copyFileSync(pathVp, join(treeBin, "vp"));',
  '    chmodSync(join(treeBin, "vp"), 0o755);',
  "  }",
  '  let vpVersion = "0.0.0";',
  '  if (existsSync("pnpm-workspace.yaml")) {',
  '    const match = /vite-plus:\\\\s*(\\\\S+)/.exec(readFileSync("pnpm-workspace.yaml", "utf8"));',
  "    if (match) vpVersion = match[1];",
  "  }",
  '  writeFileSync(join(treeBin, "vp.version"), vpVersion + "\\\\n");',
  '  mkdirSync(join("node_modules", "vite-plus"), { recursive: true });',
  "  writeFileSync(",
  '    join("node_modules", "vite-plus", "package.json"),',
  '    JSON.stringify({ name: "vite-plus", version: vpVersion }) + "\\\\n",',
  "  );",
  "}",
  "process.exit(0);",
].join("\\n");
writeFileSync(join(bin, "pnpm"), body + "\\n");
chmodSync(join(bin, "pnpm"), 0o755);
`;

type Change = Record<string, string | null>;

type CheckRun = {
  readonly status: number | null;
  readonly held: readonly string[];
  readonly skipped: readonly string[];
  readonly flagged: readonly string[];
  readonly installs: readonly string[];
  readonly browserSteps: readonly string[];
  readonly pathFirsts: readonly string[];
  readonly reaches: readonly string[];
  readonly vpVersions: readonly string[];
  readonly pnpmVersions: readonly string[];
  readonly stdout: string;
  readonly stderr: string;
};

type Scratch = {
  readonly base: string;
  readonly temporary: string;
  readonly commit: (subject: string, change: Change) => string;
  readonly git: (...args: string[]) => string;
  readonly check: (base: string, head: string, ...leftOut: string[]) => CheckRun;
};

function testOf(tests: Record<string, string>, loads: readonly string[] = []): string {
  return JSON.stringify({ loads, tests });
}

function testInProjects(...projects: readonly Record<string, string>[]): string {
  return JSON.stringify(projects.map((tests) => ({ tests })));
}

function skipLinesIn(stdout: string): string[] {
  return stdout
    .split("\n")
    .filter((line) => line.includes(": skipped, because"))
    .map((line) => line.replace(/^[0-9a-f]{7} /, ""));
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
    const bin = join(root, "bin");
    mkdirSync(bin);
    for (const [name, text] of [
      ["vp", `#!${process.execPath}\n${vitestStandIn}`],
      ["pnpm", pnpmStandIn],
      ["npm", npmStandIn],
    ]) {
      writeFileSync(join(bin, name), text);
      chmodSync(join(bin, name), 0o755);
    }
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
    const check = (from: string, to: string, ...leftOut: string[]): CheckRun => {
      const run = spawnSync(process.execPath, [failsFirstCheck, from, to, ...leftOut], {
        cwd: repository,
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: `${bin}:${process.env.PATH}`,
          OSECHI_ENGINES: "",
          TMPDIR: join(root, "tmp"),
        },
      });
      const calls = join(bin, "pnpm.calls");
      const installs = existsSync(calls) ? readFileSync(calls, "utf8").trim().split("\n") : [];
      rmSync(calls, { force: true });
      const browserCalls = join(bin, "vp.calls");
      const browserSteps = existsSync(browserCalls)
        ? readFileSync(browserCalls, "utf8").trim().split("\n")
        : [];
      rmSync(browserCalls, { force: true });
      const pathFirstRecord = join(bin, "path.first");
      const pathFirsts = existsSync(pathFirstRecord)
        ? readFileSync(pathFirstRecord, "utf8").trim().split("\n")
        : [];
      rmSync(pathFirstRecord, { force: true });
      const reachRecord = join(bin, "reaches");
      const reaches = existsSync(reachRecord)
        ? readFileSync(reachRecord, "utf8").trim().split("\n")
        : [];
      rmSync(reachRecord, { force: true });
      const temporary = join(root, "tmp");
      const linesOf = (name: string): string[] => {
        const file = join(temporary, name);
        const lines = existsSync(file) ? readFileSync(file, "utf8").trim().split("\n") : [];
        rmSync(file, { force: true });
        return lines;
      };
      return {
        status: run.status,
        held: subjectsIn(run.stdout, (line) => !line.includes(": skipped, because")),
        skipped: subjectsIn(run.stdout, (line) => line.includes(": skipped, because")),
        flagged: subjectsIn(run.stderr, () => true),
        installs,
        browserSteps,
        pathFirsts,
        reaches,
        vpVersions: linesOf("vp.version.seen"),
        pnpmVersions: linesOf("pnpm.version.seen"),
        stdout: run.stdout,
        stderr: run.stderr,
      };
    };
    use({ base, temporary: join(root, "tmp"), commit, git, check });
  });
}

const brokenSources = { "src/a.ts": "broken\n", "src/b.ts": "old\n" };

test(
  "a fix that changes the contract test is judged by every file that plays a share of the components",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const commit: Commit = {
      sha: "",
      subject: "",
      parents: [],
      committerEmail: "",
      sessions: [],
      files: ["packages/core/src/Tooltip.tsx", contractBody],
    };

    expect(planOf(commit, [])).toMatchObject({
      kind: "run",
      tests: contractFiles,
    });
  },
);

test(
  "a fix that was proved is not run again in the same repository, and one that was refused is",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, check }) => {
      commit("fix: a", {
        "src/a.ts": "fixed\n",
        "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
      });
      const head = commit("fix: b", {
        "src/b.ts": "new\n",
        "tests/b.test.ts": testOf({ "a is still fixed": "src/a.ts has fixed" }),
      });
      const first = check(base, head);
      const second = check(base, head);

      expect(first.pathFirsts).toHaveLength(5);
      expect(second).toMatchObject({ status: 1, held: ["fix: a"], flagged: ["fix: b"] });
      expect(second.pathFirsts).toHaveLength(3);
    });
  },
);

test(
  "a fix that a later revert takes back whole is not judged, and one that is taken back in part is",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const provesNothing = { "tests/b.test.ts": testOf({ "b is there": "src/b.ts has b" }) };
    await inScratchRepository(
      { ...brokenSources, "src/b.ts": "b\n" },
      ({ base, commit, check }) => {
        commit("fix: a", { "src/a.ts": "fixed\n", "src/c.ts": "c\n", ...provesNothing });
        const head = commit("revert: a", { "src/a.ts": "broken\n" });
        expect(check(base, head)).toMatchObject({ status: 1, flagged: ["fix: a"] });
      },
    );
    const long = (...lines: readonly string[]) => lines.join("\n");
    const middle = Array.from({ length: 20 }, (_, line) => `line ${line}`);
    await inScratchRepository(
      { "src/b.ts": "b\n", "src/a.ts": long(...middle, "broken\n") },
      ({ base, commit, git, check }) => {
        const fix = commit("fix: a", {
          "src/a.ts": long(...middle, "fixed\n"),
          "src/c.ts": "c\n",
          ...provesNothing,
        });
        commit("chore: move a down", { "src/a.ts": long("above", ...middle, "fixed\n") });
        git("revert", "--no-commit", fix);
        git("commit", "--quiet", "--message", "revert: a");
        const undone = git("rev-parse", "HEAD").trim();
        expect(check(base, undone)).toMatchObject({ status: 0, held: [], flagged: [] });

        const retyped = commit("refactor: a", {
          "src/a.ts": long("above", ...middle, "fixed\n"),
          "src/c.ts": "c\n",
          ...provesNothing,
        });
        expect(check(base, retyped)).toMatchObject({ status: 0, held: [], flagged: [] });

        git("reset", "--quiet", "--hard", undone);
        const again = commit("fix: a again", { "src/c.ts": "c\n", ...provesNothing });
        expect(check(base, again)).toMatchObject({ status: 1, flagged: ["fix: a again"] });
      },
    );
  },
);

test(
  "a fix is judged when its revert is taken back, when only another branch reverts it, and when its one revert is that of a twin",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const provesNothing = { "tests/b.test.ts": testOf({ "b is old": "src/b.ts has old" }) };
    const takeBack = (git: (...args: string[]) => string, message: string) => {
      git("revert", "--no-commit", "HEAD");
      git("commit", "--quiet", "--message", message);
      return git("rev-parse", "HEAD").trim();
    };
    await inScratchRepository(brokenSources, ({ base, commit, git, check }) => {
      commit("fix: a", { "src/a.ts": "fixed\n", ...provesNothing });
      takeBack(git, "revert: a");
      const back = takeBack(git, 'Revert "revert: a"');
      expect(check(base, back)).toMatchObject({ status: 1, flagged: ["fix: a"] });
    });
    await inScratchRepository(brokenSources, ({ base, commit, git, check }) => {
      const side = commit("fix: a on the side", { "src/a.ts": "fixed\n", ...provesNothing });
      git("checkout", "--quiet", "--detach", base);
      commit("fix: a", { "src/a.ts": "fixed\n", ...provesNothing });
      takeBack(git, "revert: a");
      git("merge", "--quiet", "--no-ff", "--message", "merge the side", side);
      const head = git("rev-parse", "HEAD").trim();
      expect(check(base, head)).toMatchObject({ status: 1, flagged: ["fix: a on the side"] });
    });
    const block = "start\none\ntwo\nbroken\nthree\nfour\nend\n";
    const mended = block.replace("broken", "fixed");
    await inScratchRepository(
      { ...brokenSources, "src/a.ts": block + block },
      ({ base, commit, git, check }) => {
        commit("test: b", provesNothing);
        commit("fix: the first a", { "src/a.ts": mended + block, "tests/c.test.ts": "" });
        git("rm", "--quiet", "tests/c.test.ts");
        git("commit", "--quiet", "--message", "chore: no c");
        commit("fix: the second a", { "src/a.ts": mended + mended, "tests/c.test.ts": "" });
        const head = takeBack(git, "revert: the second a");
        expect(check(base, head).flagged).toEqual(["fix: the first a"]);
      },
    );
  },
);

test(
  "the parent runs until its first failure in Chromium, and in every engine only when that proves nothing",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, git, check }) => {
      const failingIn = (engine: string) =>
        JSON.stringify([
          { engine, tests: { "a is fixed": "src/a.ts has fixed" } },
          { tests: { "b stays old": "src/b.ts has old" } },
        ]);
      const from = (engine: string) => {
        git("reset", "--quiet", "--hard", base);
        return check(
          base,
          commit("fix: a", { "src/a.ts": "fixed\n", "tests/a.test.ts": failingIn(engine) }),
        );
      };
      const everywhere = "every engine";
      const quick = "chromium, first failure";

      expect(from("chromium")).toMatchObject({ held: ["fix: a"], reaches: [everywhere, quick] });
      expect(from("firefox")).toMatchObject({
        held: ["fix: a"],
        reaches: [everywhere, quick, everywhere],
      });
    });
  },
);

const inheritedRed = {
  ...brokenSources,
  "src/c.ts": "broken\n",
  "tests/rules.test.ts": testOf({ "c keeps its rule": "src/c.ts has fixed" }),
};

test(
  "a test that is red at the commit and on its untouched parent neither blocks a fix nor proves one",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(inheritedRed, ({ base, commit, git, check }) => {
      const beside = (...names: readonly string[]) =>
        testOf({
          "c keeps its rule": "src/c.ts has fixed",
          ...Object.fromEntries(names.map((name) => [name, "src/a.ts has fixed"])),
        });
      const from = (change: Change) => {
        git("reset", "--quiet", "--hard", base);
        return check(base, commit("fix: a", change));
      };

      expect(
        from({ "src/a.ts": "fixed\n", "tests/rules.test.ts": beside("a is fixed") }),
      ).toMatchObject({ status: 0, held: ["fix: a"], flagged: [] });
      expect(from({ "src/b.ts": "new\n", "tests/rules.test.ts": beside() + "\n" })).toMatchObject({
        status: 1,
        held: [],
        skipped: [],
        flagged: ["fix: a"],
      });
      const newRed = from({ "src/b.ts": "new\n", "tests/rules.test.ts": beside("a is fixed") });
      expect(newRed).toMatchObject({ status: 1, held: [], flagged: ["fix: a"] });
      expect(newRed.stderr).toContain("not every one of its tests (tests/rules.test.ts) passes");
    });
  },
);

test(
  "a test red in more projects at the commit than on its untouched parent blocks the fix",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const rule = { "c keeps its rule": "src/c.ts has fixed" };
    const inOneProject = testInProjects(rule, { "c keeps its rule": "src/b.ts has old" });
    await inScratchRepository(
      { ...inheritedRed, "tests/rules.test.ts": inOneProject },
      ({ base, commit, check }) => {
        const head = commit("fix: a", {
          "src/a.ts": "fixed\n",
          "src/b.ts": "new\n",
          "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
          "tests/rules.test.ts": `${inOneProject}\n`,
        });

        expect(check(base, head)).toMatchObject({ status: 1, held: [], flagged: ["fix: a"] });
      },
    );
  },
);

test(
  "a test as red in one project at the commit as on its untouched parent, and green in another, proves no fix",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const redInOneProject = testInProjects(
      { "c keeps its rule": "src/c.ts has fixed" },
      { "c keeps its rule": "src/c.ts has broken" },
    );
    await inScratchRepository(
      { ...inheritedRed, "tests/rules.test.ts": redInOneProject },
      ({ base, commit, check }) => {
        const head = commit("fix: b", {
          "src/b.ts": "new\n",
          "tests/rules.test.ts": `${redInOneProject}\n`,
        });

        expect(check(base, head)).toMatchObject({ status: 1, held: [], flagged: ["fix: b"] });
      },
    );
  },
);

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

      const run = check(base, vacuous);

      expect(run).toMatchObject({ status: 1, held: ["fix: a"], flagged: ["fix: b"], skipped: [] });
      expect(run.stderr).toContain(
        '"fix: b" is a fix with no test that passes at the commit and fails on its parent with only the commit\'s verification files applied: each of its tests (tests/b.test.ts) that passes at the commit passes on its parent too',
      );
    });
  },
);

test(
  "a flagged fix that also changes an e2e test is told that the check does not run it, and to move its Vitest changes to a commit of their own, but a fix that deletes one is not",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const e2eTest = "apps/playground/tests/b.e2e.ts";
    const advice = `The check does not run ${e2eTest}. If you saw the test there fail without the fix, move the changes to tests/b.test.ts into a test commit of their own.`;
    const vacuousTest = testOf({ "a is still broken": "src/a.ts has broken" });

    await inScratchRepository(brokenSources, ({ commit, check, git }) => {
      const base = commit("test: b", { [e2eTest]: "old\n" });
      const fix = { "src/b.ts": "new\n", "tests/b.test.ts": vacuousTest };
      const changed = check(base, commit("fix: b", { ...fix, [e2eTest]: "new\n" }));

      expect(changed).toMatchObject({ status: 1, flagged: ["fix: b"] });
      expect(changed.stderr).toContain(advice);

      git("reset", "--quiet", "--hard", base);
      git("rm", "--quiet", e2eTest);
      const deleted = check(base, commit("fix: b", fix));

      expect(deleted).toMatchObject({ status: 1, flagged: ["fix: b"] });
      expect(deleted.stderr).not.toContain("The check does not run");
    });
  },
);

test(
  "the check leaves out every commit the default branch holds when it is given that branch, so a stacked branch that merges main is not held to main's own fixes",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ commit, check, git }) => {
      git("switch", "--quiet", "--create", "parent");
      const parent = commit("feat: the parent pull request", { "src/c.ts": "parent\n" });
      git("switch", "--quiet", "--create", "child");
      git("switch", "--quiet", "main");
      commit("fix: b on main", {
        "src/b.ts": "new\n",
        "tests/b.test.ts": testOf({ "a is still broken": "src/a.ts has broken" }),
      });
      git("switch", "--quiet", "child");
      git("merge", "--quiet", "--no-ff", "--message=merge main", "main");

      expect(check(parent, "HEAD")).toMatchObject({ status: 1, flagged: ["fix: b on main"] });
      expect(check(parent, "HEAD", "main")).toMatchObject({
        status: 0,
        held: [],
        skipped: [],
        flagged: [],
      });
    });
  },
);

test(
  "the check runs a fix's tests with the checked-out tree's own node_modules/.bin first on PATH, so the vp a test asks for is the release that tree installs",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, check }) => {
      const head = commit("fix: a", {
        "src/a.ts": "fixed\n",
        "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
      });
      const run = check(base, head);

      expect(run.held).toEqual(["fix: a"]);
      expect(run.pathFirsts.length).toBeGreaterThan(0);
      for (const first of run.pathFirsts) {
        expect(first).toMatch(/osechi-fails-first-\d+-[^/]+\/node_modules\/\.bin$/);
      }
    });
  },
);

test(
  "the check runs a fix's tests with the pnpm that commit pins, when the job's pnpm answers a different version",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      {
        ...brokenSources,
        "pnpm-lock.yaml": "a: 1\n",
        "package.json": `${JSON.stringify({ packageManager: "pnpm@12.29.0" })}\n`,
        [workspaceFile]: "catalog:\n  vite-plus: 1.10.0\n",
      },
      ({ base, commit, check }) => {
        const head = commit("fix: a", {
          "src/a.ts": "fixed\n",
          "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
        });
        const run = check(base, head);

        expect(run.held).toEqual(["fix: a"]);
        expect(run.vpVersions.length).toBeGreaterThan(0);
        expect(run.pnpmVersions.length).toBeGreaterThan(0);
        for (const version of run.vpVersions) expect(version).toBe("1.10.0");
        for (const version of run.pnpmVersions) expect(version).toBe("12.29.0");
      },
    );
  },
);

test(
  "a test that fails in one project at the commit never holds a fix, though its copy in another project passes there, and the finding says why it failed",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, check }) => {
      const head = commit("fix: b", {
        "src/b.ts": "new\n",
        "tests/b.test.ts": testInProjects(
          { "b is new": "src/a.ts has broken" },
          { "b is new": "src/a.ts has fixed" },
        ),
      });
      const run = check(base, head);

      expect(run).toMatchObject({ status: 1, held: [], flagged: ["fix: b"] });
      expect(run.stderr).toContain(
        '"fix: b": not every one of its tests (tests/b.test.ts) passes at the commit, where tests/b.test.ts > b is new (expected src/a.ts has fixed) fails.',
      );
    });
  },
);

const dragSource = "packages/primitives/src/create-drag.ts";
const dragSpec = "packages/primitives/spec/createDrag.ts";
const primitiveSpecRunner = "packages/primitives/tests/primitive-spec.browser.test.ts";
const dragEntry = "primitive specs > createDrag::createDrag.native-drag";
const moveEntry = "primitive specs > createMove::createMove.start";
const brokenDrag = {
  ...brokenSources,
  [dragSource]: "broken\n",
  [dragSpec]: "no entry\n",
  [primitiveSpecRunner]: testOf({
    [dragEntry]: `${dragSource} has fixed`,
    [moveEntry]: `${dragSource} has fixed`,
  }),
};

test(
  "a fix whose changed spec file holds an entry that fails on the parent is held by that entry, run through the unchanged test file that runs the spec, whether its own changed test passes on the parent, as a4ec2c89's did, cannot load there, as ec8dc68a's could not, or is missing",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const fix = { [dragSource]: "fixed\n", [dragSpec]: "an entry for the native drag\n" };
    const changes: readonly Change[] = [
      { ...fix, "tests/a.test.ts": testOf({ "a is broken": "src/a.ts has broken" }) },
      {
        ...fix,
        "src/hold.ts": "hold\n",
        "tests/hold.test.ts": testOf({ "it holds": "src/hold.ts has hold" }, ["src/hold.ts"]),
      },
      fix,
    ];
    for (const change of changes) {
      await inScratchRepository(brokenDrag, ({ base, commit, check }) => {
        const run = check(base, commit("fix: the native drag", change));

        expect(run).toMatchObject({ status: 0, held: ["fix: the native drag"], flagged: [] });
        expect(run.stdout).toContain(
          `${primitiveSpecRunner} > ${dragEntry.replace("::", " ")} passes at the commit and fails on its parent.`,
        );
      });
    }
    await inScratchRepository(
      {
        ...brokenSources,
        "packages/core/tests/component-spec.browser.test.ts": testOf({
          "function specs::Button::says a": "packages/core/src/button.tsx has fixed",
        }),
        "packages/core/src/button.tsx": "broken\n",
        "packages/core/spec/Button.ts": "no entry\n",
      },
      ({ base, commit, check }) => {
        const head = commit("fix: a button", {
          "packages/core/src/button.tsx": "fixed\n",
          "packages/core/spec/Button.ts": "an entry\n",
        });

        expect(check(base, head)).toMatchObject({ status: 0, held: ["fix: a button"] });
      },
    );
  },
);

test(
  "a fix that changes only a module its spec files share is held by an entry of a spec file that reads it, in any folder, as d9b6fc9e's shared entries of three lists were not",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const shared = "packages/primitives/spec/gestures.ts";
    await inScratchRepository(
      {
        ...brokenDrag,
        [dragSpec]: 'import { moves } from "./moves.ts";\n',
        "packages/primitives/spec/moves.ts": 'export { moves } from "./gestures.ts";\n',
        [shared]: "export const moves = [];\n",
      },
      ({ base, commit, check }) => {
        const head = commit("fix: the native drag", {
          [dragSource]: "fixed\n",
          [shared]: "export const moves = [1];\n",
          "tests/a.test.ts": testOf({ "a is broken": "src/a.ts has broken" }),
        });

        expect(check(base, head)).toMatchObject({
          status: 0,
          held: ["fix: the native drag"],
          flagged: [],
        });
      },
    );
    await inScratchRepository(
      {
        ...brokenSources,
        "packages/core/tests/visual-spec.browser.test.ts": testOf({
          "look specs::Button::is a": "packages/core/src/button.tsx has fixed",
        }),
        "packages/core/src/button.tsx": "broken\n",
        "packages/core/spec/look/Button.ts": 'import { fixtures } from "../fixtures.ts";\n',
        "packages/core/spec/fixtures.ts": "export const fixtures = [];\n",
      },
      ({ base, commit, check }) => {
        const head = commit("fix: a button", {
          "packages/core/src/button.tsx": "fixed\n",
          "packages/core/spec/fixtures.ts": "export const fixtures = [1];\n",
        });

        expect(check(base, head)).toMatchObject({ status: 0, held: ["fix: a button"] });
      },
    );
  },
);

test(
  "a changed spec file proves nothing when its entries pass on the parent, when only another section's entry fails there, or when the fix's own test fails at the commit",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const vacuousTest = { "tests/a.test.ts": testOf({ "a is broken": "src/a.ts has broken" }) };
    const entryThatHeldBefore = {
      ...brokenDrag,
      [primitiveSpecRunner]: testOf({
        [dragEntry]: "src/a.ts has broken",
        [moveEntry]: `${dragSource} has fixed`,
      }),
    };
    const fix = { [dragSource]: "fixed\n", [dragSpec]: "an entry that says nothing new\n" };
    await inScratchRepository(entryThatHeldBefore, ({ base, commit, check, git }) => {
      const beside = check(base, commit("fix: a drag, beside a test", { ...fix, ...vacuousTest }));
      git("reset", "--quiet", "--hard", base);
      const alone = check(base, commit("fix: a drag", fix));

      expect(beside).toMatchObject({ status: 1, held: [] });
      expect(beside.stderr).toContain("each of its tests (tests/a.test.ts)");
      expect(beside.stderr).toContain(
        "each of its spec entries (primitive specs > createDrag, primitive specs (server) > createDrag in ",
      );
      expect(alone).toMatchObject({ status: 1, held: [], skipped: [], flagged: ["fix: a drag"] });
    });
    await inScratchRepository(brokenDrag, ({ base, commit, check }) => {
      const head = commit("fix: a drag, with a red test", {
        ...fix,
        "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
      });

      expect(check(base, head)).toMatchObject({
        status: 1,
        held: [],
        flagged: ["fix: a drag, with a red test"],
      });
    });
  },
);

test(
  "a fix that adds a spec module no entry reads is judged by its test files alone and is skipped without one",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenDrag, ({ base, commit, check }) => {
      const head = commit("fix: a drag, with a helper", {
        [dragSource]: "fixed\n",
        "packages/primitives/spec/gestures.ts": "a helper\n",
      });

      expect(check(base, head)).toMatchObject({
        status: 0,
        held: [],
        skipped: ["fix: a drag, with a helper"],
      });
    });
  },
);

test(
  "a fix is judged as without its spec change when it adds the spec file, whose export the parent may lack, changes no library source, or changes a story or an e2e test, which the check does not run",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const reworded = { [dragSpec]: "an entry that says nothing new\n" };
    const changes: readonly Change[] = [
      { ...reworded, ".agents/skills/verify-a/SKILL.md": "a\n" },
      {
        ...reworded,
        [dragSource]: "newer\n",
        "apps/storybook/src/Button.stories.tsx": "a\n",
      },
      { ...reworded, [dragSource]: "newer\n", "apps/playground/tests/b.e2e.ts": "b\n" },
      {
        [dragSource]: "newer\n",
        "packages/primitives/src/create-flag.ts": "flag\n",
        "packages/primitives/spec/createFlag.ts": "an entry\n",
      },
      {
        [dragSource]: "newer\n",
        "packages/primitives/src/create-flag.ts": "flag\n",
        "packages/primitives/spec/createFlag.ts": 'import { moves } from "./gestures.ts";\n',
        "packages/primitives/spec/gestures.ts": "export const moves = [1];\n",
      },
    ];
    const withAFlagEntry = {
      ...brokenDrag,
      "packages/primitives/spec/gestures.ts": "export const moves = [];\n",
      [primitiveSpecRunner]: testOf({
        [dragEntry]: "src/a.ts has broken",
        "primitive specs > createFlag::createFlag.initial":
          "packages/primitives/src/create-flag.ts has flag",
      }),
    };
    for (const change of changes) {
      await inScratchRepository(withAFlagEntry, ({ base, commit, check }) => {
        const run = check(base, commit("fix: a drag", change));

        expect
          .soft(run, Object.keys(change).join(", "))
          .toMatchObject({ status: 0, held: [], skipped: ["fix: a drag"], flagged: [] });
      });
    }
  },
);

test(
  "every package's spec folder has a suite the check runs, and each suite's test file names its tests as the check looks for them",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const specFolders = globSync("packages/*/spec", { cwd: repositoryRoot });
    expect(new Set(specSuites.map(({ documents }) => documents.split("/spec/")[0]))).toEqual(
      new Set(specFolders.map((folder) => dirname(folder))),
    );
    expect(specSuites.map(({ test: file }): string => file).toSorted()).toEqual(
      globSync("packages/*/tests/*-spec{,.browser}.test.ts", { cwd: repositoryRoot }).toSorted(),
    );
    for (const { test: file, suite } of specSuites) {
      expect(readFileSync(join(repositoryRoot, file), "utf8")).toMatch(
        new RegExp(`describe\\(["\`]${RegExp.escape(suite)}(?:"| \\$\\{section\\}\`)`),
      );
    }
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

test(
  "a test file that cannot load on the parent, and a test that fails at the commit too, never hold a fix",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, check }) => {
      commit("fix: c", {
        "src/c.ts": "fixed\n",
        "tests/c.test.ts": testOf({ "c is fixed": "src/c.ts has fixed" }, ["src/c.ts"]),
      });
      const head = commit("fix: b", {
        "src/b.ts": "new\n",
        "tests/b.test.ts": testOf({ "b is newest": "src/b.ts has newest" }),
      });

      expect(check(base, head)).toMatchObject({
        status: 1,
        held: [],
        flagged: ["fix: c", "fix: b"],
      });
    });
  },
);

test(
  "a test that fails only at the commit in a file Vitest's path filter takes for the fix's test file, in any letter case, flags the fix by its name",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      { ...brokenSources, "pkg/tests/A.test.ts": testOf({ "a is broken": "src/a.ts has broken" }) },
      ({ base, commit, check }) => {
        const head = commit("fix: a", {
          "src/a.ts": "fixed\n",
          "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
        });
        const run = check(base, head);

        expect(run).toMatchObject({ status: 1, held: [], flagged: ["fix: a"] });
        expect(run.stderr).toContain(
          '"fix: a": the run of its tests (tests/a.test.ts) exited 1 at the commit, where none of them failed, but these tests did: pkg/tests/A.test.ts > a is broken, in a file Vitest\'s path filter took for tests/a.test.ts.',
        );
      },
    );
  },
);

test(
  "each run of a fix installs the browsers of its own tree, then has WebKit draw a frame so that no test waits for its first shaders, at the commit and on its parent",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const stepsOfARun = [
      `exec playwright install ${engineNames.join(" ")}`,
      `exec node ${join(repositoryRoot, "scripts/draw-first-frame.ts")}`,
    ];
    await inScratchRepository(brokenSources, ({ base, commit, check }) => {
      const head = commit("fix: a", {
        "src/a.ts": "fixed\n",
        "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
      });
      const run = check(base, head);

      expect(run).toMatchObject({ status: 0, held: ["fix: a"] });
      expect(
        run.browserSteps.map((call) => call.replace(/^\S+osechi-fails-first-\S+ /, "")),
      ).toEqual([...stepsOfARun, ...stepsOfARun]);
      expect(run.browserSteps.every((call) => call.includes("osechi-fails-first-"))).toBe(true);
    });
  },
);

test(
  "a fix is judged by its own tests on a machine where WebKit cannot start, because they may need no browser",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      { ...brokenSources, "webkit-cannot-start": "" },
      ({ base, commit, check }) => {
        const head = commit("fix: a", {
          "src/a.ts": "fixed\n",
          "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
        });

        expect(check(base, head)).toMatchObject({ status: 0, held: ["fix: a"] });
      },
    );
  },
);

test(
  "a fix whose own test fails at the commit is flagged by that test alone, even when a test in another file the path filter took fails too",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      { ...brokenSources, "pkg/tests/A.test.ts": testOf({ "a is broken": "src/a.ts has broken" }) },
      ({ base, commit, check }) => {
        const head = commit("fix: a", {
          "src/a.ts": "still broken\n",
          "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
        });
        const run = check(base, head);

        expect(run).toMatchObject({ status: 1, held: [], flagged: ["fix: a"] });
        expect(run.stderr).toContain("tests/a.test.ts > a is fixed");
        expect(run.stderr).not.toContain("pkg/tests/A.test.ts");
      },
    );
  },
);

test(
  "a fix whose other files are only Markdown runs like any other, so a test that reads the Markdown holds it",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, check }) => {
      commit("fix(docs): say a is fixed", {
        "docs/a.md": "a is fixed\n",
        "tests/a.test.ts": testOf({ "the docs say a is fixed": "docs/a.md has fixed" }),
      });
      const head = commit("fix(docs): say b is new", {
        "docs/b.md": "b is new\n",
        "tests/b.test.ts": testOf({ "b is old": "src/b.ts has old" }),
      });

      expect(check(base, head)).toMatchObject({
        status: 1,
        held: ["fix(docs): say a is fixed"],
        flagged: ["fix(docs): say b is new"],
        skipped: [],
      });
    });
  },
);

test(
  "a fix is skipped with the reason its tests cannot run: it changes no Vitest test file, its only one is a story, it deletes its only one, or its only one is the story spec",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      { ...brokenSources, "tests/c.test.ts": testOf({ "c is old": "src/c.ts has old" }) },
      ({ base, commit, check }) => {
        commit("fix(skills): prove a", {
          "src/a.ts": "fixed\n",
          ".agents/skills/verify-a/checks.ts": "a\n",
        });
        commit("fix(stories): show a", {
          "src/a.ts": "shown\n",
          "apps/storybook/src/A.stories.tsx": "a\n",
        });
        commit("fix(stories): fixture d", {
          "src/d.ts": "new\n",
          "apps/storybook/fixtures/mutation-inputs/D.stories.tsx": "d\n",
        });
        commit("fix(stories): prove b", {
          "src/b.ts": "new\n",
          [storySpec]: testOf({ "b is new": "src/b.ts has new" }),
        });
        const head = commit("fix: c, without its old test", {
          "src/c.ts": "new\n",
          "tests/c.test.ts": null,
        });
        const run = check(base, head);

        expect(run).toMatchObject({
          status: 0,
          held: [],
          flagged: [],
          skipped: [
            "fix(skills): prove a",
            "fix(stories): show a",
            "fix(stories): fixture d",
            "fix(stories): prove b",
            "fix: c, without its old test",
          ],
        });
        expect(skipLinesIn(run.stdout)).toEqual([
          '"fix(skills): prove a": skipped, because it adds or changes no Vitest test file.',
          '"fix(stories): show a": skipped, because it changes no test file the check can run: apps/storybook/src/A.stories.tsx runs only in the stories projects.',
          '"fix(stories): fixture d": skipped, because it adds or changes no Vitest test file.',
          `"fix(stories): prove b": skipped, because it changes no test file the check can run: ${storySpec} runs only after the stories projects.`,
          '"fix: c, without its old test": skipped, because it changes no test file the check can run: it deletes tests/c.test.ts.',
        ]);
      },
    );
  },
);

test(
  "a run that errors before any test runs, at the commit or on the parent, cannot judge the fix and fails the check with the end of its output",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      { ...brokenSources, "build.fails": "yes\n" },
      ({ base, commit, check }) => {
        commit("fix: the build", {
          "build.fails": null,
          "tests/a.test.ts": testOf({ "a is broken": "src/a.ts has broken" }),
        });
        const head = commit("fix: break the build again", {
          "build.fails": "yes\n",
          "tests/b.test.ts": testOf({ "b is old": "src/b.ts has old" }),
        });
        const run = check(base, head);

        expect(run).toMatchObject({
          status: 1,
          flagged: ["fix: the build", "fix: break the build again"],
        });
        expect(run.stderr).toContain(
          '"fix: the build": cannot judge it, because the run of its tests (tests/a.test.ts) errored before any test ran on its parent',
        );
        expect(run.stderr).toContain(
          '"fix: break the build again": cannot judge it, because the run of its tests (tests/b.test.ts) errored before any test ran at the commit',
        );
        expect(run.stderr).toContain("  Error: the packages did not build");
      },
    );
  },
);

test(
  "a fix whose dependencies cannot be installed cannot be judged, fails the check with the first line of the install's error and its output, and the check goes on to the next fix",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      { ...brokenSources, "pnpm-lock.yaml": "a: unresolvable\n" },
      ({ base, commit, check }) => {
        commit("fix: a", {
          "src/a.ts": "fixed\n",
          "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
        });
        commit("build(deps): bump a", { "pnpm-lock.yaml": "a: 2\n" });
        const head = commit("fix: b", {
          "src/b.ts": "new\n",
          "tests/b.test.ts": testOf({ "b is new": "src/b.ts has new" }),
        });
        const run = check(base, head);

        expect(run).toMatchObject({ status: 1, held: ["fix: b"], flagged: ["fix: a"] });
        expect(run.stderr).toContain(
          '"fix: a": cannot judge it, because the run of its tests (tests/a.test.ts) could not start or failed in its infrastructure (Error: pnpm install failed in worktree: ERR_PNPM_NO_MATCHING_VERSION No version of a matches) at the commit',
        );
        expect(run.stderr).toContain("ERR_PNPM_NO_MATCHING_VERSION");
      },
    );
  },
);

test(
  "a fix that changes the lockfile is held, and every install the check runs prefers the store and keeps the lockfile",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(
      { ...brokenSources, "pnpm-lock.yaml": "a: 1\n" },
      ({ base, commit, check }) => {
        const head = commit("fix(deps): take the a that is fixed", {
          "pnpm-lock.yaml": "a: 2\n",
          "src/a.ts": "fixed\n",
          "tests/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
        });
        const run = check(base, head);

        expect(run).toMatchObject({ status: 0, held: ["fix(deps): take the a that is fixed"] });
        expect(run.installs).toEqual(Array(2).fill("install --prefer-offline --frozen-lockfile"));
      },
    );
  },
);

test(
  "a fix whose only test file Vitest does not run, a fixture, is skipped",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, commit, check }) => {
      const head = commit("fix: a, with a rule fixture", {
        "src/a.ts": "fixed\n",
        "tests/fixtures/rule/a.test.ts": testOf({ "a is fixed": "src/a.ts has fixed" }),
      });
      const run = check(base, head);

      expect(run).toMatchObject({ status: 0, skipped: ["fix: a, with a rule fixture"] });
      expect(run.stdout).toContain("Vitest runs none of its tests (tests/fixtures/rule/a.test.ts)");
    });
  },
);

test(
  "the check removes the worktree a check left when it was stopped, once that check has ended, with its record when its folder is gone, and keeps a running check's",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    await inScratchRepository(brokenSources, ({ base, temporary, git, check }) => {
      const ended = join(temporary, "osechi-fails-first-999999999-left");
      const gone = join(temporary, "osechi-fails-first-999999998-gone");
      const running = join(temporary, `osechi-fails-first-${process.pid}-running`);
      for (const tree of [ended, gone, running]) {
        git("worktree", "add", "--quiet", "--detach", tree);
      }
      rmSync(gone, { recursive: true });
      const trees = () =>
        git("worktree", "list", "--porcelain")
          .split("\n")
          .filter((line) => line.startsWith("worktree "))
          .map((line) => line.slice("worktree ".length));

      expect(check(base, "HEAD")).toMatchObject({ status: 0 });
      expect(trees().slice(1)).toEqual([running]);
      expect(existsSync(ended)).toBe(false);
    });
  },
);

test(
  "the story spec the check skips is the one file the story spec project of vite.config.ts runs, and the node project leaves out tests/fixtures, as the stand-in for vp does",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const { default: config } = await import("#/vite.config.ts");
    const projects: unknown[] = config.test?.projects ?? [];
    const settingOf = (name: string, key: string) =>
      projects.flatMap((project) => {
        const settings: unknown = Reflect.get(Object(project), "test");
        return Reflect.get(Object(settings), "name") === name
          ? [Reflect.get(Object(settings), key)]
          : [];
      });

    expect(settingOf("story spec", "include")).toEqual([[storySpec]]);
    expect(settingOf("node", "exclude")).toEqual([expect.arrayContaining(["tests/fixtures/**"])]);
  },
);

test(
  "a run that timed out at the commit or on the parent with no test seen, or exited 1 at the commit with every test passed, as Vitest does on an unhandled error, never holds a fix",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const plan: RunPlan = { kind: "run", tests: ["tests/a.test.ts"], verification: [] };
    const passed: Observed = {
      end: { kind: "exited", code: 0 },
      output: "",
      tests: [{ file: "tests/a.test.ts", name: "a", state: "passed", messages: [], ms: 1 }],
    };
    const failed: Observed = {
      end: { kind: "exited", code: 1 },
      output: "",
      tests: [{ ...passed.tests[0], state: "failed" }],
    };
    const timedOut: Observed = { end: { kind: "timedOut" }, output: "", tests: [] };

    expect(commitFindingOf("a", plan, passed)).toBeUndefined();
    expect(parentFindingOf("a", plan, passed, failed).kind).toBe("held");
    expect(commitFindingOf("a", plan, timedOut)?.kind).toBe("unjudged");
    expect(
      commitFindingOf("a", plan, {
        ...passed,
        end: { kind: "exited", code: 1 },
        output: "Unhandled Rejection",
      }),
    ).toEqual({
      kind: "flagged",
      line: "a: the run of its tests (tests/a.test.ts) exited 1 at the commit, though none of them failed.\nThe end of its output:\n  Unhandled Rejection",
    });
    expect(parentFindingOf("a", plan, passed, timedOut).kind).toBe("unjudged");
  },
);

test(
  "a test that failed on the parent before a later test froze or killed the run holds the fix",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const plan: RunPlan = { kind: "run", tests: ["tests/a.test.ts"], verification: [] };
    const seen = (name: string, state: ObservedTest["state"]): ObservedTest => ({
      file: "tests/a.test.ts",
      name,
      state,
      messages: [],
      ms: 1,
    });
    const atCommit: Observed = {
      end: { kind: "exited", code: 0 },
      output: "",
      tests: [seen("fits", "passed"), seen("comes to rest", "passed")],
    };
    const frozen = (tests: readonly ObservedTest[]): Observed => ({
      end: { kind: "timedOut" },
      output: "",
      tests,
    });

    expect(parentFindingOf("a", plan, atCommit, frozen([seen("fits", "failed")]))).toEqual({
      kind: "held",
      line: "a: tests/a.test.ts > fits passes at the commit and fails on its parent.",
    });
    expect(
      parentFindingOf("a", plan, atCommit, {
        ...frozen([seen("fits", "failed")]),
        end: { kind: "killed" },
      }).kind,
    ).toBe("held");
    expect(parentFindingOf("a", plan, atCommit, frozen([seen("fits", "passed")])).kind).toBe(
      "unjudged",
    );
    expect(parentFindingOf("a", plan, atCommit, frozen([seen("older", "failed")])).kind).toBe(
      "unjudged",
    );
  },
);

test(
  "a run that cannot be judged is a verdict of its own with the end of its output and what stopped it: a timeout, a signal, a command that could not start, with the first line of its error, or Vitest running none of the tests",
  { tags: ["rule:commit-fix-fails-first"] },
  async () => {
    const plan: RunPlan = { kind: "run", tests: ["tests/a.test.ts"], verification: [] };
    const passed: Observed = {
      end: { kind: "exited", code: 0 },
      output: "",
      tests: [{ file: "tests/a.test.ts", name: "a", state: "passed", messages: [], ms: 1 }],
    };
    const stopped: Observed = {
      end: { kind: "killed" },
      output: "the first words\nthe last words\n",
      tests: [],
    };
    const unjudged = (what: string, where: string, lastLine: string) =>
      `a: cannot judge it, because ${what} ${where}, so nothing shows the tests fail without the fix.\nThe end of its output:\n${lastLine}`;

    expect(parentFindingOf("a", plan, passed, { ...stopped, end: { kind: "timedOut" } }).line).toBe(
      unjudged(
        "the run of its tests (tests/a.test.ts) timed out",
        "on its parent",
        "  the first words\n  the last words",
      ),
    );
    expect(commitFindingOf("a", plan, stopped)?.line).toBe(
      unjudged(
        "the run of its tests (tests/a.test.ts) was killed by a signal",
        "at the commit",
        "  the first words\n  the last words",
      ),
    );
    expect(
      parentFindingOf("a", plan, passed, {
        end: { kind: "exited", code: 0 },
        output: "No test files found",
        tests: [],
      }).line,
    ).toBe(
      unjudged(
        "Vitest ran none of its tests (tests/a.test.ts)",
        "on its parent",
        "  No test files found",
      ),
    );
    await inTemporaryTree({ ".keep": "" }, async (root) => {
      const notStarted = await defaultExecute({ tool: "vitest", files: [] }, root, {
        PATH: join(root, "no-bin"),
      });

      expect(parentFindingOf("a", plan, passed, notStarted).line).toContain(
        unjudged(
          "the run of its tests (tests/a.test.ts) could not start or failed in its infrastructure (spawn vp ENOENT)",
          "on its parent",
          "",
        ),
      );
      expect(notStarted.output).toContain("spawn vp ENOENT");
    });
  },
);

test(
  "a test file that cannot load at the commit is a verdict of its own that cannot judge the fix and names the first line of the file's error, not a test of the fix that fails, as #256's run said",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const plan: RunPlan = {
      kind: "run",
      tests: ["tests/a.test.ts", "tests/b.test.ts"],
      verification: [],
    };
    const unloaded = {
      file: "tests/a.test.ts",
      name: "the file's collection",
      state: "failed",
      ms: 0,
      collectionError: true,
    } as const;
    const atCommit = (messages: string[]): Observed => ({
      end: { kind: "exited", code: 1 },
      output: "Failed to resolve dependency: react, present in client 'optimizeDeps.include'",
      tests: [
        { ...unloaded, messages },
        { file: "tests/b.test.ts", name: "b", state: "passed", messages: [], ms: 1 },
      ],
    });
    const tail =
      "\nThe end of its output:\n  Failed to resolve dependency: react, present in client 'optimizeDeps.include'";

    expect(
      commitFindingOf(
        "a",
        plan,
        atCommit(["Error: Cannot find module 'x'\n    at load (a.ts:1:1)"]),
      ),
    ).toEqual({
      kind: "unjudged",
      line: `a: cannot judge it, because tests/a.test.ts cannot load (Error: Cannot find module 'x') at the commit, so nothing shows the tests fail without the fix.${tail}`,
    });
    expect(commitFindingOf("a", plan, atCommit([]))).toEqual({
      kind: "unjudged",
      line: `a: cannot judge it, because tests/a.test.ts cannot load at the commit, so nothing shows the tests fail without the fix.${tail}`,
    });
  },
);

const failsFirstWorkflow = ".github/workflows/fails-first.yml";
const failsFirstStep =
  'node scripts/check-fails-first.ts "$PULL_REQUEST_BASE" "$PULL_REQUEST_HEAD" "$DEFAULT_BRANCH"';

test(
  `${failsFirstWorkflow} runs on each pull request's opening, push and reopening, not on an edit of its text, in a read-only gate job of at most 30 minutes that installs every browser engine and then runs the check over the commits the pull request adds`,
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const workflow = workflowAt(failsFirstWorkflow);

    expect(workflow.on).toEqual({ pull_request: null });
    expect(workflow.jobs?.["fails-first"]?.["timeout-minutes"]).toBe(30);
    expect(
      gateJobProblems(workflow, "fails-first", failsFirstStep, {
        env: {
          PULL_REQUEST_BASE: "${{ github.event.pull_request.base.sha }}",
          PULL_REQUEST_HEAD: "${{ github.event.pull_request.head.sha }}",
          DEFAULT_BRANCH: "refs/remotes/origin/${{ github.event.repository.default_branch }}",
        },
        runsBeforeTheGate: [
          "vp install",
          `vp exec playwright install --with-deps ${engineNames.join(" ")}`,
        ],
      }),
    ).toEqual([]);
  },
);
