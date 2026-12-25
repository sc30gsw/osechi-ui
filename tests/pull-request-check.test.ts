import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";
import { checkRelated, repeatOnSource } from "#/scripts/check-pull-request.ts";
import { baseNamed } from "#/scripts/pull-request-check/base.ts";
import type { Execute } from "#/scripts/pull-request-check/execute.ts";
import { keptFor } from "#/scripts/pull-request-check/kept.ts";
import type { CheckId } from "#/scripts/pull-request-check/plan.ts";
import type { PullRequestRecord } from "#/scripts/pull-request-check/record.ts";
import { summaryParts } from "#/scripts/upload-summary.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const cardTest = "packages/core/tests/card.browser.test.tsx";
const otherTest = "packages/core/tests/other.browser.test.tsx";
const everyPartTest = "packages/core/tests/spec.browser.test.ts";
const parts = Array.from({ length: 20 }, (_, at) => `P${at}`);

const sources: Record<string, string> = {
  "package.json": `{ "name": "scratch", "imports": { "#/*": "./*" } }`,
  "packages/core/package.json": `{ "name": "@scratch/core", "imports": { "#/*": "./*" } }`,
  "packages/core/build.mjs": "",
  "packages/core/src/index.ts": [
    ...parts.map((part) => `export { ${part} } from "#/src/${part}.ts";`),
    `export { Card } from "#/src/Card.ts";`,
  ].join("\n"),
  ...Object.fromEntries(
    parts.map((part) => [
      `packages/core/src/${part}.ts`,
      `import { shared } from "#/src/shared.ts";\nexport const ${part} = shared;`,
    ]),
  ),
  "packages/core/src/Card.ts": "export const Card = 1;",
  "packages/core/src/shared.ts": "export const shared = 1;",
  [cardTest]: `const { Card } = await import("#/dist/index.js");`,
  [otherTest]: `import { P1 } from "#/src/index.ts";`,
  [everyPartTest]: "const built = (part) => import(`../dist/${part}.js`);",
  "tests/roadmap.test.ts": "",
  "apps/playground/package.json": `{ "name": "playground", "dependencies": { "@scratch/core": "workspace:*" } }`,
  "e2e.config.ts": "",
  "tests/support/project-setups.ts": `export const first = "tests/support/first.ts";`,
  "tests/support/first.ts": "",
  "formal/card/Card.tla": "",
  "formal/card/Card.cfg": "one",
  "notes.json": "{}",
  "tests/names.test.ts": `const named = ["formal/card/Card.tla", "notes.json"];`,
};
const changedCard = {
  "packages/core/src/Card.ts": "export const Card = 2;",
  [cardTest]: `const { Card } = await import("#/dist/index.js");\nvoid Card;`,
};

let scratch = "";
let cwd = "";

function git(...args: string[]): string {
  return gitInScratchRepository(cwd, args).trim();
}

function write(files: Record<string, string>): void {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  }
}

function commit(files: Record<string, string>): void {
  write(files);
  git("add", "--all");
  git("commit", "--quiet", "--message", "change");
}

function commitOnBase(branch: string, remote: string, files: Record<string, string>): void {
  const here = git("branch", "--show-current");
  git("switch", "--quiet", branch);
  commit(files);
  git("push", "--quiet", remote, branch);
  git("switch", "--quiet", here);
}

beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), "pull-request-check-"));
  cwd = join(scratch, "work");
  mkdirSync(cwd);
  git("init", "--quiet", "--initial-branch=main");
  for (const remote of ["origin", "source"]) {
    git("init", "--quiet", "--bare", join(scratch, remote));
    git("remote", "add", remote, join(scratch, remote));
  }
  commit(sources);
  git("push", "--quiet", "origin", "main");
  git("switch", "--quiet", "--create", "work");
});

afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
});

function executing(failing: readonly string[] = [], testsInAFile = 3) {
  const ran: CheckId[] = [];
  const execute: Execute = (check) => {
    ran.push(check.id);
    const tests = check.files.flatMap((file) =>
      Array.from({ length: testsInAFile }, (_, at) => ({
        file,
        name: `test ${at}`,
        state: failing.includes(file) ? ("failed" as const) : ("passed" as const),
      })),
    );
    const failed = check.files.some((file) => failing.includes(file));
    return Promise.resolve({ check, exit: failed ? 1 : 0, tests });
  };
  return { ran, execute };
}

