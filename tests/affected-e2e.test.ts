import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { TestFilter } from "e2e";
import { afterAll, expect, test } from "vite-plus/test";
import e2eConfig from "#/e2e.config.ts";
import agentsE2eConfig from "#/e2e.agents.config.ts";
import devE2eConfig from "#/e2e.dev.config.ts";
import storybookE2eConfig from "#/e2e.storybook.config.ts";
import stylexE2eConfig from "#/e2e.stylex.config.ts";
import { affectedTests } from "#/scripts/affected-e2e.ts";
import { e2eFilesOf } from "#/tests/support/e2e-files.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const manifest = (name: string, workspaceDependencies: readonly string[] = []) =>
  JSON.stringify({
    name,
    dependencies: Object.fromEntries(workspaceDependencies.map((each) => [each, "workspace:*"])),
  });

const files: Record<string, string> = {
  "package.json": "{}",
  "pnpm-lock.yaml": "",
  "AGENTS.md": "",
  "e2e.config.ts": 'import "./scripts/config-helper.ts";',
  "scripts/config-helper.ts": "export {};",
  "scripts/shared.ts": "export {};",
  "scripts/unrelated.ts": "export {};",
  "apps/web/package.json": manifest("@x/web", ["@x/lib"]),
  "apps/web/src/main.ts": 'import "../../../scripts/shared.ts";',
  "apps/web/.storybook/main.ts": 'import "../../../scripts/hidden-import.ts";',
  "apps/web/tests/a.e2e.ts": 'import "./support/helper.ts";',
  "apps/web/tests/b.e2e.ts": "export {};",
  "apps/web/tests/d.e2e.ts":
    'const model = "models/Spec.tla";\nconst support = join(root, "tests/support/spawned.ts");',
  "apps/web/tests/e.e2e.ts":
    'readFileSync(join(root, listFile));\nconst listFile = "data/list.json";',
  "apps/web/tests/g.e2e.ts":
    'import "./support/by-literal.ts";\nimport "./support/shared.ts";\nimport "./support/globs.ts";',
  "apps/web/tests/support/by-literal.ts": 'const runner = "tests/support/runner.ts";',
  "apps/web/tests/support/globs.ts":
    'globSync("tests/support/rows/*.ts", { cwd: repositoryRoot });\nimport.meta.glob("./globbed/*.ts");',
  "apps/web/tests/support/globbed/one.ts": "export {};",
  "tests/support/rows/one.ts": "export {};",
  "tests/support/runner.ts": 'import "../../apps/web/tests/support/shared.ts";',
  "apps/web/tests/support/shared.ts": 'const model = "shared-models/Shared.tla";',
  "shared-models/Shared.tla": "",
  "models/Spec.tla": "",
  "models/Base.tla": "",
  "models/Spec.cfg": "",
  "unrelated/Other.tla": "",
  "tests/support/spawned.ts": "export {};",
  "data/list.json": "{}",
  "apps/web/tests/c.e2e.ts": 'import "./support/helper.ts";\nimport "./support/other.ts";',
  "apps/web/tests/support/helper.ts": "export {};",
  "apps/web/tests/support/other.ts": "export {};",
  "apps/other/package.json": manifest("@x/other"),
  "apps/other/src/main.ts": "export {};",
  "packages/lib/package.json": manifest("@x/lib", ["@x/deep"]),
  "packages/lib/src/index.ts": "export {};",
  "packages/lib/tests/lib.test.ts": "export {};",
  "packages/deep/package.json": manifest("@x/deep"),
  "packages/deep/src/index.ts": "export {};",
  "packages/unrelated/package.json": manifest("@x/unrelated"),
  "packages/unrelated/src/index.ts": "export {};",
  "scripts/hidden-import.ts": "export {};",
};

const roots: string[] = [];

