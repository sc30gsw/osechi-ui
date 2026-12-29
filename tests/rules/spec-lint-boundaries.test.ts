import { spawnSync } from "node:child_process";
import { globSync, readFileSync, symlinkSync } from "node:fs";
import { join, matchesGlob } from "node:path";
import { beforeAll, expect, test } from "vite-plus/test";
import { kernelModules } from "#/scripts/formal-verification.ts";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";
import config from "#/vite.config.ts";

type Planted = {
  readonly name: string;
  readonly from: string;
  readonly types?: true;
  readonly pins: string;
  readonly refused: boolean;
};

type Boundary = {
  readonly boundary: string;
  readonly file: string;
  readonly plants: readonly Planted[];
};

const restrictedImport = "no-restricted-imports";
const theProgramOpener = "packages/core/tests/built-library.ts";
const rootRule = "root";
const programs = "a program opened outside the modules that may";
const theRunner = "the spec runner";
const theComparison = "the runner's comparison";
const aBrowserModule = "a browser module";
const aSourceValue = "a value of packages/core/src";
const aSourceType = "a type of packages/core/src";
const theReference = "the reference's literal values";

function openProgramPlants(refused: boolean): Planted[] {
  return [
    { name: "openProgram", from: "#/scripts/syntax.ts", pins: programs, refused },
    { name: "openProgram", from: "../../scripts/syntax.ts", pins: programs, refused },
  ];
}

function runnerPlants(refused: boolean): Planted[] {
  return [
    { name: "mount", from: "#/spec/runner.ts", pins: theRunner, refused },
    { name: "mount", from: "../spec/runner.ts", pins: theRunner, refused },
    { name: "mount", from: "./runner.ts", pins: theRunner, refused },
    { name: "mount", from: "../runner.ts", pins: theRunner, refused },
  ];
}

function comparisonPlants(refused: boolean): Planted[] {
  return [
    { name: "sameColour", from: "#/spec/computed.ts", pins: theComparison, refused },
    { name: "sameColour", from: "../spec/computed.ts", pins: theComparison, refused },
    { name: "sameColour", from: "./computed.ts", pins: theComparison, refused },
    { name: "sameColour", from: "../computed.ts", pins: theComparison, refused },
  ];
}

function referencePlants(refused: boolean): Planted[] {
  return [
    { name: "accent", from: "#/spec/look/reference.ts", pins: theReference, refused },
    { name: "accent", from: "../spec/look/reference.ts", pins: theReference, refused },
    { name: "accent", from: "./look/reference.ts", pins: theReference, refused },
  ];
}

const sourcePlants: Planted[] = [
  { name: "Button", from: "#/src/Button.tsx", pins: aSourceValue, refused: true },
  { name: "Button", from: "../src/Button.tsx", pins: aSourceValue, refused: true },
  { name: "Button", from: "../../src/Button.tsx", pins: aSourceValue, refused: true },
  { name: "Button", from: "../../core/src/Button.tsx", pins: aSourceValue, refused: true },
  {
    name: "ButtonProps",
    from: "../src/Button.tsx",
    types: true,
    pins: aSourceType,
    refused: false,
  },
];

const sectionModulePlants: Planted[] = [
  { name: "accent", from: "#/spec/look/reference.ts", pins: theReference, refused: true },
  { name: "accent", from: "../look/reference.ts", pins: theReference, refused: true },
  { name: "createSignal", from: "solid-js", pins: aBrowserModule, refused: true },
  { name: "Button", from: "#/src/Button.tsx", pins: aSourceValue, refused: true },
  { name: "Button", from: "../../src/Button.tsx", pins: aSourceValue, refused: true },
];