async function relatedFiles(): Promise<readonly string[]> {
  let files: readonly string[] = [];
  const problems = await related("main", (check) => {
    if (check.id === "related tests") files = check.files;
    return executing().execute(check);
  });
  expect(problems).toEqual([]);
  return files;
}

function related(
  base = "main",
  failing: readonly string[] | Execute = [],
  red: readonly string[] = [],
) {
  return checkRelated(cwd, baseNamed(base, "source"), {
    execute: typeof failing === "function" ? failing : executing(failing).execute,
    failedOnBase: ({ id }, files) =>
      Promise.resolve(
        files
          .filter((file) => red.includes(file))
          .flatMap((file) => [0, 1, 2].map((at) => ({ check: id, file, name: `test ${at}` }))),
      ),
  });
}

function recordHere(base = "main"): PullRequestRecord {
  const record = keptFor(cwd, { head: git("rev-parse", "HEAD"), base });
  if (record === undefined) throw new Error("no record was kept.");
  return record;
}

function repeated(record: unknown, execute = executing().execute) {
  return repeatOnSource(cwd, JSON.stringify(record), () => execute);
}

function withCheck(id: CheckId, change: object): PullRequestRecord {
  const record = recordHere();
  return {
    ...record,
    checks: record.checks.map((each) => (each.id === id ? { ...each, ...change } : each)),
  };
}