function projectOf(contents: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "affected-e2e-"));
  roots.push(root);
  for (const [path, text] of Object.entries(contents)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

const testFiles = ["a", "b", "c", "d", "e", "g"].map((name) => `apps/web/tests/${name}.e2e.ts`);

function candidatesOf(paths: readonly string[], setupFile?: string) {
  return paths.map((file) => ({
    id: file,
    file,
    titlePath: [file],
    tags: [],
    ...(setupFile === undefined ? {} : { setupFile }),
  }));
}

function contextOf(root: string, changed: readonly string[], configFile: string | undefined) {
  return {
    projectRoot: root,
    configFile,
    changes: { base: "base", root, files: changed },
    signal: new AbortController().signal,
    log: () => {},
    redact: (text: string) => text,
  };
}

async function keptBy(
  filter: TestFilter,
  root: string,
  changed: readonly string[],
): Promise<string[]> {
  const { exclude } = await filter.filter(
    candidatesOf(testFiles),
    contextOf(root, changed, "e2e.config.ts"),
  );
  return testFiles.filter((file) => !(file in exclude));
}

const webSuite = affectedTests({ apps: ["apps/web"] });

test.for<[what: string, changed: string[], kept: string[]]>([
  ["a source file of the app", ["apps/web/src/main.ts"], testFiles],
  ["a file in a dot folder of the app", ["apps/web/.storybook/main.ts"], testFiles],
  ["a file the app's source imports from outside it", ["scripts/shared.ts"], testFiles],
  [
    "a file a dot folder of the app imports from outside it",
    ["scripts/hidden-import.ts"],
    testFiles,
  ],
  ["a source file of a package the app depends on", ["packages/lib/src/index.ts"], testFiles],
  ["a source file of a package that package depends on", ["packages/deep/src/index.ts"], testFiles],
  ["the manifest of the app", ["apps/web/package.json"], testFiles],
  ["a file the config imports", ["scripts/config-helper.ts"], testFiles],
  ["the config", ["e2e.config.ts"], testFiles],
  ["the lockfile", ["pnpm-lock.yaml"], testFiles],
  ["the root manifest", ["package.json"], testFiles],
  ["the workflow that runs the suite", [".github/workflows/ci.yml"], testFiles],
  ["the workflow that runs the suite on TanStack Source", [".source/workflows/ci.ts"], testFiles],
  ["a file the app no longer has", ["apps/web/src/deleted.ts"], testFiles],
  [
    "a support file two tests import",
    ["apps/web/tests/support/helper.ts"],
    [testFiles[0], testFiles[2]],
  ],
  ["a support file one test imports", ["apps/web/tests/support/other.ts"], [testFiles[2]]],
  ["a model file a test names by its path", ["models/Spec.tla"], [testFiles[3]]],
  ["a script a test spawns by its path", ["tests/support/spawned.ts"], [testFiles[3]]],
  ["a data file a test reads by its path", ["data/list.json"], [testFiles[4]]],
  ["a file a model names only by its folder", ["models/Base.tla"], [testFiles[3]]],
  ["the constants of a model a test names", ["models/Spec.cfg"], [testFiles[3]]],
  [
    "a model a test reaches by an import after it reached the importer by a path",
    ["shared-models/Shared.tla"],
    [testFiles[5]],
  ],
  ["a file a test takes in by a pattern", ["tests/support/rows/one.ts"], [testFiles[5]]],
  [
    "a file a test takes in by a pattern of the bundler",
    ["apps/web/tests/support/globbed/one.ts"],
    [testFiles[5]],
  ],
  ["a deleted file a test took in by a pattern", ["tests/support/rows/gone.ts"], [testFiles[5]]],
  [
    "a deleted file a test took in by a pattern of the bundler",
    ["apps/web/tests/support/globbed/gone.ts"],
    [testFiles[5]],
  ],
  ["a model file no test names", ["unrelated/Other.tla"], []],
  ["one test", ["apps/web/tests/b.e2e.ts"], [testFiles[1]]],
  ["a Vitest test of a package the app depends on", ["packages/lib/tests/lib.test.ts"], []],
  ["a package no app depends on", ["packages/unrelated/src/index.ts"], []],
  ["another app", ["apps/other/src/main.ts"], []],
  ["a script nothing the suite reads imports", ["scripts/unrelated.ts"], []],
  ["a document", ["AGENTS.md"], []],
])(
  "with %s changed, the suite runs the tests it can affect",
  { tags: ["rule:e2e-run-affected-tests"] },
  async ([, changed, kept]) => {
    expect(await keptBy(webSuite, projectOf(files), changed)).toEqual(kept);
  },
);

test(
  "with an unaffecting file and an affecting one changed, the affecting one decides",
  { tags: ["rule:e2e-run-affected-tests"] },
  async () => {
    expect(
      await keptBy(webSuite, projectOf(files), ["AGENTS.md", "apps/web/tests/support/other.ts"]),
    ).toEqual([testFiles[2]]);
  },
);

test(
  "a test whose setup test imports the changed file runs",
  { tags: ["rule:e2e-run-affected-tests"] },
  async () => {
    const root = projectOf(files);
    const { exclude } = await webSuite.filter(
      candidatesOf([testFiles[1]], testFiles[2]),
      contextOf(root, ["apps/web/tests/support/other.ts"], "e2e.config.ts"),
    );

    expect(exclude).toEqual({});
  },
);

test(
  "a config that is not a file of the repository leaves nothing out",
  { tags: ["rule:e2e-run-affected-tests"] },
  async () => {
    const root = projectOf(files);
    const { exclude } = await webSuite.filter(
      candidatesOf([testFiles[0]]),
      contextOf(root, ["AGENTS.md"], undefined),
    );

    expect(exclude).toEqual({});
  },
);

test("an excluded test says why", { tags: ["rule:e2e-run-affected-tests"] }, async () => {
  const root = projectOf(files);
  const { exclude } = await webSuite.filter(
    candidatesOf([testFiles[0]]),
    contextOf(root, ["AGENTS.md", "scripts/unrelated.ts"], "e2e.config.ts"),
  );

  expect(exclude).toEqual({
    [testFiles[0]]: "none of the 2 changed files is in the app or in what this test imports",
  });
});

const suites = [
  { configFile: "e2e.config.ts", config: e2eConfig, app: "apps/playground" },
  { configFile: "e2e.dev.config.ts", config: devE2eConfig, app: "apps/playground" },
  { configFile: "e2e.agents.config.ts", config: agentsE2eConfig, app: "apps/playground" },
  { configFile: "e2e.storybook.config.ts", config: storybookE2eConfig, app: "apps/storybook" },
  { configFile: "e2e.stylex.config.ts", config: stylexE2eConfig, app: "apps/stylex-consumer" },
];

test.for(suites)(
  "$configFile runs every test when its app changes and none when only a document does",
  { tags: ["rule:e2e-run-affected-tests"] },
  async ({ configFile, config, app }) => {
    const [filter, ...others] = config.filters;
    const paths = e2eFilesOf(config.tests);
    const run = (changed: string[]) =>
      filter.filter(candidatesOf(paths), contextOf(repositoryRoot, changed, configFile));

    expect(others).toEqual([]);
    expect(paths.length).toBeGreaterThan(0);
    expect((await run([`${app}/src/anything.ts`])).exclude).toEqual({});
    expect(Object.keys((await run(["AGENTS.md"])).exclude).toSorted()).toEqual(paths.toSorted());
  },
);
