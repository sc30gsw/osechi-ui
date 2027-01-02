import {
  appendFileSync,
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
import {
  type Execute,
  executeIn,
  type FailedOnBase,
} from "#/scripts/pull-request-check/execute.ts";
import { storySpec } from "#/scripts/fails-first.ts";
import { keptFor, storyRecordsOf } from "#/scripts/pull-request-check/kept.ts";
import { type Check, type CheckId, playsStories } from "#/scripts/pull-request-check/plan.ts";
import type { PullRequestRecord } from "#/scripts/pull-request-check/record.ts";
import { reviewLines } from "#/scripts/pull-request-text.ts";
import { summaryParts } from "#/scripts/upload-summary.ts";
import { recordsOfStoryFile } from "#/scripts/repository.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const storybook = "apps/storybook";
const cardTest = "packages/sample/tests/card.browser.test.tsx";
const otherTest = "packages/sample/tests/other.browser.test.tsx";
const cardStory = "apps/storybook/src/Card.stories.tsx";
const otherStory = "apps/storybook/src/Other.stories.tsx";
const everyStory = [cardStory, otherStory, storySpec];
const everyPartTest = "packages/sample/tests/spec.browser.test.ts";
const parts = Array.from({ length: 20 }, (_, at) => `P${at}`);

const sources: Record<string, string> = {
  "package.json": `{ "name": "scratch", "imports": { "#/*": "./*" } }`,
  "packages/sample/package.json": `{ "name": "@scratch/core", "imports": { "#/*": "./*" } }`,
  "packages/sample/build.ts": "",
  "packages/sample/src/index.ts": [
    ...parts.map((part) => `export { ${part} } from "#/src/${part}.ts";`),
    `export { Card } from "#/src/Card.ts";`,
  ].join("\n"),
  ...Object.fromEntries(
    parts.map((part) => [
      `packages/sample/src/${part}.ts`,
      `import { shared } from "#/src/shared.ts";\nexport const ${part} = shared;`,
    ]),
  ),
  "packages/sample/src/Card.ts": "export const Card = 1;",
  "packages/sample/src/shared.ts": "export const shared = 1;",
  [cardTest]: `const { Card } = await import("#/dist/index.js");`,
  [otherTest]: `import { P1 } from "#/src/index.ts";`,
  [everyPartTest]: "const built = (part) => import(`../dist/${part}.js`);",
  "tests/roadmap.test.ts": "",
  "apps/playground/package.json": `{ "name": "playground", "dependencies": { "@scratch/core": "workspace:*" } }`,
  "e2e.config.ts": "",
  "tests/support/project-setups.ts": `export const first = "tests/support/first.ts";`,
  "tests/support/first.ts": "",
  "formal/card/Card.tla.ts": "",
  "notes.json": "{}",
  "tests/support/listed/one.ts": "export const one = 1;",
  "tests/support/listed.ts": `const folder = join(import.meta.dirname, "listed");\nmodulesIn(folder);`,
  "tests/listed.test.ts": `import "#/tests/support/listed.ts";`,
  "tests/names.test.ts": `const named = ["formal/card/Card.tla.ts", "notes.json", ".vite-hooks/pre-push"];`,
};
const changedCard = {
  "packages/sample/src/Card.ts": "export const Card = 2;",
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

function recordsHereOf(file: string): string {
  return recordsOfStoryFile(storyRecordsOf(cwd, git("rev-parse", "HEAD")), file);
}

function executing(failing: readonly string[] = [], testsInAFile = 3) {
  const ran: CheckId[] = [];
  const execute: Execute = (check) => {
    ran.push(check.id);
    if (playsStories(check.id))
      for (const file of check.files) mkdirSync(recordsHereOf(file), { recursive: true });
    const tests = check.files
      .filter((file) => existsSync(join(cwd, file)))
      .flatMap((file) =>
        Array.from({ length: testsInAFile }, (_, at) => ({
          file,
          name: `test ${at}`,
          ...(failing.includes(file)
            ? { state: "failed" as const, why: "as before" }
            : { state: "passed" as const }),
        })),
      );
    const failed = check.files.some((file) => failing.includes(file));
    return Promise.resolve({ check, exit: failed ? 1 : 0, tests });
  };
  return { ran, execute };
}

const runsEarlierPartOf: Partial<Record<CheckId, CheckId>> = {
  "node tests": "related tests",
  "changed stories": "story spec",
};

function running(failing: readonly string[] = []) {
  const files: Partial<Record<CheckId, readonly string[]>> = {};
  const { execute } = executing(failing);
  const spied: Execute = (check) => {
    const id = runsEarlierPartOf[check.id] ?? check.id;
    files[id] = [...new Set([...(files[id] ?? []), ...check.files])].toSorted(
      (one, other) =>
        Number(one === storySpec) - Number(other === storySpec) || (one < other ? -1 : 1),
    );
    return execute(check);
  };
  return { files, execute: spied };
}

async function relatedFiles(): Promise<readonly string[]> {
  const { files, execute } = running();
  expect(await related("main", execute)).toEqual([]);
  return files["related tests"] ?? [];
}

function redOnBase(red: readonly string[]): FailedOnBase {
  return ({ id }, files) =>
    Promise.resolve(
      files
        .filter((file) => red.includes(file))
        .flatMap((file) =>
          [0, 1, 2].map((at) => ({
            check: id,
            file,
            name: `test ${at}`,
            why: "as before",
          })),
        ),
    );
}

function related(
  base = "main",
  failing: readonly string[] | Execute = [],
  red: readonly string[] = [],
) {
  return checkRelated(cwd, baseNamed(base, "source"), {
    execute: typeof failing === "function" ? failing : executing(failing).execute,
    failedOnBase: redOnBase(red),
  });
}

function recordHere(base = "main"): PullRequestRecord {
  const record = keptFor(cwd, { head: git("rev-parse", "HEAD"), base });
  if (record === undefined) throw new Error("no record was kept.");
  return record;
}

function repeated(record: unknown, execute = executing().execute, red: readonly string[] = []) {
  return repeatOnSource(cwd, JSON.stringify(record), () => ({
    execute,
    failedOnBase: redOnBase(red),
  }));
}

function withCheck(id: CheckId, change: object): PullRequestRecord {
  const record = recordHere();
  return {
    ...record,
    checks: record.checks.map((each) => (each.id === id ? { ...each, ...change } : each)),
  };
}

const keysWith = (...keys: string[]) => {
  const all = [...keys, "label"];
  return [
    "export type Key =",
    ...all.map((key) => `  | "${key}"`),
    "  | never;",
    "export const unfilled = {",
    ...all.map((key) => `  ${key}: true,`),
    "};",
    "",
  ].join("\n");
};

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
    "a test that lists the source folders of the packages, a glob or the built stylesheets reads the files it finds there",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const lists = {
        "packages/sample/tests/folders.test.ts": `readdirSync(join(directory, "src"));`,
        "packages/sample/tests/own-folder.test.ts": `readdirSync(join(import.meta.dirname, "../src"));`,
        "packages/sample/tests/sheets.test.ts": `exports?.["./styles.css"];`,
        "tests/tracked.test.ts":
          "const source = /^packages\\/[\\w-]+\\/src\\/.+\\.tsx?$/;\ntrackedFiles().filter((file) => source.test(file));",
        "tests/glob.test.ts": `globSync(["packages/*/src/C*.ts"], { cwd: root });`,
        "tests/packages-glob.test.ts": `globSync("*/src/**/*.ts", { cwd: packages });`,
        "tests/other-glob.test.ts": `globSync("apps/*/src/**/*.css", { cwd: root });`,
      };
      commitOnBase("main", "origin", lists);
      git("merge", "--quiet", "main");
      commit({ "packages/sample/src/Card.ts": "export const Card = 2;" });
      const read = await relatedFiles();
      expect(Object.keys(lists).filter((file) => read.includes(file))).toEqual([
        "packages/sample/tests/folders.test.ts",
        "packages/sample/tests/own-folder.test.ts",
        "packages/sample/tests/sheets.test.ts",
        "tests/tracked.test.ts",
        "tests/glob.test.ts",
        "tests/packages-glob.test.ts",
      ]);
    },
  );

  test(
    "a test that names a built module reads its source, so a record from a built checkout holds on Source, which has built nothing",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const namesAModule = "tests/names-a-module.test.ts";
      const namesAnotherOutput = "tests/names-another-output.test.ts";
      commitOnBase("main", "origin", {
        ".gitignore": "dist/",
        [namesAModule]: `join(root, "packages/sample/dist/index.js");`,
        [namesAnotherOutput]: `join(root, "packages/sample/dist/made.js");`,
      });
      git("merge", "--quiet", "main");
      commit({ "packages/sample/src/Card.ts": "export const Card = 2;" });
      write({
        "packages/sample/dist/index.js": `export { Card } from "#/src/Card.ts";`,
        "packages/sample/dist/made.js": `export { Card } from "#/src/Card.ts";`,
      });
      const read = await relatedFiles();
      rmSync(join(cwd, "packages/sample/dist"), { recursive: true });
      expect(await repeated(recordHere())).toEqual([]);
      expect(read).toContain(namesAModule);
      expect(read).not.toContain(namesAnotherOutput);
    },
  );

  test(
    "a test that lists files anywhere in the repository, in its own package, through a helper or among the tracked ones is run when one is added there, and a model's setup brings the files beside it",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const charts = "tests/charts.test.ts";
      const e2eFiles = "tests/e2e-files.test.ts";
      const everywhere = "tests/everywhere.test.ts";
      const ownFiles = "packages/sample/tests/own-files.test.ts";
      const tracked = "tests/tracked.test.ts";
      const workflows = "tests/workflows.test.ts";
      commitOnBase("main", "origin", {
        [charts]: `globSync("formal/**/*.chart.ts", { cwd: root });`,
        [everywhere]: `globSync("**/*.{ts,mts}", {\n  cwd: repositoryRoot,\n});`,
        [e2eFiles]: `globSync(e2eConfig.tests, { cwd: "." });`,
        "tests/workflows.ts": `export const other = 1;\n\nexport const workflows = globSync(".github/workflows/*.yml", { cwd: root });\n`,
        [workflows]: `import { workflows } from "#/tests/workflows.ts";`,
        "tests/other.test.ts": `import { other } from "#/tests/workflows.ts";`,
        [ownFiles]: `const sources = ["scenes/**/*.ts"];\nglobSync(sources, { cwd: directory });`,
        [tracked]: `trackedFiles().filter((file) => file.startsWith(".vite-hooks/"));`,
      });
      git("merge", "--quiet", "main");
      const start = git("rev-parse", "HEAD");
      const readAfter = async (files: Record<string, string>) => {
        git("reset", "--quiet", "--hard", start);
        commit(files);
        return await relatedFiles();
      };
      expect(
        await readAfter({ "formal/hold/Hold.chart.ts": "", "formal/hold/Hold.tla.ts": "" }),
      ).toEqual([charts, everywhere, tracked]);
      git("reset", "--quiet", "--hard", start);
      commitOnBase("main", "origin", {
        "formal/hold/Hold.chart.ts": "",
        "formal/hold/Hold.tla.ts": "one",
      });
      git("merge", "--quiet", "main");
      commit({ "formal/hold/Hold.tla.ts": "two" });
      expect(await relatedFiles()).toEqual([charts, everywhere, tracked]);
      expect(await readAfter({ "packages/sample/scenes/Card.ts": "" })).toEqual([
        ownFiles,
        everywhere,
        tracked,
      ]);
      expect(await readAfter({ ".vite-hooks/post-commit": "" })).toEqual([tracked]);
      expect(await readAfter({ ".github/workflows/new.yml": "" })).toEqual([tracked, workflows]);
      expect(await readAfter({ "apps/sample/tests/card.e2e.ts": "" })).toEqual([
        e2eFiles,
        everywhere,
        tracked,
      ]);
    },
  );

  test(
    "a test does not read the library through sample code in a string, a script, a mutation list, the runner's settings or another test that it only names",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const onlyNames = {
        "tests/sample-code.test.ts": `write('readdirSync("packages/sample/src");');`,
        "tests/script.test.ts": `import "#/scripts/uploads.ts";`,
        "tests/mutations.test.ts": `import "#/.agents/skills/verify-card/checks.ts";`,
        "tests/settings.test.ts": `resolveConfig("vite.config.ts");`,
        "tests/names-a-test.test.ts": `run("tests/reads-the-build.test.ts");`,
        "tests/lists-tests.test.ts": `globSync("packages/*/tests/*.test.ts", { cwd: root });`,
      };
      commitOnBase("main", "origin", {
        ...onlyNames,
        "scripts/uploads.ts": `export const uploads = ["packages/sample/dist", "tests/reads-the-build.test.ts"];`,
        ".agents/skills/verify-card/checks.ts": `export const file = "tests/built.ts";`,
        "tests/built.ts": `export const built = "../packages/sample/dist";`,
        "vite.config.ts": `import "#/tests/built.ts";`,
        "tests/reads-the-build.test.ts": `import { built } from "#/tests/built.ts";`,
      });
      git("merge", "--quiet", "main");
      commit({ "packages/sample/src/Card.ts": "export const Card = 2;" });
      const read = await relatedFiles();
      expect(read).toContain("tests/reads-the-build.test.ts");
      expect(Object.keys(onlyNames).filter((file) => read.includes(file))).toEqual([]);
    },
  );

  test(
    "a test that holds the whole library reads only the parts it takes from it, and all of them once it passes the library on",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const held = `const library = (await import("#/dist/index.js")) as typeof Library;`;
      const holding = {
        "packages/sample/tests/exports-it.test.ts": `export ${held}\nvoid library.P1;`,
        "packages/sample/tests/only-loads-it.test.ts": held,
        "packages/sample/tests/other-part.test.ts": `${held}\nvoid library.P1;`,
        "packages/sample/tests/passes-it-on.test.ts": `${held}\nvoid library.P1;\nshow(library);`,
        "packages/sample/tests/this-part.test.ts": `${held}\nvoid library.Card;`,
      };
      commitOnBase("main", "origin", holding);
      git("merge", "--quiet", "main");
      commit({ "packages/sample/src/Card.ts": "export const Card = 2;" });
      const read = await relatedFiles();
      expect(Object.keys(holding).filter((file) => read.includes(file))).toEqual([
        "packages/sample/tests/exports-it.test.ts",
        "packages/sample/tests/only-loads-it.test.ts",
        "packages/sample/tests/passes-it-on.test.ts",
        "packages/sample/tests/this-part.test.ts",
      ]);
    },
  );

  test(
    "the tests that play every component leave out the components that no changed file reaches, and leave out none when a changed file is shared or explains no component",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const core = "packages/core";
      const contract = `${core}/tests/component-contract.test.tsx`;
      const nextShare = `${core}/tests/component-contract-2.test.tsx`;
      const files = {
        [`${core}/package.json`]: JSON.stringify({
          name: "@scratch/parts",
          imports: { "#/*": "./*" },
        }),
        [`${core}/src/index.ts`]: `export { Alone } from "#/src/Alone.tsx";`,
        [`${core}/src/Alone.tsx`]: "export const Alone = 1;",
        [`${core}/src/Inner.tsx`]: `import "#/src/size.ts";`,
        [`${core}/src/Outer.tsx`]: `import "#/src/defaults.ts";\nexport const Outer = 1;`,
        [`${core}/src/defaults.ts`]: keysWith(),
        [`${core}/src/Unused.tsx`]: `import "#/src/size.ts";\nimport { Alone } from "#/src/index.ts";`,
        [`${core}/src/size.ts`]: "export const size = 1;",
        [`${core}/src/unread.ts`]: "export const unread = 1;",
        [`${core}/tests/fixtures/Inner.ts`]: `export const rows = { Inner: { within: "Outer" } };`,
        [`${core}/tests/fixtures.ts`]: `import.meta.glob("./fixtures/*.ts", { eager: true });`,
        [contract]: `import { isReached } from "../../../tests/support/reached-components.ts";\nimport "#/tests/fixtures.ts";\nimport "../../../tests/support/contrast-exceptions.ts";\nread("packages/*/dist/index.js");\nplay("Outer");`,
        [nextShare]: `import { playTheComponentsOf } from "#/tests/contract-share.ts";\nawait import("#/tests/component-contract.test.tsx");`,
        [`${core}/tests/contract-share.ts`]: "export const playTheComponentsOf = 1;",
        "tests/of-the-tools.test.ts": `import { contractFiles } from "../packages/core/tests/contract-share.ts";\nimport "./support/words.ts";`,
        "tests/support/words.ts": `export const word = "Outer";`,
        "tests/support/contrast-exceptions.ts": `import.meta.glob("./contrast-exceptions/*.ts", { eager: true });`,
        "tests/support/contrast-exceptions/Alone.ts": `export const aloneContrast = rootOf("Alone");`,
      };
      commitOnBase("main", "origin", files);
      git("merge", "--quiet", "main");
      const start = git("rev-parse", "HEAD");
      const leftOut = async () => {
        let checked: Check | undefined;
        await related("main", (check) => {
          if (check.id === "node tests") checked = check;
          return executing().execute(check);
        });
        expect(checked?.files).toEqual(expect.arrayContaining([contract, nextShare]));
        return checked?.unreachedComponents;
      };
      const leftOutBy = async (...changed: (keyof typeof files)[]) => {
        git(
          "switch",
          "--quiet",
          "--create",
          `change-${changed.join("-").replaceAll(/\W/g, "-")}`,
          start,
        );
        commit(Object.fromEntries(changed.map((file) => [file, `${files[file]}\nvoid 0;`])));
        return leftOut();
      };
      expect(await leftOutBy(`${core}/src/Alone.tsx`)).toEqual(["Inner", "Outer"]);
      expect(await leftOutBy(`${core}/src/Outer.tsx`)).toEqual(["Alone", "Unused"]);
      expect(await leftOutBy(`${core}/src/size.ts`)).toEqual(["Alone"]);
      expect(await leftOutBy(`${core}/tests/fixtures/Inner.ts`)).toEqual(["Alone", "Unused"]);
      expect(await leftOutBy(`${core}/tests/fixtures.ts`)).toBeUndefined();
      expect(await leftOutBy(`${core}/src/index.ts`)).toBeUndefined();
      git("switch", "--quiet", "--create", "a-new-part", start);
      const entry = `${core}/src/index.ts`;
      commit({
        [entry]: `${files[entry]}\nexport { Added } from "#/src/Added.tsx";`,
        [`${core}/src/Added.tsx`]: "export const Added = { logo: 1 };",
        [`${core}/src/defaults.ts`]: keysWith("logo"),
        "tests/support/contrast-exceptions/Added.ts": `export const addedContrast = rootOf("Added");`,
      });
      expect(await leftOut()).toEqual(["Alone", "Inner", "Outer", "Unused"]);
      expect(await leftOutBy("tests/support/contrast-exceptions/Alone.ts")).toBeUndefined();
      expect(await leftOutBy(`${core}/src/Alone.tsx`, `${core}/src/unread.ts`)).toBeUndefined();
      const again = await relatedFiles();
      expect(again).not.toContain(contract);
      await leftOutBy(`${core}/src/Outer.tsx`, `${core}/tests/fixtures/Inner.ts`);
      expect(await relatedFiles()).toEqual([nextShare, contract]);
      git("switch", "--quiet", "--create", "deleted", start);
      git("rm", "--quiet", `${core}/tests/fixtures/Inner.ts`);
      commit({});
      expect(await leftOut()).toBeUndefined();
    },
  );

  test(
    "a test reads the file it names in its own package too, every file of a folder that it lists or walks, the checks of every skill it imports and their imports, and what the fixtures it runs import",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const inItsPackage = "packages/sample/tests/names-a-config.test.ts";
      const walks = "packages/sample/tests/walks.test.ts";
      const runsFixtures = "packages/sample/tests/runs-fixtures.test.ts";
      const importsChecks = "tests/imports-checks.test.ts";
      const checks = ".agents/skills/verify-card/checks.ts";
      const listsAFolder = "tests/lists-a-folder.test.ts";
      commitOnBase("main", "origin", {
        "settings.json": "{}",
        "packages/sample/settings.json": "{}",
        "packages/sample/tests/support/press.ts": "export const press = 1;",
        [inItsPackage]: `join(root, "settings.json");`,
        "packages/sample/gate.ts": "export const gate = 1;",
        "packages/sample/fixtures/.shown/preview.ts": `import "../../gate.ts";`,
        [checks]: `import { runs } from "#/scripts/runs.ts";`,
        "scripts/runs.ts": "export const runs = 1;",
        "scripts/names/card.txt": "one",
        [listsAFolder]: `readdirSync("scripts/names").map((file) => basename(file));`,
        [runsFixtures]: `run(join(directory, "fixtures"));`,
        [importsChecks]: "await importChecks(root, skill);",
        [walks]: `readdirSync(new URL("./", import.meta.url), { recursive: true });`,
      });
      git("merge", "--quiet", "main");
      const start = git("rev-parse", "HEAD");
      commit({ "packages/sample/settings.json": "[]" });
      expect(await relatedFiles()).toEqual([inItsPackage]);
      git("reset", "--quiet", "--hard", start);
      commit({ "packages/sample/tests/support/press.ts": "export const press = 2;" });
      expect(await relatedFiles()).toEqual([walks]);
      git("reset", "--quiet", "--hard", start);
      commit({ "packages/sample/gate.ts": "export const gate = 2;", [checks]: "" });
      expect(await relatedFiles()).toEqual([runsFixtures, importsChecks]);
      git("reset", "--quiet", "--hard", start);
      commit({ "scripts/runs.ts": "export const runs = 2;" });
      expect(await relatedFiles()).toEqual([importsChecks]);
      git("reset", "--quiet", "--hard", start);
      commit({ "scripts/names/card.txt": "two" });
      expect(await relatedFiles()).toEqual([listsAFolder]);
    },
  );

  test(
    "a test that takes every component from the story controls runs when any component or the code that makes the controls changes, and one that takes a story's own controls does not",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const everyComponent = "apps/sample/tests/every.test.ts";
      const inputs = "apps/sample/tests/support/inputs.ts";
      commitOnBase("main", "origin", {
        [inputs]: `import {\n  configuredComponents,\n  exportedComponents,\n} from "virtual:story-controls";`,
        [everyComponent]: `import "./support/inputs.ts";`,
        "scripts/story-controls.ts": `import { scenes } from "./configurator-scenes.ts";`,
        "scripts/configurator-scenes.ts": "export const scenes = 1;",
        "apps/sample/tests/own.test.ts": `import { controlsOf } from "virtual:story-controls";`,
      });
      git("merge", "--quiet", "--no-edit", "main");
      commit({ "packages/sample/src/Card.ts": "export const Card = 2;" });
      const ran = await relatedFiles();
      expect(ran.filter((file) => file.startsWith("apps/sample/"))).toEqual([everyComponent]);
      commitOnBase("main", "origin", { "packages/sample/src/Card.ts": "export const Card = 2;" });
      git("merge", "--quiet", "--no-edit", "main");
      commit({ "scripts/configurator-scenes.ts": "export const scenes = 2;" });
      expect(await relatedFiles()).toContain(everyComponent);
    },
  );

  test(
    "a test of the tools that names a page's source, an app's build or a server only as text runs when that file changes, and not when a component it draws does",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const ofTheTools = "tests/names-samples.test.ts";
      const ofTheApp = `${storybook}/tests/reads-its-build.test.ts`;
      const scene = "apps/sample/scenes/Card.tsx";
      const everyScene = "apps/sample/src/scenes.ts";
      const built = `${storybook}/tests/support/built.ts`;
      commitOnBase("main", "origin", {
        [scene]: `import { Card } from "@scratch/core";\nvoid Card;`,
        [everyScene]: `import.meta.glob("../scenes/*.tsx", { eager: true });`,
        [built]: `export const built = join(import.meta.dirname, "../../dist");`,
        [ofTheApp]: `import { built } from "./support/built.ts";\nvoid built;`,
        [ofTheTools]: `import { built } from "#/${built}";\nvoid built;\nselects("${scene}", "${everyScene}", \`spawn(vp, { cwd: "apps/playground" });\`);`,
      });
      git("merge", "--quiet", "--no-edit", "main");
      const start = git("rev-parse", "HEAD");
      const runWith = async (files: Record<string, string>) => {
        git("reset", "--quiet", "--hard", start);
        commit(files);
        const ran = await relatedFiles();
        return [ofTheApp, ofTheTools].filter((file) => ran?.includes(file));
      };
      expect(await runWith({ "packages/sample/src/Card.ts": "export const Card = 2;" })).toEqual([
        ofTheApp,
      ]);
      expect(await runWith({ [scene]: "" })).toEqual([ofTheTools]);
      expect(await runWith({ [everyScene]: "" })).toEqual([ofTheTools]);
      expect(await runWith({ [built]: "" })).toEqual([ofTheApp, ofTheTools]);
    },
  );

  test(
    "a test that imports every file of a folder with import.meta.glob reads each of them, and one that is deleted",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commitOnBase("main", "origin", {
        "tests/rows.ts": `export const rows = import.meta.glob<Rows>("./rows/*.ts", { eager: true });`,
        "tests/rows/card.ts": "export const card = 1;",
        "tests/every-row.test.ts": `import { rows } from "#/tests/rows.ts";`,
      });
      git("merge", "--quiet", "main");
      commit({ "tests/rows/card.ts": "export const card = 2;" });
      expect(await relatedFiles()).toEqual(["tests/every-row.test.ts"]);
      git("reset", "--quiet", "--hard", "HEAD~1");
      git("rm", "--quiet", "tests/rows/card.ts");
      commit({});
      expect(await relatedFiles()).toEqual(["tests/every-row.test.ts"]);
    },
  );

  test(
    "Source also runs the tests that read every module a shared file is in",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/sample/src/shared.ts": "export const shared = 3;" });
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
      commit({ "packages/sample/src/Card.ts": "export const Card = 3;" });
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
      commit({ "packages/sample/src/shared.ts": "export const shared = 3;" });
      expect(await related("main", [everyPartTest], [everyPartTest])).toEqual([]);
      expect(recordHere().redOnBase.map(({ file }) => file)).toContain(everyPartTest);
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
      commitOnBase("main", "origin", {
        "packages/sample/src/shared.ts": "export const shared = 2;",
      });
      const saw: string[] = [];
      const reads: Execute = (check) => {
        saw.push(readFileSync(join(cwd, "packages/sample/src/shared.ts"), "utf8"));
        return executing().execute(check);
      };
      expect(await repeated(record, reads)).toEqual([]);
      expect(new Set(saw)).toEqual(new Set(["export const shared = 2;"]));
      git("reset", "--quiet", "--hard", record.head);
      commitOnBase("main", "origin", { "packages/sample/src/Card.ts": "export const Card = 9;" });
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
    "a test that opens a built page, or reads the stories of an app, runs when anything that the build is made of changes",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const tests = "apps/playground/tests";
      const [whole, started, ofOneSection, unbuilt] = [
        `${tests}/whole.test.ts`,
        `${tests}/started.test.ts`,
        `${tests}/one-section.test.ts`,
        `${tests}/unbuilt.test.ts`,
      ];
      const [playsBroken, readsTheIndex, buildsIt, readsNoStory] = [
        `${storybook}/tests/broken.test.ts`,
        `${storybook}/tests/index.test.ts`,
        `${storybook}/tests/static.test.ts`,
        `${storybook}/tests/judge.test.ts`,
      ];
      const spawned = "tests/spawned.test.ts";
      const hover = "apps/playground/src/examples/Hover.tsx";
      const [first, second] = ["First", "Second"].map(
        (name) => `apps/playground/src/sections/${name}Section.tsx`,
      );
      commitOnBase("main", "origin", {
        [whole]: `const url = inject("playgroundUrl");`,
        [started]: `await startServer({ directory: join(import.meta.dirname, "..") });`,
        [spawned]: `spawn(vp, ["dev"], { cwd: "apps/playground" });`,
        [ofOneSection]: `const url = urlOfSections(\n  inject("playgroundUrl"),\n  "../src/sections/FirstSection.tsx",\n);`,
        [unbuilt]: `import { shown } from "./support/shown";\nvoid shown;`,
        [`${tests}/support/shown.ts`]: "export const shown = 1;",
        [`${tests}/support/shown/part.ts`]: "",
        [playsBroken]: "const stories = await storyIndex(brokenDirectory);",
        [readsTheIndex]: "const stories = await indexedStoryFiles();",
        [buildsIt]: `const staticBuildScript = "build-storybook";`,
        [readsNoStory]: "",
        [hover]: "export const Hover = 1;",
        [first]: `import { Card } from "@scratch/core";\nvoid Card;`,
        [second]: `import { Hover } from "#/src/examples/Hover.tsx";\nvoid Hover;`,
        [`${storybook}/package.json`]: `{ "name": "storybook", "dependencies": { "@scratch/core": "workspace:*" } }`,
        "e2e.storybook.config.ts": "",
        [cardStory]: "",
      });
      git("merge", "--quiet", "--no-edit", "main");
      const start = git("rev-parse", "HEAD");
      const relatedTo = async (files: Record<string, string>) => {
        git("reset", "--quiet", "--hard", start);
        commit(files);
        const { files: ran, execute } = running();
        await related("main", execute);
        return ran["related tests"]?.filter((file) => file.startsWith("apps/") || file === spawned);
      };
      const everyPage = [ofOneSection, started, whole, spawned];
      expect(await relatedTo({ [hover]: "export const Hover = 2;" })).toEqual(everyPage);
      expect(await relatedTo({ [first]: "" })).toEqual(everyPage);
      expect(await relatedTo({ [second]: "" })).toEqual([started, whole, spawned]);
      expect(await relatedTo({ [`${tests}/support/shown.ts`]: "export const shown = 2;" })).toEqual(
        [unbuilt],
      );
      expect(await relatedTo({ "packages/sample/src/Card.ts": "export const Card = 2;" })).toEqual([
        ofOneSection,
        started,
        whole,
        playsBroken,
        readsTheIndex,
        buildsIt,
        spawned,
      ]);
      expect(await relatedTo({ [cardStory]: "export default {};" })).toEqual([
        playsBroken,
        readsTheIndex,
        buildsIt,
      ]);
    },
  );

  test(
    "an e2e test that a change reaches runs without being edited, and one of Storybook only when Storybook itself changes",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const [whole, ofFirst, ofStorybook] = [
        "apps/playground/tests/whole.e2e.ts",
        "apps/playground/tests/first.e2e.ts",
        `${storybook}/tests/interface.e2e.ts`,
      ];
      const helper = `${storybook}/tests/support/opened.ts`;
      const [first, second] = ["First", "Second"].map(
        (name) => `apps/playground/src/sections/${name}Section.tsx`,
      );
      commitOnBase("main", "origin", {
        [whole]: `test("the page", () => {});`,
        [ofFirst]: `const test = base.extend(showsOnly("../src/sections/FirstSection.tsx"));`,
        [ofStorybook]: `import { opened } from "./support/opened.ts";\nvoid opened;`,
        [helper]: "export const opened = 1;",
        [first]: `import { Card } from "@scratch/core";\nvoid Card;`,
        [second]: "",
        [`${storybook}/main.ts`]: "",
        [`${storybook}/package.json`]: `{ "name": "storybook", "dependencies": { "@scratch/core": "workspace:*" } }`,
        "e2e.storybook.config.ts": "",
      });
      git("merge", "--quiet", "--no-edit", "main");
      const start = git("rev-parse", "HEAD");
      const e2eRunFor = async (files: Record<string, string>) => {
        git("reset", "--quiet", "--hard", start);
        commit(files);
        const { files: ran, execute } = running();
        await related("main", execute);
        return ran["related e2e"];
      };
      expect(await e2eRunFor({ "packages/sample/src/Card.ts": "export const Card = 2;" })).toEqual([
        ofFirst,
        whole,
      ]);
      expect(await e2eRunFor({ [second]: "void 0;" })).toEqual([whole]);
      expect(await e2eRunFor({ [`${storybook}/main.ts`]: "void 0;" })).toEqual([ofStorybook]);
      expect(await e2eRunFor({ [helper]: "export const opened = 2;" })).toEqual([ofStorybook]);
      expect(await e2eRunFor({ [whole]: "void 0;" })).toBeUndefined();
    },
  );

  test(
    "a base that adds an export after the checks ran keeps the record good",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const entry = "packages/sample/src/index.ts";
      const adds = (name: string, before: string) =>
        `export { ${name} } from "#/src/${name}.ts";\n${before}`;
      commit({
        [entry]: adds("Mine", sources[entry] ?? ""),
        "packages/sample/src/Mine.ts": "export const Mine = 1;",
        "apps/playground/tests/one.e2e.ts": "",
      });
      expect(await related()).toEqual([]);
      commitOnBase("main", "origin", {
        "packages/sample/src/Theirs.ts": "export const Theirs = 1;",
        [entry]: `${sources[entry]}\n\n${adds("Theirs", "")}`,
      });
      expect(await repeated(recordHere())).toEqual([]);
    },
  );

  test(
    "a base that takes a commit of the branch, or renames a test, keeps the record good",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/sample/src/shared.ts": "export const shared = 3;" });
      const first = git("rev-parse", "HEAD");
      commit(changedCard);
      expect(await related()).toEqual([]);
      const record = recordHere();
      git("switch", "--quiet", "main");
      git("merge", "--quiet", "--no-ff", "--no-edit", first);
      git("mv", everyPartTest, "packages/sample/tests/renamed.browser.test.ts");
      git("commit", "--quiet", "--message", "rename");
      git("push", "--quiet", "origin", "main");
      git("switch", "--quiet", "work");
      expect(await repeated(record)).toEqual([]);
    },
  );

  test(
    "a changed test that the base renames is red on Source, not left out",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const renamed = "packages/sample/tests/renamed.browser.test.tsx";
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
      expect(await repeated(record)).toEqual([`changed tests: ${cardTest} did not run.`]);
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
    [
      "a hook, a file with no ending, that a test names",
      { ".vite-hooks/pre-push": "set -e" },
      ["tests/names.test.ts"],
    ],
    ["a setup that every test runs first", { "tests/support/first.ts": "void 0;" }, [cardTest]],
    [
      "a module that another one loads by listing its folder",
      { "tests/support/listed/one.ts": "export const one = 2;" },
      ["tests/listed.test.ts"],
    ],
    ["a model that a test names", { "formal/card/Card.tla.ts": "two" }, ["tests/names.test.ts"]],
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

  test("a module that the runner's settings load by listing its folder runs the tests that read those settings", async () => {
    commitOnBase("main", "origin", {
      "vite.config.ts": `import "#/tests/support/listed.ts";`,
      "tests/settings.test.ts": `resolveConfig("vite.config.ts");`,
    });
    git("merge", "--quiet", "--no-edit", "main");
    commit({ "tests/support/listed/one.ts": "export const one = 2;" });
    expect(await relatedFiles()).toContain("tests/settings.test.ts");
  });

  test("a deleted module that another one loaded by listing its folder reaches the test", async () => {
    git("rm", "--quiet", "tests/support/listed/one.ts");
    commit({});
    expect(await relatedFiles()).toEqual(["tests/listed.test.ts"]);
  });

  test(
    "a test that fails on the base with another message is not excused, so a second wrong component is seen behind the first",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/sample/src/shared.ts": "export const shared = 3;" });
      const wrongHere = (wrong: readonly string[]) =>
        checkRelated(cwd, baseNamed("main", "source"), {
          async execute(check) {
            const { exit, tests } = await executing([everyPartTest]).execute(check);
            const why = wrong.join();
            return {
              check,
              exit,
              tests: tests.map((each) => (each.state === "failed" ? { ...each, why } : each)),
            };
          },
          failedOnBase: async (check, files) =>
            (await redOnBase([everyPartTest])(check, files)).map((each) => ({
              ...each,
              why: "the first component",
            })),
        });
      expect(await wrongHere(["the first component", "the second component"])).toEqual([
        `related tests: ${everyPartTest} failed more often, or with another message, than on the base.`,
      ]);
      expect(await wrongHere(["the first component"])).toEqual([]);
    },
  );

  test(
    "a test that fails in more engines than on the base is not excused",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/sample/src/shared.ts": "export const shared = 3;" });
      const inTwoEngines: Execute = async (check) => {
        const seen = await executing([everyPartTest]).execute(check);
        return { ...seen, tests: [...seen.tests, ...seen.tests] };
      };
      expect((await related("main", inTwoEngines, [everyPartTest])).join()).toContain(
        `${everyPartTest} failed more often, or with another message, than on the base.`,
      );
    },
  );

  test(
    "the checks that end soonest and fail most often run first: a red model, story of the branch or node test stops it before any browser test",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const model = "formal/card/Card.tla.ts";
      const withStories = { [storySpec]: "", [cardStory]: "", [otherStory]: "" };
      commitOnBase("main", "origin", withStories);
      git("merge", "--quiet", "--no-edit", "main");
      commit({
        ...changedCard,
        [model]: "export const next = 1;",
        [`${storybook}/.storybook/preview.ts`]: "",
        [cardStory]: "export const Large = {};",
      });
      const whole = executing();
      expect(await related("main", whole.execute)).toEqual([]);
      const early: CheckId[] = ["static", "fix proofs", "structure"];
      const order: CheckId[] = [
        ...early,
        "models",
        "changed stories",
        "node tests",
        "changed tests",
        "related tests",
        "story spec",
      ];
      expect(whole.ran).toEqual(order);
      for (const [red, stops] of [
        [model, "models"],
        [cardStory, "changed stories"],
        ["tests/names.test.ts", "node tests"],
      ] as const) {
        commit({
          "README.md": red,
          [model]: `export const next = "${red}";`,
          "notes.json": `"${red}"`,
        });
        rmSync(join(cwd, ".git/pull-request-check"), { recursive: true });
        const { ran, execute } = executing([red]);
        expect(await related("main", execute)).toEqual([`${stops}: ${red} failed.`]);
        expect(ran).toEqual(order.slice(0, order.indexOf(stops) + 1));
      }
    },
  );

  test(
    "a model that the branch takes away is not checked, though a test reads the list of models",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const model = "formal/card/Card.tla.ts";
      const lists = "tests/models.test.ts";
      commitOnBase("main", "origin", {
        [model]: "export const next = 1;",
        [lists]: 'import { globSync } from "node:fs"; globSync("formal/**/*.tla.ts");',
      });
      git("merge", "--quiet", "--no-edit", "main");
      git("rm", "--quiet", model);
      commit(changedCard);
      const { files, execute } = running();
      expect(await related("main", execute)).toEqual([]);
      expect(files["related tests"]).toContain(lists);
      expect(files.models).toBeUndefined();
    },
  );

  test(
    "the stories of the branch play once, judged for their own components first, and the story spec then judges all of them",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commitOnBase("main", "origin", { [storySpec]: "", [cardStory]: "", [otherStory]: "" });
      git("merge", "--quiet", "--no-edit", "main");
      commit({
        [`${storybook}/.storybook/preview.ts`]: "",
        [cardStory]: "export const Large = {};",
      });
      const checks: Check[] = [];
      const spied: Execute = (check) => {
        if (playsStories(check.id)) checks.push(check);
        return executing().execute(check);
      };
      expect(await related("main", spied)).toEqual([]);
      expect(checks).toEqual([
        {
          id: "changed stories",
          files: [cardStory, storySpec],
          playedStories: [cardStory],
          unreachedComponents: ["Other"],
        },
        { id: "story spec", files: [otherStory, storySpec] },
      ]);
      expect(existsSync(recordsHereOf(cardStory))).toBe(true);
      expect(recordHere().checks.find(({ id }) => id === "story spec")?.files).toBe(3);
    },
  );

  test(
    "after a red run, the next run repeats only the tests that failed or that the fix reaches",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ ...changedCard, "notes.json": "{ }" });
      expect(await related("main", running([everyPartTest]).execute)).not.toEqual([]);
      commit({ "README.md": "a fix that no test reads" });
      const again = running();
      expect(await related("main", again.execute)).toEqual([]);
      expect(again.files["related tests"]).toEqual([everyPartTest]);
      expect(again.files["changed tests"]).toBeUndefined();
      expect(await repeated(recordHere())).toEqual([]);

      commit({ "packages/sample/src/Card.ts": "export const Card = 4;" });
      const reached = running();
      expect(await related("main", reached.execute)).toEqual([]);
      expect(reached.files["changed tests"]).toEqual([cardTest]);
      expect(reached.files["related tests"]).toEqual([everyPartTest]);
    },
  );

  test(
    "a command that never ended is refused even when the base explains every red it reported, and the files that had passed run again",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/sample/src/shared.ts": "export const shared = 2;" });
      const frozen: Execute = async (check) => ({
        ...(await executing([everyPartTest]).execute(check)),
        exit: check.id === "related tests" ? undefined : 0,
      });
      expect(await related("main", frozen, [everyPartTest])).toEqual([
        "related tests: the command ended with no exit code.",
      ]);
      const again = running();
      expect(await related("main", again.execute)).toEqual([]);
      expect(again.files["related tests"]).toEqual([otherTest, everyPartTest]);
    },
  );

  test(
    "a command that never ended is not hidden by a later one that did",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      write({
        "scripts/check-raised-timeouts.ts": `process.kill(process.pid, "SIGKILL");`,
        "scripts/check-fails-first.ts": "process.exit(1);",
      });
      const { exit } = await executeIn(cwd, "main")({ id: "fix proofs", files: [] });
      expect(exit).toBeUndefined();
    },
  );

  test(
    "a listed file that passed beside a red file outside the list is run again",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      const story = {
        file: "Card.stories.tsx",
        name: "Dark",
        state: "failed" as const,
        why: "as before",
      };
      const besideARedStory: Execute = async (check) => {
        const seen = await executing().execute(check);
        return check.id === "changed tests"
          ? { ...seen, exit: 1, tests: [...seen.tests, story] }
          : seen;
      };
      expect(await related("main", besideARedStory)).not.toEqual([]);
      const again = running();
      expect(await related("main", again.execute)).toEqual([]);
      expect(again.files["changed tests"]).toEqual([cardTest]);
    },
  );

  test(
    "a file that passed beside an error outside its tests is run again",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/sample/src/P1.ts": sources["packages/sample/src/P1.ts"] + "\n" });
      const besideAnError: Execute = async (check) => {
        const seen = await executing([everyPartTest]).execute(check);
        return check.id === "related tests"
          ? { ...seen, tests: seen.tests.map((each) => ({ ...each, besideAnError: true })) }
          : seen;
      };
      expect(await related("main", besideAnError)).not.toEqual([]);
      const again = running();
      expect(await related("main", again.execute)).toEqual([]);
      expect(again.files["related tests"]).toEqual([otherTest, everyPartTest]);
    },
  );

  test(
    "a file that passed while the checkout was edited is run again",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit(changedCard);
      const whileEdited: Execute = (check) => {
        if (check.id === "changed tests") writeFileSync(join(cwd, "Edited.ts"), "");
        return executing().execute(check);
      };
      expect(await related("main", whileEdited)).not.toEqual([]);
      rmSync(join(cwd, "Edited.ts"));
      const again = running();
      expect(await related("main", again.execute)).toEqual([]);
      expect(again.files["changed tests"]).toEqual([cardTest]);
    },
  );

  test(
    "a merge of the base runs the tests again that the merged change reaches",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      git("push", "--quiet", "source", "main");
      const readers = [otherTest, everyPartTest];
      commit({ "packages/sample/src/P1.ts": sources["packages/sample/src/P1.ts"] + "\n" });
      expect(await related()).toEqual([]);
      commitOnBase("main", "source", {
        "packages/sample/src/shared.ts": "export const shared = 9;",
      });
      git("merge", "--quiet", "--no-edit", "main");
      const merged = running();
      expect(await related("main", merged.execute)).toEqual([]);
      expect(merged.files["related tests"]).toEqual(readers);
    },
  );

  test.for([
    ["gains a line", `{ "name": "scratch",\n"private": true,\n"imports": { "#/*": "./*" }\n}`, []],
    ["changes a line", `{ "name": "scratch",\n"imports": { "#/*": "./x*" }\n}`, [otherTest]],
  ] as const)(
    "a package.json that %s runs every test only when a line it had is gone",
    { tags: ["rule:pull-request-record-repeated"] },
    async ([, text, expected]) => {
      const before = `{ "name": "scratch",\n"imports": { "#/*": "./*" }\n}`;
      git("switch", "--quiet", "main");
      commit({ "package.json": before });
      git("push", "--quiet", "origin", "main");
      git("switch", "--quiet", "work");
      git("merge", "--quiet", "--no-edit", "main");
      commit({ "package.json": text, "notes.json": "{ }" });
      expect((await relatedFiles()).filter((file) => file === otherTest)).toEqual(expected);
    },
  );

  test(
    "a shared-code test is judged by its own result on the base, not by the local run's",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ "packages/sample/src/shared.ts": "export const shared = 3;" });
      expect(await related("main", [everyPartTest], [everyPartTest])).toEqual([]);
      const { execute } = executing([everyPartTest]);
      expect(await repeated(recordHere(), execute)).toEqual([
        `shared code: ${everyPartTest} failed.`,
      ]);
      expect(await repeated(recordHere(), execute, [everyPartTest])).toEqual([]);
    },
  );

  test(
    "Source excuses a red structure test that is red on its base, and refuses one that only the local base had red",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const conventions = "tests/repository-conventions.test.ts";
      commitOnBase("main", "origin", { [conventions]: "" });
      git("push", "--quiet", "source", "main");
      git("merge", "--quiet", "--no-edit", "main");
      commit({ "packages/sample/src/shared.ts": "export const shared = 3;" });
      const { execute } = executing([conventions]);
      expect(await related()).toEqual([]);
      expect(await repeated(recordHere(), execute, [conventions])).toEqual([]);
      const record = recordHere();
      const redOnBase = [0, 1, 2].map((at) => ({
        check: "structure",
        file: conventions,
        name: `test ${at}`,
      }));
      expect(await repeated({ ...record, redOnBase }, execute)).toEqual([
        `structure: ${conventions} failed.`,
      ]);
    },
  );

  test(
    "a story spec that passed is run again with only the stories that read the change, or alone when a story is deleted",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      git("switch", "--quiet", "main");
      commit({
        [storySpec]: "",
        "packages/sample/drawn-until.ts": "export const drawn = 1;",
        [cardStory]: `import { drawn } from "../../../packages/sample/drawn-until.ts";\nvoid drawn;`,
        [otherStory]: "",
      });
      git("push", "--quiet", "source", "main");
      git("switch", "--quiet", "work");
      git("merge", "--quiet", "--no-edit", "main");
      commit({ [`${storybook}/.storybook/preview.ts`]: "" });
      const first = running();
      expect(await related("main", first.execute)).toEqual([]);
      expect(first.files["story spec"]).toEqual([cardStory, otherStory, storySpec]);
      commit({ "packages/sample/drawn-until.ts": "export const drawn = 2;" });
      const again = running();
      expect(await related("main", again.execute)).toEqual([]);
      expect(again.files["story spec"]).toEqual([cardStory, storySpec]);

      expect(existsSync(recordsHereOf(cardStory))).toBe(true);
      rmSync(join(cwd, cardStory));
      commit({});
      const deleted = running();
      expect(await related("main", deleted.execute)).toEqual([]);
      expect(deleted.files["story spec"]).toEqual([storySpec]);
      expect(existsSync(recordsHereOf(otherStory))).toBe(true);
      expect(existsSync(recordsHereOf(cardStory))).toBe(false);

      rmSync(storyRecordsOf(cwd, git("rev-parse", "HEAD")), { recursive: true });
      commit({ "README.md": "nothing a story reads" });
      const withoutRecords = running();
      expect(await related("main", withoutRecords.execute)).toEqual([]);
      expect(withoutRecords.files["story spec"]).toEqual([otherStory, storySpec]);
    },
  );

  test.for([
    ["a library source", "packages/sample/src/Card.ts", [cardStory, storySpec]],
    ["a type that a component imports", "packages/sample/src/card-size.ts", [cardStory, storySpec]],
    ["what a scene shows", "packages/sample/src/P2.ts", [cardStory, storySpec]],
    ["what the preview imports", "tests/support/gate.ts", everyStory],
    ["an app that the preview imports", "apps/shown/src/index.ts", everyStory],
    ["a scene", "apps/configurator/scenes/Card.tsx", [cardStory, storySpec]],
    ["a deleted scene", { deleted: "apps/configurator/scenes/Card.tsx" }, [cardStory, storySpec]],
    [
      "where the entry takes Card from",
      (entry: string) =>
        entry.replace(`{ Card } from "#/src/Card.ts"`, `{ P3 as Card } from "#/src/P3.ts"`),
      [cardStory, storySpec],
    ],
    [
      "what the entry exports besides",
      (entry: string) => `${entry}\nexport { P3 as Added } from "#/src/P3.ts";`,
      [storySpec],
    ],
  ] as const)(
    "a change of %s plays again the stories that read it, without their old records",
    { tags: ["rule:pull-request-record-repeated"] },
    async ([, changed, played]) => {
      git("switch", "--quiet", "main");
      commit({
        [storySpec]: `globSync("packages/sample/src/**/*.ts", { cwd: root });`,
        "packages/sample/src/card-size.ts": `import type * as Library from "#/src/index.ts";\nexport type Size = Library.Size;`,
        "packages/sample/src/Card.ts": `import type { Size } from "#/src/card-size.ts";\nexport const Card: Size = 1;`,
        "tests/support/gate.ts": "export const gate = 1;",
        [`${storybook}/.storybook/preview.ts`]: `import { gate } from "../../../tests/support/gate.ts";\nvoid gate;\nimport "@scratch/shown";`,
        "apps/shown/package.json": `{ "name": "@scratch/shown" }`,
        "apps/shown/src/index.ts": "export const shown = 1;",
        "apps/configurator/scenes/Card.tsx": `import { P2 } from "@scratch/core";\nvoid P2;`,
        "apps/configurator/src/scenes.ts": `export const demos = import.meta.glob("../scenes/*.tsx");`,
        [cardStory]: `import { Card } from "@scratch/core";\nvoid Card;`,
        [otherStory]: `import { P1 } from "@scratch/core";\nimport { demos } from "../../configurator/src/scenes.ts";\nvoid P1;`,
      });
      git("push", "--quiet", "source", "main");
      git("switch", "--quiet", "work");
      git("merge", "--quiet", "--no-edit", "main");
      commit({ "tests/support/gate.ts": "export const gate = 2;" });
      expect(await related()).toEqual([]);
      writeFileSync(join(recordsHereOf(cardStory), "old.json"), "");
      writeFileSync(join(recordsHereOf(otherStory), "old.json"), "");

      const entry = join(cwd, "packages/sample/src/index.ts");
      if (typeof changed === "function") writeFileSync(entry, changed(readFileSync(entry, "utf8")));
      else if (typeof changed !== "string") rmSync(join(cwd, changed.deleted));
      else appendFileSync(join(cwd, changed), "\n");
      commit({});
      const again = running();
      expect(await related("main", again.execute)).toEqual([]);
      expect(again.files["story spec"]).toEqual(played);
      for (const story of [cardStory, otherStory])
        expect(existsSync(join(recordsHereOf(story), "old.json"))).toBe(
          !(played as readonly string[]).includes(story),
        );
    },
  );

  test.for([
    {
      what: "gains a key that only files of the branch name",
      after: keysWith("logo"),
      all: false,
    },
    { what: "gains a key that another file names", after: keysWith("icon"), all: true },
    { what: "loses a key", after: keysWith("logo").replaceAll(/.*label.*\n/g, ""), all: true },
    {
      what: "gains a statement too",
      after: `${keysWith("logo")}throw new Error("broken");\n`,
      all: true,
    },
    { what: "gains a line of one shape only", after: `${keysWith()}  logo: true,\n`, all: true },
  ])(
    "a list of element keys that $what makes every reader of the library run: $all",
    { tags: ["rule:pull-request-record-repeated"] },
    async ({ after, all }) => {
      const keys = "packages/core/src/defaults.ts";
      const reader = "tests/reads-the-keys.test.ts";
      const added = "tests/reads-the-new-part.test.ts";
      commitOnBase("main", "origin", {
        [keys]: keysWith(),
        [reader]: `import "../${keys}";`,
        "packages/core/src/Shown.ts": "export const shown = { icon: 1 };",
      });
      git("merge", "--quiet", "--no-edit", "main");
      commit({
        [keys]: after,
        "packages/core/src/Added.ts": `import "#/src/defaults.ts";\nexport const added = { logo: 1, icon: 1 };`,
        [added]: 'import "../packages/core/src/Added.ts";',
      });
      const { files, execute } = running();
      expect(await related("main", execute)).toEqual([]);
      expect(files["changed tests"]).toEqual([added]);
      expect((files["related tests"] ?? []).includes(reader)).toBe(all);
    },
  );

  test(
    "the scene and the contrast exceptions of a new part play no story of another part, and those of an old part, added or edited, play every story",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const exceptions = (name: string) => `tests/support/contrast-exceptions/${name}.ts`;
      const scene = (name: string) => `apps/configurator/scenes/${name}.tsx`;
      commitOnBase("main", "origin", {
        [storySpec]: "",
        [cardStory]: "",
        [otherStory]: "",
        [exceptions("Other")]: "export const other = 1;",
        [scene("Other")]: "export const other = 1;",
        "packages/sample/src/Old.tsx": "export const Old = 1;",
        [`${storybook}/.storybook/preview.ts`]: `import.meta.glob("../../../tests/support/contrast-exceptions/*.ts");\nimport.meta.glob("../../configurator/scenes/*.tsx");`,
      });
      git("merge", "--quiet", "--no-edit", "main");
      const start = git("rev-parse", "HEAD");
      const addedStory = `${storybook}/src/Added.stories.tsx`;
      const played = async (files: Record<string, string>) => {
        git("reset", "--quiet", "--hard", start);
        commit(files);
        const { files: ran, execute } = running();
        expect(await related("main", execute)).toEqual([]);
        return ran["story spec"];
      };
      const added = {
        [addedStory]: "",
        [exceptions("Added")]: "export const added = 1;",
        [scene("Added")]: "export const added = 1;",
        "packages/sample/src/Added.tsx": "export const Added = 1;",
      };
      expect(await played(added)).toEqual([addedStory, storySpec]);
      for (const old of [exceptions("Other"), scene("Other"), exceptions("Old"), scene("Old")])
        expect(await played({ ...added, [old]: "export const other = 2;" })).toEqual([
          addedStory,
          cardStory,
          otherStory,
          storySpec,
        ]);
    },
  );

  test(
    "a first check of a library source plays only the stories that read it, and judges only the components it reaches, but plays every story once a statement of an edited story changes or goes",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      const loadsP1 = `import { P1 } from "@scratch/core";\nvoid P1;`;
      const large = `export const Large = {\n  args: { radius: "xs" },\n};`;
      git("switch", "--quiet", "main");
      commit({
        [storySpec]: `globSync("packages/sample/src/**/*.ts", { cwd: root });`,
        [cardStory]: `import { Card } from "@scratch/core";\nvoid Card;`,
        [otherStory]: `${loadsP1}\n${large}`,
      });
      git("push", "--quiet", "origin", "main");
      git("switch", "--quiet", "work");
      git("merge", "--quiet", "--no-edit", "main");
      const start = git("rev-parse", "HEAD");
      const storySpecOf = async (files: Record<string, string>) => {
        git("reset", "--quiet", "--hard", start);
        commit(files);
        let spec: Check | undefined;
        const { files: ran, execute } = running();
        await related("main", (check) => {
          if (check.id === "story spec") spec = check;
          return execute(check);
        });
        return spec && { ...spec, files: ran["story spec"] };
      };
      const card = { "packages/sample/src/Card.ts": "export const Card = 2;" };
      const entry = "packages/sample/src/index.ts";
      expect(await storySpecOf(card)).toEqual({
        id: "story spec",
        files: [cardStory, storySpec],
        unreachedComponents: parts.toSorted(),
        playedStories: [cardStory],
      });
      expect(
        await storySpecOf({
          [entry]: `${sources[entry]}\nexport { Added } from "#/src/Added.ts";`,
          "packages/sample/src/Added.ts": "export const Added = 1;",
        }),
      ).toEqual({
        id: "story spec",
        files: [storySpec],
        unreachedComponents: parts.concat("Card").toSorted(),
        playedStories: [],
      });
      const gains = { [otherStory]: `${loadsP1}\n${large}\nexport const Small = {};` };
      expect(await storySpecOf({ ...card, ...gains })).toMatchObject({
        files: [cardStory, otherStory, storySpec],
        playedStories: [cardStory, otherStory],
      });
      expect(await storySpecOf({ ...card, [otherStory]: "" })).toEqual({
        id: "story spec",
        files: everyStory,
      });
      expect(await storySpecOf(gains)).toMatchObject({ files: [otherStory, storySpec] });
      expect(
        await storySpecOf({
          [otherStory]: `import { Card, P1 } from "@scratch/core";\nvoid P1;\nexport const both = Card;\n${large}`,
        }),
      ).toMatchObject({ files: [otherStory, storySpec] });
      expect(
        await storySpecOf({
          [otherStory]: `${loadsP1}\n${large.replace("\n};", "\n  render: () => null,\n};")}`,
        }),
      ).toEqual({ id: "story spec", files: everyStory });
      expect(await storySpecOf({ [otherStory]: `${loadsP1}\n${large}\nLarge.args = {};` })).toEqual(
        { id: "story spec", files: everyStory },
      );
      expect(await storySpecOf({ [otherStory]: "" })).toEqual({
        id: "story spec",
        files: everyStory,
      });
      expect(
        await storySpecOf({
          "packages/core/src/part-props.ts": `import type { Shared } from "./shared.ts";\nexport type ElementProps = Shared;`,
          "packages/core/src/shared.ts": "export type Shared = {};",
        }),
      ).toEqual({ id: "story spec", files: everyStory });
    },
  );

  test(
    "a changed story spec runs only with the stories whose records it reads, here and again on Source",
    { tags: ["rule:pull-request-record-repeated"] },
    async () => {
      commit({ [storySpec]: "" });
      const { files, execute } = running();
      expect(await related("main", execute)).toEqual([]);
      expect(files["changed tests"]).toBeUndefined();
      expect(files["story spec"]).toEqual([storySpec]);

      const onSource = running();
      expect(await repeated(recordHere(), onSource.execute)).toEqual([]);
      expect(onSource.files["story spec"]).toEqual([storySpec]);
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
    billing: object = { enabled: true, left: { ciMilli: 60_000 } },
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
  "billing view") echo '${JSON.stringify(billing)}' ;;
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

  function titled(parts: Readonly<Record<string, string>> = {}): readonly string[] {
    const folder = join(scratch, "body");
    rmSync(folder, { recursive: true, force: true });
    mkdirSync(folder);
    const body = { "specification.md": "Text.", "scope.md": "Text.", "verification.md": "Text." };
    for (const [file, text] of Object.entries({ ...body, ...parts }))
      writeFileSync(join(folder, file), text);
    return ["--title", "ci: open one", "--body", folder];
  }
  function summaryOf(parts: readonly string[]): string {
    const file = join(scratch, "summary.md");
    writeFileSync(file, parts.map((part) => `## ${part}\n\nNone.\n`).join("\n"));
    return file;
  }

  const open = () =>
    script("open-checked-pull-request.ts", [...titled(), "--summary", summaryOf(summaryParts)]);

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

  function standInForGh(answer: string): void {
    const file = join(scratch, "bin/gh");
    writeFileSync(file, `#!/bin/sh\n${answer}\n`);
    chmodSync(file, 0o755);
  }

  test(
    "a commit that owes skill receipts and does not ask for them is told so, and goes on",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      const skill = ".agents/skills/verify-card";
      commitOnBase("main", "origin", {
        [`${skill}/SKILL.md`]:
          "| Covered code | Assumes |\n| --- | --- |\n| `packages/sample/src/Card.ts` | One. |\n",
        [`${skill}/checks.ts`]: "",
      });
      git("merge", "--quiet", "main");
      commit(changedCard);
      standInForSrc([{ number: 7, base: "main" }], "pass");
      const checked = () => {
        const run = script("open-checked-pull-request.ts", []);
        expect(run.status).toBe(0);
        return run.said;
      };
      standInForGh(`echo '{"workflow_runs":[]}'`);
      const note = checked();
      expect(note).toContain("owes skill receipts for verify-card");
      expect(note).toContain("with those skills as its skills input");
      standInForGh("exit 1");
      expect(checked()).toContain("Which skill receipts this commit owes is unknown");
      standInForGh("echo '{}'");
      const judge = ["--base", "main", "--head", "HEAD", "--branch", "work"];
      const digest = /receipt at (?<digest>\w+)/.exec(script("check-receipts-fresh.ts", judge).said)
        ?.groups?.digest;
      standInForGh(`case "$*" in
  *event=workflow_dispatch*) echo '{"workflow_runs":[{"id":5,"conclusion":"success"}]}' ;;
  *runs/5/jobs*) echo '{"jobs":[{"id":6,"name":"receipts","conclusion":"success"}]}' ;;
  *jobs/6/logs*) echo '- Skill checks: verify-card ${digest}' ;;
  *) echo '{}' ;;
esac`);
      expect(checked()).not.toContain("skill receipts");
      standInForGh("echo '{}'");
      git("commit", "--quiet", "--allow-empty", "--message", "change\n\nSkill-Checks: run");
      expect(checked()).not.toContain("skill receipts");
    },
  );

  test(
    "a body that GitHub's API turns into plain text is written again through TanStack Source, and a body that stays changed is told",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      standInForSrc([{ number: 9, base: "main" }], "pass");
      const onGithub = join(scratch, "github-body");
      const github = `for each in "$@"; do
  case "$each" in
    body=@*) sed 's/</\\&lt;/g' "\${each#body=@}" > ${onGithub}; exit ;;
    *pulls?state=open*) [ -f ${onGithub} ] && echo '[{"number":7,"base":"main"}]' || echo '[]'; exit ;;
    *pulls/7) cat ${onGithub}; exit ;;
  esac
done
echo '{}'`;
      standInForGh(github);
      const video = '<video src="https://source.example/a.mp4" controls></video>';
      const openOnGithub = () =>
        script("open-checked-pull-request.ts", [
          ...titled({ "scope.md": video }),
          "--summary",
          summaryOf(summaryParts),
          "--on",
          "github",
        ]);
      const src = readFileSync(join(scratch, "bin/src"), "utf8");
      const edits = src.replace(
        "esac",
        `  "pr edit") while [ "$1" != "-F" ]; do shift; done; cp "$2" ${onGithub} ;;\nesac`,
      );
      writeFileSync(join(scratch, "bin/src"), edits);
      expect(openOnGithub()).toMatchObject({ status: 0 });
      expect(readFileSync(onGithub, "utf8")).toContain(video);

      rmSync(onGithub);
      writeFileSync(join(scratch, "bin/src"), src.replace("esac", '  "pr edit") exit 1 ;;\nesac'));
      const run = openOnGithub();
      expect(run.status).toBe(1);
      expect(run.said).toContain("its body on GitHub may not be the one written");
      const again = openOnGithub();
      expect(again.status).toBe(0);
      expect(again.said).toContain("its title and body stay as they are");

      rmSync(onGithub);
      standInForGh(github.replace("s/</\\&lt;/g", "s/$/\\r/"));
      expect(openOnGithub()).toMatchObject({ status: 0 });
    },
  );

  const recordReview = (name: "comment-sicko" | "Thermos") => {
    const read = git("rev-parse", "HEAD");
    write({ [`.git/reviews/${read}/${name}.md`]: `${reviewLines[name]}${read}` });
  };

  test(
    "a change after the last recorded review stops it before any check, and a review of that change lets it through",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      recordReview("comment-sicko");
      recordReview("Thermos");
      const reviewed = git("rev-parse", "HEAD");
      commit({ "notes.md": "later" });
      recordReview("comment-sicko");
      standInForSrc([{ number: 7, base: "main" }], "pass");
      const run = script("open-checked-pull-request.ts", []);
      expect(run.status).toBe(1);
      expect(run.said).toContain(`The Thermos line names ${reviewed.slice(0, 9)}`);
      expect(run.said).toContain("change notes.md");
      expect(run.said).not.toContain("The comment-sicko line");
      expect(log()).toBe("pr list -R\n");
      recordReview("Thermos");
      expect(script("open-checked-pull-request.ts", [])).toMatchObject({ status: 0 });
      expect(log()).toContain("ci run pull-request");
    },
  );

  test(
    "a merge of main into a stacked branch leaves its review current, though the parent lacks that merge",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      git("branch", "parent");
      git("push", "--quiet", "source", "parent");
      commit({ "notes.md": "own" });
      recordReview("Thermos");
      commitOnBase("main", "origin", { "main.md": "main" });
      git("merge", "--quiet", "--message", "merge", "main");
      standInForSrc([{ number: 7, base: "parent" }], "pass");
      git("config", `url.${join(scratch, "source")}.insteadOf`, "https://source.example/@o/r.git");
      const run = script("open-checked-pull-request.ts", []);
      expect(run.said).not.toContain("Thermos line");
      expect(log()).toContain("ci run pull-request");
    },
  );

  test(
    "a remote branch with a commit this clone lacks stops it before any check",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      standInForSrc([{ number: 7, base: "main" }], "pass");
      const remote = join(scratch, "source");
      const theirs = git("commit-tree", "HEAD^{tree}", "-p", "HEAD", "-m", "sync");
      git("push", "--quiet", remote, `${theirs}:refs/heads/work`);
      const run = script("open-checked-pull-request.ts", []);
      expect(run.status).toBe(1);
      expect(run.said).toContain("If work moved on source, fetch it, merge it with git merge -m");
      expect(log()).toBe("pr list -R\n");
      expect(git("ls-remote", remote)).toContain(theirs);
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
        "pr list -R\nci run pull-request\ntranscripts upload --agent\npr create -R\nci runs --workflow\nbilling view --json\nci start pull-request\n",
      );
      expect(git("ls-remote", join(scratch, "source"))).toContain(git("rev-parse", "HEAD"));
      open();
      expect(log().match(/ci run /g)).toHaveLength(1);
    },
  );

  test.for([
    { still: "nothing", more: {}, starts: false },
    { still: "an overage", more: { overageEnabled: true }, starts: true },
    { still: "credits", more: { creditsBalance: 5 }, starts: true },
    {
      still: "free minutes for a public repository",
      more: { publicCi: { usedMilli: 4, freeMilli: 5 } },
      starts: true,
    },
    { still: "an answer without minutes", more: { left: undefined }, starts: true },
  ])(
    "once the paid minutes of Source are spent and $still is left, a run there starts: $starts",
    { tags: ["rule:pull-request-opens-checked"] },
    ({ more, starts }) => {
      commit(changedCard);
      const period = { end: Date.UTC(2027, 0, 24) };
      const spent = {
        enabled: true,
        left: { ciMilli: 0 },
        publicCi: { usedMilli: 5, freeMilli: 5 },
        overageEnabled: false,
        creditsBalance: 0,
        period,
        ...more,
      };
      standInForSrc([{ number: 7, base: "main" }], "pass", [], spent);
      const run = script("open-checked-pull-request.ts", []);
      expect(run.status).toBe(0);
      expect(log().includes("ci start")).toBe(starts);
      expect(run.said.includes("no CI minutes left until 2027-01-24")).toBe(!starts);
    },
  );

  test(
    "a missing summary, or one with a part missing, checks and opens nothing",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      standInForSrc([], "pass");
      const name = "open-checked-pull-request.ts";
      expect(script(name, titled())).toMatchObject({ status: 1 });
      const lacking = script(name, [...titled(), "--summary", summaryOf(["Intent"])]);
      expect(lacking).toMatchObject({ status: 1 });
      expect(lacking.said).toContain("Reasons");
      expect(log()).toBe("");
    },
  );

  test(
    "a body with a part missing or unknown, or with a word left unexplained, checks and opens nothing",
    { tags: ["rule:pull-request-opens-checked"] },
    () => {
      commit(changedCard);
      standInForSrc([], "pass");
      for (const [parts, said] of [
        [{ "scope.md": "" }, "Every body needs scope.md."],
        [{ "notes.md": "Text." }, "notes.md is no part of a body."],
        [{ "why.md": "It reads the store." }, 'The body uses "store"'],
      ] as const) {
        const run = script("open-checked-pull-request.ts", [
          ...titled(parts),
          "--summary",
          summaryOf(summaryParts),
        ]);
        expect(run.status).toBe(1);
        expect(run.said).toContain(said);
      }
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
