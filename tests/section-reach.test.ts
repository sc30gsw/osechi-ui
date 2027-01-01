import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, expect, test } from "vite-plus/test";
import { affectedSectionTests } from "#/scripts/affected-e2e.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";

const app = "apps/web";
const sections = "apps/web/src/sections";
const rice = "apps/web/tests/rice.e2e.ts";
const soup = "apps/web/tests/soup.e2e.ts";
const whole = "apps/web/tests/whole.e2e.ts";
const misnamed = "apps/web/tests/misnamed.e2e.ts";
const byConstant = "apps/web/tests/named-by-constant.e2e.ts";
const testFiles = [misnamed, byConstant, rice, soup, whole];

const barrel = [
  'export { Rice, type RiceProps } from "#/src/Rice.tsx";',
  'export { Soup } from "#/src/Soup.tsx";',
  'export { createTheme } from "#/src/create-theme.ts";',
];

const files: Record<string, string> = {
  "package.json": "{}",
  "AGENTS.md": "",
  "e2e.config.ts": "export {};",
  "apps/web/package.json": JSON.stringify({
    name: "@x/web",
    dependencies: { "@x/lib": "workspace:*" },
  }),
  "apps/web/src/App.tsx":
    'import { createTheme } from "@x/lib";\nimport { ask } from "@x/lib/agent";\nimport "@x/lib/styles.css";\nimport.meta.glob("./sections/*Section.tsx");',
  "apps/web/src/sections/RiceSection.tsx": 'import { Rice, type RiceProps } from "@x/lib";',
  "apps/web/src/sections/SoupSection.tsx":
    'import { Soup } from "@x/lib";\nimport { bowls } from "#/src/sections/soup-setups.ts";',
  "apps/web/src/sections/soup-setups.ts": "export const bowls = 2;",
  "apps/web/tests/rice.e2e.ts":
    'base.extend(showsOnly("../src/sections/RiceSection.tsx"));\nglobSync("tests/support/rows/*.ts", { cwd: repositoryRoot });',
  "tests/support/rows/gone.ts": "export {};",
  "apps/web/tests/soup.e2e.ts": 'base.extend(showsOnly("../src/sections/SoupSection.tsx"));',
  "apps/web/tests/misnamed.e2e.ts": 'base.extend(showsOnly("../src/sections/GoneSection.tsx"));',
  [byConstant]: 'base.extend(showsOnly("../src/sections/RiceSection.tsx", soupSection));',
  "apps/web/tests/whole.e2e.ts": "export {};",
  "packages/lib/package.json": JSON.stringify({
    name: "@x/lib",
    exports: {
      ".": { source: "./src/index.ts", default: "./dist/index.js" },
      "./agent": { source: "./src/agent.ts", default: "./dist/agent.js" },
    },
  }),
  "packages/lib/README.md": "",
  "packages/lib/build.ts":
    'const rules = await built("rules.js");\nconst entry = await read("index.js");',
  "packages/lib/spec/Rice.ts": "export {};",
  "packages/lib/src/index.ts": `${barrel.join("\n")}\n`,
  "packages/lib/src/Rice.tsx": 'import { grain } from "#/src/grain.ts";',
  "packages/lib/src/Soup.tsx": 'import { size } from "#/src/size.ts";',
  "packages/lib/src/grain.ts": 'import { size } from "#/src/size.ts";',
  "packages/lib/src/size.ts": "export const size = 1;",
  "packages/lib/src/agent.ts": 'import { ask } from "#/src/ask.ts";',
  "packages/lib/src/ask.ts": "export const ask = 1;",
  "packages/lib/src/rules.ts": "export const rules = [];",
  "packages/lib/src/create-theme.ts":
    'import type * as Library from "#/src/index.ts";\nimport { tone } from "#/src/tone.ts";',
  "packages/lib/src/tone.ts": "export const tone = 1;",
};

type Edits = Readonly<Record<string, string | undefined>>;

const roots: string[] = [];

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

function write(root: string, contents: Edits): void {
  for (const [path, text] of Object.entries(contents)) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    if (text === undefined) rmSync(file);
    else writeFileSync(file, text);
  }
}