const boundaries: readonly Boundary[] = [
  {
    boundary: rootRule,
    file: "apps/playground/tests/probe.ts",
    plants: openProgramPlants(true),
  },
  {
    boundary: "app-source",
    file: "apps/playground/src/probe.ts",
    plants: [
      ...openProgramPlants(true),
      {
        name: "Button",
        from: "../../../packages/core/src/Button.tsx",
        pins: "a library's source",
        refused: true,
      },
      {
        name: "Button",
        from: "../../../packages/core/src",
        pins: "a library's source folder",
        refused: true,
      },
      {
        name: "Button",
        from: "../../../packages/core/dist/index.js",
        pins: "a library's build",
        refused: true,
      },
      { name: "Button", from: "@osechi/core", pins: "a library by its name", refused: false },
      {
        name: "cases",
        from: "../../../packages/primitives/fixtures/server-cases",
        pins: "a library's fixtures",
        refused: false,
      },
    ],
  },
  {
    boundary: "data-grid",
    file: "packages/data-grid/src/probe.ts",
    plants: [
      ...openProgramPlants(true),
      ...["aggregationFns", "filterFns", "sortFns", "stockFeatures"].map((name) => ({
        name,
        from: "@tanstack/table-core",
        pins: "every feature or function of the table",
        refused: true,
      })),
      {
        name: "rowSelectionFeature",
        from: "@tanstack/table-core",
        pins: "one feature of the table",
        refused: false,
      },
    ],
  },
  {
    boundary: "packages-core",
    file: "packages/core/tests/probe.ts",
    plants: [...openProgramPlants(true), ...runnerPlants(true), ...comparisonPlants(true)],
  },
  {
    boundary: "function-spec-document",
    file: "packages/core/spec/Button.ts",
    plants: [
      ...referencePlants(true),
      ...openProgramPlants(true),
      {
        name: "fixture",
        from: "#/spec/fixtures.ts",
        pins: "a module a document may import",
        refused: false,
      },
      {
        name: "fixture",
        from: "../spec/fixtures.ts",
        pins: "that module in the other spelling",
        refused: true,
      },
      {
        name: "expect",
        from: "vite-plus/test",
        pins: "a name a document may take from the runner",
        refused: false,
      },
      {
        name: "describe",
        from: "vite-plus/test",
        pins: "a name no document may take from the runner",
        refused: true,
      },
      ...runnerPlants(true),
    ],
  },
  {
    boundary: "look-spec-document",
    file: "packages/core/spec/look/Button.ts",
    plants: [
      ...openProgramPlants(true),
      { name: "accent", from: "#/spec/look/reference.ts", pins: theReference, refused: false },
      { name: "mount", from: "#/spec/runner.ts", pins: theRunner, refused: true },
      { name: "mount", from: "../runner.ts", pins: theRunner, refused: true },
    ],
  },
  {
    boundary: "spec-node-module",
    file: "packages/core/spec/shared.ts",
    plants: [
      ...openProgramPlants(true),
      ...runnerPlants(true),
      ...comparisonPlants(true),
      { name: "specCommands", from: "#/spec/commands.ts", pins: aBrowserModule, refused: true },
      { name: "specCommands", from: "../spec/commands.ts", pins: aBrowserModule, refused: true },
      { name: "specCommands", from: "./commands.ts", pins: aBrowserModule, refused: true },
      { name: "specCommands", from: "../commands.ts", pins: aBrowserModule, refused: true },
      ...referencePlants(true),
      ...sourcePlants,
    ],
  },
  {
    boundary: "spec-node-registry-module",
    file: "packages/core/spec/registry/Button.ts",
    plants: sectionModulePlants,
  },
  {
    boundary: "spec-node-gaps-module",
    file: "packages/core/spec/gaps/Button.ts",
    plants: sectionModulePlants,
  },
  {
    boundary: "spec-node-commands",
    file: "packages/core/spec/commands.ts",
    plants: [
      ...openProgramPlants(true),
      { name: "render", from: "@solidjs/web", pins: aBrowserModule, refused: true },
      ...referencePlants(true),
      ...sourcePlants,
    ],
  },
  {
    boundary: "spec-node-reference",
    file: "packages/core/spec/look/reference.ts",
    plants: [
      ...openProgramPlants(true),
      { name: "render", from: "@solidjs/web", pins: aBrowserModule, refused: true },
      { name: "mount", from: "#/spec/runner.ts", pins: theRunner, refused: true },
      ...sourcePlants,
    ],
  },
  ...["button-family", "inline-card"].map((module) => ({
    boundary: "spec-node-shared-look",
    file: `packages/core/spec/look/${module}.ts`,
    plants: [
      ...openProgramPlants(true),
      { name: "accent", from: "#/spec/look/reference.ts", pins: theReference, refused: false },
      { name: "looks", from: "#/spec/fixtures.ts", pins: "the fixtures", refused: false },
      { name: "render", from: "@solidjs/web", pins: aBrowserModule, refused: true },
      { name: "specCommands", from: "#/spec/commands.ts", pins: aBrowserModule, refused: true },
      { name: "mount", from: "#/spec/runner.ts", pins: theRunner, refused: true },
      { name: "mount", from: "../runner.ts", pins: theRunner, refused: true },
      ...sourcePlants,
    ],
  })),
  {
    boundary: "spec-runner-module",
    file: "packages/core/spec/runner.ts",
    plants: [...openProgramPlants(true), ...sourcePlants],
  },
  {
    boundary: "spec-runner-importer",
    file: "packages/core/tests/component-spec.browser.test.ts",
    plants: [
      ...openProgramPlants(true),
      { name: "mount", from: "../spec/runner.ts", pins: theRunner, refused: false },
      { name: "mount", from: "./runner.ts", pins: theRunner, refused: false },
      { name: "mount", from: "../runner.ts", pins: theRunner, refused: false },
    ],
  },
  {
    boundary: "workspace-program-opener",
    file: "scripts/probe.ts",
    plants: openProgramPlants(false),
  },
  {
    boundary: "core-program-opener",
    file: theProgramOpener,
    plants: [...openProgramPlants(false), ...runnerPlants(true), ...comparisonPlants(true)],
  },
];