describe("the check of a pull request", () => {
  test(
    "Source repeats the static, structure and changed checks of a passed record",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      expect(await related()).toEqual([]);
      expect(recordHere().checks.map(({ id }) => id)).toContain("related tests");
      const { ran, execute } = executing();
      expect(await repeated(recordHere(), execute)).toEqual([]);
      expect(ran).toEqual(["static", "structure", "changed tests"]);
    },
  );

  test(
    "Source also runs the tests that read every module a shared file is in",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/core/src/shared.ts": "export const shared = 3;" });
      expect(await related()).toEqual([]);
      const { ran, execute } = executing();
      expect(await repeated(recordHere(), execute)).toEqual([]);
      expect(ran).toEqual(["static", "structure", "shared code"]);
    },
  );

  test(
    "a record of an older commit is red",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      await related();
      const older = recordHere();
      commit({ "packages/core/src/Card.ts": "export const Card = 3;" });
      expect((await repeated(older)).join()).toMatch(
        /^The record is of [0-9a-f]{40}, but this run/,
      );
    },
  );

  test(
    "no record, a missing check or other files is red",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      await related();
      const record = recordHere();
      expect((await repeated("")).join()).toContain("The run holds no record.");
      expect(
        await repeated({
          ...record,
          checks: record.checks.filter(({ id }) => id !== "related tests"),
        }),
      ).toEqual(["related tests: the record does not hold it."]);
      expect(
        (await repeated(withCheck("related tests", { digest: "0".repeat(16) }))).join(),
      ).toContain("related tests: the record covers");
    },
  );

  test(
    "a failed test makes no record, and is red on Source when the record says it passed",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      expect(await related("main", [cardTest])).toEqual([`changed tests: ${cardTest} failed.`]);
      expect(() => recordHere()).toThrow("no record was kept.");
      await related();
      expect(await repeated(recordHere(), executing([cardTest]).execute)).toEqual([
        `changed tests: ${cardTest} failed.`,
      ]);
    },
  );

  test(
    "a test that is red on the base too is excused, unless the branch changes its file",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/core/src/shared.ts": "export const shared = 3;" });
      expect(await related("main", [everyPartTest], [everyPartTest])).toEqual([]);
      expect(recordHere().redOnBase.map(({ file }) => file)).toContain(everyPartTest);
      expect(await repeated(recordHere(), executing([everyPartTest], 3).execute)).toEqual([]);
      commit(changedCard);
      expect((await related("main", [cardTest], [cardTest])).join()).toContain(
        `${cardTest} failed.`,
      );
    },
  );

  test(
    "an uncommitted file runs nothing, and a file changed during the run keeps no record",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      write({ "untracked.ts": "" });
      expect((await related()).join()).toContain("untracked.ts");
      rmSync(join(cwd, "untracked.ts"));
      const problems = await checkRelated(cwd, baseNamed("main", "source"), {
        execute(check) {
          write({ "during.ts": "" });
          return executing().execute(check);
        },
        failedOnBase: () => Promise.resolve([]),
      });
      expect(problems.join()).toContain("during.ts");
      expect(() => recordHere()).toThrow("no record was kept.");
    },
  );

  test(
    "Source repeats on the branch merged with the moved base, and is red on a conflict",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      await related();
      const record = recordHere();
      commitOnBase("main", "origin", { "packages/core/src/shared.ts": "export const shared = 2;" });
      const saw: string[] = [];
      const reads: Execute = (check) => {
        saw.push(readFileSync(join(cwd, "packages/core/src/shared.ts"), "utf8"));
        return executing().execute(check);
      };
      expect(await repeated(record, reads)).toEqual([]);
      expect(new Set(saw)).toEqual(new Set(["export const shared = 2;"]));
      git("reset", "--quiet", "--hard", record.head);
      commitOnBase("main", "origin", { "packages/core/src/Card.ts": "export const Card = 9;" });
      expect((await repeated(record)).join()).toContain("does not merge with main");
    },
  );

  test(
    "a stacked branch is compared with its parent, and needs a new record once its base is main",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      git("push", "--quiet", "source", "work");
      git("switch", "--quiet", "--create", "child");
      commit({ [otherTest]: `import { P1 } from "#/src/index.ts";\nvoid P1;` });
      expect(await related("work")).toEqual([]);
      const changedTests = (base: string) =>
        recordHere(base).checks.find(({ id }) => id === "changed tests")?.files;
      expect(changedTests("work")).toBe(1);
      expect(await repeated(recordHere("work"))).toEqual([]);
      expect(() => recordHere("main")).toThrow("no record was kept.");
      expect(await related("main")).toEqual([]);
      expect(changedTests("main")).toBe(2);
    },
  );

  test(
    "a base that adds an export after the checks ran keeps the record good",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const entry = "packages/core/src/index.ts";
      const adds = (name: string, before: string) =>
        `export { ${name} } from "#/src/${name}.ts";\n${before}`;
      commit({
        [entry]: adds("Mine", sources[entry] ?? ""),
        "packages/core/src/Mine.ts": "export const Mine = 1;",
        "apps/playground/tests/one.e2e.ts": "",
      });
      expect(await related()).toEqual([]);
      commitOnBase("main", "origin", {
        "packages/core/src/Theirs.ts": "export const Theirs = 1;",
        [entry]: `${sources[entry]}\n\n${adds("Theirs", "")}`,
      });
      expect(await repeated(recordHere())).toEqual([]);
    },
  );

  test(
    "a base that takes a commit of the branch, or renames a test, keeps the record good",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/core/src/shared.ts": "export const shared = 3;" });
      const first = git("rev-parse", "HEAD");
      commit(changedCard);
      expect(await related()).toEqual([]);
      const record = recordHere();
      git("switch", "--quiet", "main");
      git("merge", "--quiet", "--no-ff", "--no-edit", first);
      git("mv", everyPartTest, "packages/core/tests/renamed.browser.test.ts");
      git("commit", "--quiet", "--message", "rename");
      git("push", "--quiet", "origin", "main");
      git("switch", "--quiet", "work");
      const files: string[] = [];
      const reads: Execute = (check) => {
        files.push(...check.files);
        return executing().execute(check);
      };
      expect(await repeated(record, reads)).toEqual([]);
      expect(files).toContain("packages/core/tests/renamed.browser.test.ts");
    },
  );

  test(
    "a changed test that the base renames runs under its new name on Source",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const renamed = "packages/core/tests/renamed.browser.test.tsx";
      const lines = Array.from({ length: 20 }, (_, at) => `void ${at};`).join("\n");
      commitOnBase("main", "origin", { [cardTest]: `${sources[cardTest]}\n${lines}\n` });
      git("merge", "--quiet", "--no-edit", "main");
      commit({ [cardTest]: `${sources[cardTest]}\n${lines}\nvoid "mine";\n` });
      expect(await related()).toEqual([]);
      const record = recordHere();
      git("switch", "--quiet", "main");
      git("mv", cardTest, renamed);
      git("commit", "--quiet", "--message", "rename");
      git("push", "--quiet", "origin", "main");
      git("switch", "--quiet", "work");
      expect(await repeated(record, executing([renamed]).execute)).toEqual([
        `changed tests: ${renamed} failed.`,
      ]);
    },
  );

  test(
    "a changed test that the base renames and rewrites runs under its new name on Source",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const lines = (from: number, to: number, text: string) =>
        Array.from({ length: to - from }, (_, at) => `${text}(${from + at});`).join("\n");
      const first = sources[cardTest];
      const replaced = "packages/core/tests/replaced.browser.test.tsx";
      const whole = `${first}\n${lines(0, 60, "void ")}\n${lines(60, 100, "void ")}\n`;
      commitOnBase("main", "origin", { [cardTest]: whole });
      git("merge", "--quiet", "--no-edit", "main");
      commit({ [cardTest]: `${first}\n${lines(60, 100, "void ")}\n` });
      expect(await related()).toEqual([]);
      const record = recordHere();
      git("switch", "--quiet", "main");
      git("mv", cardTest, replaced);
      commit({
        [replaced]: `${first}\n${lines(0, 66, "void ")}\n${lines(66, 100, "other")}\n`,
      });
      git("push", "--quiet", "origin", "main");
      git("switch", "--quiet", "work");
      expect(await repeated(record, executing([cardTest, replaced]).execute)).toEqual([
        `changed tests: ${replaced} failed.`,
      ]);
    },
  );

  test(
    "a record that compares with a commit the base lacks is red",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      await related();
      const record = { ...recordHere(), branchedAt: git("rev-parse", "HEAD") };
      expect((await repeated(record)).join()).toContain("The record compares with");
    },
  );

  test.for([
    ["a setup that every test runs first", { "tests/support/first.ts": "void 0;" }, [cardTest]],
    [
      "the settings beside a model that a test names",
      { "formal/card/Card.cfg": "two" },
      ["tests/names.test.ts"],
    ],
  ] as const)(
    "a change of %s runs the tests that read it",
    { tags: ["rule:pull-request-record-repeated"] },
    async ([, files, expected]) => {
      commit(files);
      expect(await relatedFiles()).toEqual(expect.arrayContaining([...expected]));
    },
  );

  test(
    "a deleted file that a test names runs that test",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      git("rm", "--quiet", "notes.json");
      git("commit", "--quiet", "--message", "delete");
      expect(await relatedFiles()).toEqual(["tests/names.test.ts"]);
    },
  );

  test(
    "a test that fails in more engines than on the base is not excused",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/core/src/shared.ts": "export const shared = 3;" });
      const inTwoEngines: Execute = async (check) => {
        const seen = await executing([everyPartTest]).execute(check);
        return { ...seen, tests: [...seen.tests, ...seen.tests] };
      };
      expect((await related("main", inTwoEngines, [everyPartTest])).join()).toContain(
        `${everyPartTest} failed.`,
      );
    },
  );

  test(
    "a check whose every test is skipped makes no record",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      const skipping: Execute = async (check) => {
        const seen = await executing().execute(check);
        return { ...seen, tests: seen.tests.map((each) => ({ ...each, state: "skipped" })) };
      };
      expect((await related("main", skipping)).join()).toContain("every test was skipped.");
    },
  );
});