async function keptAfter(edits: Edits): Promise<string[]> {
  const root = mkdtempSync(join(tmpdir(), "section-reach-"));
  roots.push(root);
  write(root, files);
  gitInScratchRepository(root, ["init", "-q"]);
  gitInScratchRepository(root, ["add", "-A"]);
  gitInScratchRepository(root, ["commit", "-qm", "base"]);
  const base = gitInScratchRepository(root, ["rev-parse", "HEAD"]).trim();
  write(root, edits);
  const { exclude } = await affectedSectionTests({ app, sections }).filter(
    testFiles.map((file) => ({ id: file, file, titlePath: [file], tags: [] })),
    {
      projectRoot: root,
      configFile: "e2e.config.ts",
      changes: { base, root, files: Object.keys(edits).sort() },
      signal: new AbortController().signal,
      log: () => {},
      redact: (text: string) => text,
    },
  );
  return testFiles.filter((file) => !(file in exclude));
}

const edited = (...paths: string[]) =>
  Object.fromEntries(paths.map((path) => [path, `${files[path] ?? ""}\n`]));
const withBarrel = (...lines: string[]) => ({
  "packages/lib/src/index.ts": `${lines.join("\n")}\n`,
});
const wholePage = [misnamed, byConstant, whole];

test.for<[what: string, edits: Edits, kept: string[]]>([
  [
    "a new component with its section, its export, its spec and a line in the README",
    {
      ...withBarrel(...barrel, 'export { Bread } from "#/src/Bread.tsx";'),
      ...edited("packages/lib/README.md"),
      "packages/lib/src/Bread.tsx": "export {};",
      "packages/lib/spec/Bread.ts": "export {};",
      "apps/web/src/sections/BreadSection.tsx": 'import { Bread } from "@x/lib";',
    },
    wholePage,
  ],
  [
    "a new component that no section shows",
    {
      ...withBarrel(...barrel, 'export { Bread } from "#/src/Bread.tsx";'),
      "packages/lib/src/Bread.tsx": "export {};",
    },
    wholePage,
  ],
  [
    "a deleted file that one test takes in by a pattern",
    { "tests/support/rows/gone.ts": undefined },
    [rice],
  ],
  [
    "a section",
    edited("apps/web/src/sections/RiceSection.tsx"),
    [misnamed, byConstant, rice, whole],
  ],
  [
    "a file one section imports",
    edited("apps/web/src/sections/soup-setups.ts"),
    [misnamed, byConstant, soup, whole],
  ],
  ["a component", edited("packages/lib/src/Rice.tsx"), [misnamed, byConstant, rice, whole]],
  [
    "a module one component imports",
    edited("packages/lib/src/grain.ts"),
    [misnamed, byConstant, rice, whole],
  ],
  ["a module two components import", edited("packages/lib/src/size.ts"), testFiles],
  ["a module the frame of the page imports", edited("packages/lib/src/tone.ts"), testFiles],
  ["a module behind another entry of the package", edited("packages/lib/src/ask.ts"), testFiles],
  [
    "a module the build of the package reads by name",
    edited("packages/lib/src/rules.ts"),
    testFiles,
  ],
  ["the build of the package", edited("packages/lib/build.ts"), testFiles],
  ["the manifest of the package", edited("packages/lib/package.json"), testFiles],
  ["the frame of the page", edited("apps/web/src/App.tsx"), testFiles],
  ["a stylesheet beside a section", { "apps/web/src/sections/rice.css": "" }, testFiles],
  [
    "an export that names another module",
    withBarrel('export { Rice } from "#/src/Soup.tsx";', ...barrel.slice(1)),
    testFiles,
  ],
  ["an export taken away", withBarrel(...barrel.slice(1)), testFiles],
  ["an export beside a statement of its own", withBarrel(...barrel, "patch();"), testFiles],
  [
    "a component deleted while a section still imports it",
    { "packages/lib/src/Rice.tsx": undefined },
    testFiles,
  ],
  [
    "a file deleted while a section still imports it",
    { "apps/web/src/sections/soup-setups.ts": undefined },
    testFiles,
  ],
  ["one test", edited(rice), [rice]],
  ["a spec and a README", edited("packages/lib/README.md", "packages/lib/spec/Rice.ts"), []],
  ["a document", edited("AGENTS.md"), []],
])(
  "with %s changed, the suite runs the tests whose sections it can reach",
  { tags: ["rule:e2e-run-section-tests"] },
  async ([, edits, kept]) => {
    expect(await keptAfter(edits)).toEqual(kept);
  },
);
