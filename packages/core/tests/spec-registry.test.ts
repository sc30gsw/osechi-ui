import { globSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { expect, test } from "vite-plus/test";
import { describeLook, type FunctionSpec } from "#/spec/format.ts";
import { hookSections, parityGapItems } from "#/spec/gaps.ts";
import { functionSpecs, lookSpecs, type Registered, registry } from "#/spec/registry.ts";
import { componentExports } from "#/tests/built-library.ts";

const slots: readonly Registered[] = Object.values(registry);

test(
  "the registry names the shared foundations, the colours and theme functions, the hooks of hookSections and exactly the components the built library exports",
  { tags: ["rule:components-library-exports"] },
  () => {
    const sections = [
      "foundations",
      "ColorTheme",
      "ThemeFunctions",
      ...hookSections,
      ...componentExports(),
    ];
    expect([
      ...sections
        .filter((section) => !Object.hasOwn(registry, section))
        .map(
          (section) =>
            `${section}: add its row in packages/core/spec/registry/${section}.ts, or a coveredBy row in the module of the section whose spec covers it.`,
        ),
      ...Object.keys(registry)
        .filter((section) => !sections.includes(section))
        .map(
          (section) =>
            `${section}: the built library exports no such component and hookSections lists no such hook; drop its row.`,
        ),
    ]).toEqual([]);
  },
);

function waitedItems(): Set<string> {
  const waited = new Set<string>(
    [
      ...functionSpecs.flatMap(([, spec]) => spec.entries.map(({ status }) => status)),
      ...lookSpecs.flatMap(([, spec]) => spec.map(({ status }) => status)),
    ].flatMap((status) => (status === "holds" ? [] : [status.until])),
  );
  for (const registered of slots) {
    for (const slot of [registered.function, registered.look]) {
      if (typeof slot !== "object") continue;
      for (const item of [slot.writtenBy, slot.completedBy]) {
        if (item !== undefined) waited.add(item);
      }
    }
  }
  return waited;
}

test(
  "every parity-gap item is one that an entry or a slot of the registry waits on",
  { tags: ["rule:registry-packages-core-spec"] },
  () => {
    const waited = waitedItems();

    expect(Object.keys(parityGapItems).filter((item) => !waited.has(item))).toEqual([]);
  },
);

test(
  "every item an entry or a slot waits on is declared by a module of packages/core/spec/gaps",
  { tags: ["rule:registry-packages-core-spec", "rule:spec-collected-per-section"] },
  () => {
    expect(
      [...waitedItems()]
        .filter((item) => !Object.hasOwn(parityGapItems, item))
        .map(
          (item) =>
            `${item}: no module of packages/core/spec/gaps declares it. Add it to the parity items of its section's module there.`,
        ),
    ).toEqual([]);
  },
);

const repositoryRoot = join(import.meta.dirname, "../../..");
const packageRoot = join(import.meta.dirname, "..");
const collectors = ["spec/gaps.ts", "spec/registry.ts", "tests/fixtures.ts"].map((file) =>
  join(packageRoot, file),
);
const augmentation = /declare\s+module\s+["']([^"']+)["']/g;

function augmentedCollector(file: string, specifier: string): string | undefined {
  let path: string;
  if (specifier.startsWith("#/")) {
    const root = file.startsWith(`${packageRoot}/`) ? packageRoot : repositoryRoot;
    path = join(root, specifier.slice(2));
  } else if (specifier.startsWith(".")) {
    path = resolve(dirname(file), specifier);
  } else {
    return undefined;
  }
  return [path, `${path}.ts`, path.replace(/\.js$/, ".ts")].find((candidate) =>
    collectors.includes(candidate),
  );
}

function collectorAugmentations(): { readonly file: string; readonly collector: string }[] {
  const files = globSync("**/*.{ts,tsx,mts,cts}", {
    cwd: repositoryRoot,
    exclude: (path) => /(^|\/)(node_modules|dist|\.git)$/.test(path),
  }).map((file) => join(repositoryRoot, file));
  return files.flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(augmentation)].flatMap(([, specifier = ""]) => {
      const collector = augmentedCollector(file, specifier);
      return collector === undefined ? [] : [{ file, collector }];
    }),
  );
}