describe("open-checked-pull-request and the pre-push note", () => {
  const log = () =>
    existsSync(join(scratch, "log")) ? readFileSync(join(scratch, "log"), "utf8") : "";

  function standInForSrc(
    opened: readonly object[],
    checks: "pass" | "fail",
    ran: { readonly headSha: string; readonly base: string }[] = [],
  ): void {
    for (const linked of ["scripts", "node_modules"])
      symlinkSync(join(repositoryRoot, linked), join(cwd, linked));
    write({ ".git/info/exclude": "scripts\nnode_modules\n" });
    mkdirSync(join(scratch, "bin"));
    const file = join(scratch, "bin/src");
    const record = `{"head":"'"$(git rev-parse HEAD)"'","base":"main","branchedAt":"'"$(git rev-parse HEAD)"'","checks":[],"redOnBase":[]}`;
    const keep = `mkdir -p .git/pull-request-check/$(git rev-parse HEAD); echo '${record}' > .git/pull-request-check/$(git rev-parse HEAD)/main.json`;
    writeFileSync(
      file,
      `#!/bin/sh
echo "$1 $2 $3" >> ${scratch}/log
case "$1 $2" in
  "pr list") echo '${JSON.stringify(opened)}' ;;
  "ci runs") echo '${JSON.stringify({ items: ran.map(({ headSha }, id) => ({ id: `${id}`, headSha, status: "completed" })) })}' ;;
  "ci view") echo '${JSON.stringify({ inputs: { record: JSON.stringify({ head: ran[0]?.headSha, base: ran[0]?.base, branchedAt: ran[0]?.headSha, checks: [], redOnBase: [] }) } })}' ;;
  "ci run") ${checks === "pass" ? keep : "exit 1"} ;;
esac
`,
    );
    chmodSync(file, 0o755);
    git("remote", "set-url", "source", "https://source.example/@o/r.git");
    git("remote", "set-url", "--push", "source", join(scratch, "source"));
  }

  function script(name: string, args: readonly string[], input = "") {
    const run = spawnSync(process.execPath, [join("scripts", name), ...args], {
      cwd,
      input,
      encoding: "utf8",
      env: { ...process.env, PATH: `${join(scratch, "bin")}:${process.env.PATH}` },
    });
    return { status: run.status, said: `${run.stdout}${run.stderr}` };
  }

  const titled = ["--title", "one", "--body-file", "package.json"];
  function summaryOf(parts: readonly string[]): string {
    const file = join(scratch, "summary.md");
    writeFileSync(file, parts.map((part) => `## ${part}\n\nNone.\n`).join("\n"));
    return file;
  }

  const open = () =>
    script("open-checked-pull-request.ts", [...titled, "--summary", summaryOf(summaryParts)]);

  test(
    "a failed check pushes and opens nothing",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      standInForSrc([], "fail");
      const run = open();
      expect(run.status).toBe(1);
      expect(run.said).toContain("nothing was pushed or opened");
      expect(log()).toBe("pr list -R\nci run pull-request\n");
      expect(git("ls-remote", join(scratch, "source"))).toBe("");
    },
  );

  test(
    "a passed check pushes, opens and starts Source once each, and a second call checks nothing again",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      standInForSrc([], "pass");
      const opening = open();
      expect(opening).toMatchObject({ status: 0 });
      expect(opening.said).toContain("SUMMARY NOT UPLOADED.");
      expect(log()).toBe(
        "pr list -R\nci run pull-request\ntranscripts upload --agent\npr create -R\nci runs --workflow\nci start pull-request\n",
      );
      expect(git("ls-remote", join(scratch, "source"))).toContain(git("rev-parse", "HEAD"));
      open();
      expect(log().match(/ci run /g)).toHaveLength(1);
    },
  );

  test(
    "a missing summary, or one with a part missing, checks and opens nothing",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      standInForSrc([], "pass");
      const name = "open-checked-pull-request.ts";
      expect(script(name, titled)).toMatchObject({ status: 1 });
      const lacking = script(name, [...titled, "--summary", summaryOf(["Intent"])]);
      expect(lacking).toMatchObject({ status: 1 });
      expect(lacking.said).toContain("Reasons");
      expect(log()).toBe("");
    },
  );

  test(
    "a second call on a commit that Source ran against this base starts no run, and one against another base does",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      const headSha = git("rev-parse", "HEAD");
      standInForSrc([{ number: 7, base: "main" }], "pass", [{ headSha, base: "main" }]);
      const again = script("open-checked-pull-request.ts", []);
      expect(again).toMatchObject({ status: 0 });
      expect(again.said).toContain("Source ran this commit already: 0.");
      expect(log()).not.toContain("ci start");
      rmSync(join(scratch, "bin"), { recursive: true });
      for (const linked of ["scripts", "node_modules"]) rmSync(join(cwd, linked));
      git("remote", "set-url", "source", join(scratch, "source"));
      standInForSrc([{ number: 7, base: "main" }], "pass", [{ headSha, base: "parent" }]);
      expect(script("open-checked-pull-request.ts", [])).toMatchObject({ status: 0 });
      expect(log()).toContain("ci start");
    },
  );

  test(
    "a push to an open pull request is told when its commit has no record, and goes through",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      standInForSrc([{ number: 7, base: "main" }], "pass");
      const head = git("rev-parse", "HEAD");
      const pushed = `refs/heads/work ${head} refs/heads/work ${"0".repeat(40)}\n`;
      const note = () => script("check-pushed-records.ts", ["source"], pushed);
      expect(note()).toMatchObject({ status: 0 });
      expect(note().said).toContain(`Pull request 7 on Source: ${head.slice(0, 9)} has no record`);
      open();
      expect(note()).toEqual({ status: 0, said: "" });
    },
  );
});