type Override = { files?: string | readonly string[]; rules?: Record<string, unknown> };
type Options = { patterns?: unknown[] };

function filesOf(override: Override): string[] {
  return [override.files ?? []].flat();
}

function optionsOf(rule: unknown): Options | undefined {
  const [, options]: unknown[] = Array.isArray(rule) ? rule : [];
  return typeof options === "object" && options !== null ? (options as Options) : undefined;
}

const overrides = (config.lint?.overrides ?? []) as Override[];
const restricting = overrides.filter(
  ({ rules }) => optionsOf(rules?.[restrictedImport]) !== undefined,
);
const rootOptions = optionsOf(config.lint?.rules?.[restrictedImport]);

function effectiveOverride(file: string): Override | undefined {
  return restricting.findLast((override) =>
    filesOf(override).some((pattern) => matchesGlob(file, pattern)),
  );
}

function sourceOf(plants: readonly Planted[]): string {
  return `${plants
    .map(
      ({ name, from, types }, index) =>
        `import ${types === true ? "type " : ""}{ ${name} as probe${index} } from "${from}";`,
    )
    .join("\n")}\n`;
}

const kernel = kernelModules[0];
const impureReads = [
  { read: "document.title", code: "eslint(no-undef)" },
  { read: "setTimeout(String)", code: "eslint(no-undef)" },
  { read: "Date.now()", code: "eslint(no-restricted-globals)" },
  { read: "globalThis.document", code: "eslint(no-restricted-globals)" },
  { read: "Math.random()", code: "eslint(no-restricted-properties)" },
] as const;
const pureReads = ["Math.max(1, 2)", "new Map<string, HTMLElement>()"];

const planted = boundaries.map(({ boundary, file, plants }) => ({
  boundary,
  file,
  cases: plants.map((plant, index) => ({ ...plant, line: index + 1 })),
}));

type Diagnostic = {
  readonly code: string;
  readonly help?: string;
  readonly filename: string;
  readonly labels?: readonly { readonly span: { readonly line: number } }[];
};

function reportOn(cwd: string, files: readonly string[]): Diagnostic[] {
  const run = spawnSync(installedVp, ["lint", "-f", "json", ...files], {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: withoutTestRunnerVariables(),
  });
  if (run.error) throw run.error;
  const printed = run.stdout ?? "";
  let read: { diagnostics?: Diagnostic[] };
  try {
    read = JSON.parse(printed) as { diagnostics?: Diagnostic[] };
  } catch {
    throw new Error(`vp lint printed no readable report: ${printed}${run.stderr ?? ""}`);
  }
  return read.diagnostics ?? [];
}

async function reportOnProbes(): Promise<Diagnostic[]> {
  const tree: Record<string, string> = {
    "package.json": JSON.stringify({ name: "lint-boundary-probes", type: "module" }),
    "vite.config.ts": `export default { lint: ${JSON.stringify(config.lint)} };\n`,
    ...Object.fromEntries(planted.map(({ file, cases }) => [file, sourceOf(cases)])),
    [kernel]: [...impureReads.map(({ read }) => read), ...pureReads]
      .map((read, index) => `export const read${index} = () => ${read};\n`)
      .join(""),
  };
  return inTemporaryTree(tree, (root) => {
    symlinkSync(join(repositoryRoot, "node_modules"), join(root, "node_modules"));
    return reportOn(root, [...planted.map(({ file }) => file), kernel]);
  });
}

let reported: readonly Diagnostic[] = [];

beforeAll(async () => {
  reported = await reportOnProbes();
});

function helpsAt(file: string, line: number): string[] {
  return reported
    .filter((diagnostic) => diagnostic.code === `eslint(${restrictedImport})`)
    .filter(({ filename, labels }) => filename === file && labels?.[0]?.span.line === line)
    .map(({ help }) => help ?? "")
    .sort();
}

test("the lint run read every probe, so a boundary with no diagnostic refused nothing instead of never being read", () => {
  expect([...new Set(reported.map(({ filename }) => filename))].sort()).toEqual(
    [...planted.map(({ file }) => file), kernel].sort(),
  );
});

test(
  "a formal kernel reads no clock, chance, page or timer in its own text, which leaves out the helpers it calls, and keeps the language's own objects",
  { tags: ["rule:tla-model-specification"] },
  () => {
    expect(
      reported
        .filter(({ filename }) => filename === kernel)
        .map(({ code, labels }) => ({ code, line: labels?.[0]?.span.line }))
        .toSorted((one, other) => Number(one.line) - Number(other.line)),
    ).toEqual(impureReads.map(({ code }, index) => ({ code, line: index + 1 })));
  },
);