test(
  "every declare module of the gap items, the registry or the fixtures, by a #/ or relative specifier that names the collector's file, with .ts, with no extension or with .js for .ts, sits in a module that the collector's glob takes",
  { tags: ["rule:registry-packages-core-spec", "rule:spec-collected-per-section"] },
  () => {
    const augmentations = collectorAugmentations();

    expect(new Set(augmentations.map(({ collector }) => collector))).toEqual(new Set(collectors));
    expect(
      augmentations
        .filter(({ file, collector }) => {
          const folder = collector.slice(0, -".ts".length);
          return dirname(file) !== folder || !/\/[^/.]+\.ts$/.test(file);
        })
        .map(
          ({ file, collector }) =>
            `${relative(repositoryRoot, file)}: augment ${relative(repositoryRoot, collector)} only from a module directly in ${relative(repositoryRoot, collector.slice(0, -".ts".length))}, which its glob collects.`,
        ),
    ).toEqual([]);
  },
);

function uncovered(name: string, spec: FunctionSpec): string[] {
  const { props, parts, variables, exports } = spec.reference;
  const named = new Set(
    spec.entries.flatMap(({ about }) =>
      about === "every part" ? parts.map((part) => `part ${part}`) : [about],
    ),
  );
  return [
    ...props.map((prop) => `prop ${prop}`),
    ...parts.map((part) => `part ${part}`),
    ...variables.map((variable) => `variable ${variable}`),
    ...exports.map((name) => `export ${name}`),
  ]
    .filter((listed) => !named.has(listed))
    .map((listed) => `${name}: no entry promises its ${listed}.`);
}

test("every prop, part, variable and export a written function spec lists has an entry that promises it", () => {
  expect(functionSpecs.flatMap(([name, spec]) => uncovered(name, spec))).toEqual([]);
});

function repeated(section: string, names: readonly string[]): string[] {
  return names
    .filter((name, at) => names.indexOf(name) !== at)
    .map((name) => `${section}: two entries are named "${name}".`);
}

test("no two entries of a document share a test name", () => {
  expect([
    ...functionSpecs.flatMap(([section, spec]) =>
      repeated(
        `function ${section}`,
        spec.entries.map(({ says }) => says),
      ),
    ),
    ...lookSpecs.flatMap(([section, spec]) => repeated(`look ${section}`, spec.map(describeLook))),
  ]).toEqual([]);
});

test("no two entries share an id, and each id an entry carries begins with its section", () => {
  const ids = functionSpecs.flatMap(([section, spec]) =>
    spec.entries.flatMap(({ id }) => (id === undefined ? [] : [[section, id] as const])),
  );
  expect([
    ...repeated(
      "function ids",
      ids.map(([, id]) => id),
    ),
    ...ids
      .filter(([section, id]) => !id.startsWith(`${section}.`))
      .map(
        ([section, id]) => `${id}: an entry of ${section} carries it; begin it with "${section}."`,
      ),
  ]).toEqual([]);
});

function withoutId(section: string, entries: FunctionSpec["entries"]): string[] {
  if (entries.every(({ id }) => id === undefined)) return [];
  return entries
    .filter(({ id }) => id === undefined)
    .map(({ says }) => `${section}: give the entry "${says}" an id, as its other entries have.`);
}

test(
  "a function spec that gives one entry an id gives every entry one",
  { tags: ["rule:registry-packages-core-spec"] },
  () => {
    expect(functionSpecs.flatMap(([section, spec]) => withoutId(section, spec.entries))).toEqual(
      [],
    );
  },
);

type CoverageRow = { readonly function?: unknown; readonly coveredBy?: string };

function invalidCoveredBy(entries: Readonly<Record<string, CoverageRow>>): string[] {
  return Object.entries(entries).flatMap(([section, registered]) => {
    const target = registered.coveredBy;
    if (target === undefined) return [];
    if (target === section) {
      return [`${section}: coveredBy names itself.`];
    }
    const owner = entries[target];
    if (owner?.function === undefined) {
      return [`${section}: coveredBy "${target}" does not own a function spec.`];
    }
    return [];
  });
}

test("every coveredBy row names another section that owns a function spec", () => {
  expect(invalidCoveredBy(registry)).toEqual([]);
});

test("the coveredBy check refuses a self-reference, a cycle and a chain through another coveredBy", () => {
  expect(invalidCoveredBy({ Alpha: { coveredBy: "Alpha" } })).toEqual([
    "Alpha: coveredBy names itself.",
  ]);
  expect(
    invalidCoveredBy({
      Alpha: { coveredBy: "Beta" },
      Beta: { coveredBy: "Alpha" },
    }),
  ).toEqual([
    'Alpha: coveredBy "Beta" does not own a function spec.',
    'Beta: coveredBy "Alpha" does not own a function spec.',
  ]);
  expect(
    invalidCoveredBy({
      Alpha: { function: {} },
      Beta: { coveredBy: "Alpha" },
      Gamma: { coveredBy: "Beta" },
    }),
  ).toEqual(['Gamma: coveredBy "Beta" does not own a function spec.']);
});