test("every override that restricts imports is reached by at least one real-path probe, and the root probe matches none", () => {
  expect(restricting.length).toBeGreaterThan(1);
  const rootProbe = planted.find(({ boundary }) => boundary === rootRule);
  expect(rootProbe).toBeDefined();
  if (rootProbe !== undefined) {
    expect(effectiveOverride(rootProbe.file)).toBeUndefined();
  }

  const reached = new Set(
    planted
      .filter(({ boundary }) => boundary !== rootRule)
      .map(({ file }) => effectiveOverride(file)),
  );
  for (const override of restricting) {
    expect(reached.has(override), `override for ${filesOf(override).join(", ")}`).toBe(true);
  }
  expect(effectiveOverride("packages/core/spec/look/reference.ts")).toBe(
    effectiveOverride("packages/core/spec/shared.ts"),
  );
});

test(
  "only the program openers' overrides drop the patterns the root rule restricts",
  { tags: ["rule:rules-project-runs-test"] },
  () => {
    const rootPatterns = rootOptions?.patterns ?? [];

    expect(rootPatterns).toHaveLength(1);
    expect(
      restricting
        .filter(
          ({ rules }) =>
            !(optionsOf(rules?.[restrictedImport])?.patterns ?? []).includes(rootPatterns[0]),
        )
        .flatMap(filesOf)
        .sort(),
    ).toEqual([
      "packages/core/tests/built-library.ts",
      "scripts/**",
      "tests/rules/**",
      "tests/support/**",
    ]);
  },
);

const functionSuites = [
  "shared",
  "system-props",
  "input-members",
  "calendar-lists",
  "calendar-pages",
  "picker-input-members",
  "picker-members",
  "field-members",
  "button-members",
  "inline-icon-members",
  "inline-group-members",
  "inline-toggle-members",
  "inline-control-members",
  "inline-control-readings",
  "inline-field-members",
  "checkbox-readings",
  "checkbox-card-members",
  "checkbox-group-members",
  "checkbox-indicator-members",
  "switch-readings",
  "radio-readings",
  "radio-card-members",
  "radio-group-members",
  "radio-indicator-members",
  "modal-reference",
  "modal-members",
  "modal-actions",
  "modal-behaviour",
  "modal-stack-behaviour",
  "dropzone-reference",
  "dropzone-members",
  "dropzone-actions",
  "dropzone-files",
  "dropzone-drags",
].map((module) => `packages/core/spec/${module}.ts`);

const token = /--osechi-[\w-]+/g;

function tokensNamedIn(files: readonly string[]): string[] {
  return files.flatMap((file) =>
    [...readFileSync(join(repositoryRoot, file), "utf8").matchAll(token)].map(
      ([named]) =>
        `${file} names ${named}. Compare the value in the look spec under packages/core/spec/look.`,
    ),
  );
}

test(
  "no function spec document or shared suite names a --osechi-* token, so no function entry compares a computed value with one",
  { tags: ["rule:function-spec-shared-foundations"] },
  () => {
    const functionOverride = effectiveOverride("packages/core/spec/Button.ts");
    expect(functionOverride).toBeDefined();
    const documents = functionOverride === undefined ? [] : filesOf(functionOverride);
    const files = globSync([...documents, ...functionSuites], { cwd: repositoryRoot });

    expect(files).toContain("packages/core/spec/Button.ts");
    for (const suite of functionSuites) {
      expect(files).toContain(suite);
      expect(effectiveOverride(suite)).toBe(
        effectiveOverride("packages/core/spec/look/reference.ts"),
      );
    }
    expect(tokensNamedIn(files)).toEqual([]);
  },
);

const cases = planted.flatMap(({ boundary, file, cases: plants }) =>
  plants.map(({ from, line, pins, refused }) => ({ boundary, file, from, line, pins, refused })),
);

test.each(cases)(
  "in $boundary, $from is $pins and refused is $refused",
  ({ file, line, refused }) => {
    expect(helpsAt(file, line).length > 0).toBe(refused);
  },
);

const spellings = planted.flatMap(({ boundary, file, cases: plants }) =>
  [...new Set(plants.map(({ pins }) => pins))].map((pins) => ({
    boundary,
    file,
    pins,
    lines: plants.filter((plant) => plant.pins === pins).map(({ line }) => line),
  })),
);

test.each(spellings)(
  "in $boundary, every spelling of $pins is refused the same way",
  ({ file, lines }) => {
    const helps = lines.map((line) => helpsAt(file, line));

    expect(helps).toEqual(helps.map(() => helps[0]));
  },
);
