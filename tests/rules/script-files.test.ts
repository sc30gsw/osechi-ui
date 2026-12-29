import { mkdirSync, readFileSync, realpathSync, symlinkSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, expect, test } from "vite-plus/test";
import {
  declarationsOf,
  descendants,
  fileOf,
  findAncestor,
  firstLine,
  isFileOfPackage,
  isPackageFile,
  isTypeOnlyImport,
  isValueReference,
  memberRead,
  moduleSpecifierOf,
  nameOf,
  openProgram,
  type Program,
  propertyDeclarations,
  stringsIn,
  ts,
  virtualFile,
} from "#/scripts/syntax.ts";
import {
  allowedCaptureSpellings,
  captures,
  capturesIn,
  refusedCaptureSpellings,
} from "#/tests/support/image-captures.ts";
import { fastCheckName, fastCheckRunners } from "#/scripts/lint/fast-check-runners.ts";
import { filesReachingPackage } from "#/tests/support/files-reaching-a-package.ts";
import { located } from "#/tests/support/primitive-rules/library.ts";
import {
  repositoryRoot,
  scriptFiles,
  scriptFilesInDotDirectories,
  trackedFiles,
} from "#/tests/support/workspace.ts";
import { scriptFilesInDotDirectoriesIn } from "#/scripts/repository.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import config from "#/vite.config.ts";

const lintRule = "osechi/no-fast-check-runner";
const anyScriptFile = /\.[cm]?[jt]sx?$/;
const useTheRunner =
  "run the property with assertProperty from the property runner, which gives it its test's time limit.";

function exemptFiles(): string[] {
  return (config.lint?.overrides ?? [])
    .filter(({ rules }) => rules?.[lintRule] === "off")
    .flatMap(({ files }) => [files].flat())
    .map((file) => join(repositoryRoot, file));
}

const runners = { name: fastCheckName, importNames: fastCheckRunners };
const exempt = exemptFiles();
const checkedFiles = [...scriptFiles, ...scriptFilesInDotDirectories];

function isInThePackage(declaration: ts.Node): boolean {
  return isFileOfPackage(fileOf(declaration), [runners.name]);
}

function isARunner(declaration: ts.Node): boolean {
  return isInThePackage(declaration) && runners.importNames.includes(nameOf(declaration));
}

function namesARunner(program: Program, node: ts.Node): boolean {
  if (ts.isImportSpecifier(node) || ts.isExportSpecifier(node)) {
    return declarationsOf(program, node.name).some(isARunner);
  }
  if (!(
    ts.isPropertyAccessExpression(node) ||
    ts.isElementAccessExpression(node) ||
    ts.isBindingElement(node)
  )) {
    return false;
  }
  const read = memberRead(program, node);
  if (read === undefined) return false;
  const matching = read.names.filter((name) => runners.importNames.includes(name));
  if (matching.length === 0) return false;
  return (
    ts.isPropertyAccessExpression(node)
      ? declarationsOf(program, node.name)
      : propertyDeclarations(program, read.owner, matching)
  ).some(isARunner);
}

function namesThePackage(program: Program, call: ts.CallExpression): boolean {
  const loaded = moduleSpecifierOf(call);
  return call.arguments.some(
    (argument) =>
      (ts.isStringLiteralLikeNode(argument) && argument.text === runners.name) ||
      (argument === loaded &&
        (stringsIn(program, argument).includes(runners.name) ||
          declarationsOf(program, argument).some(isInThePackage))),
  );
}

function holdsARunner(program: Program, node: ts.Node): boolean {
  return propertyDeclarations(program, node, runners.importNames).some(isARunner);
}

function memberReadOn(program: Program, node: ts.Node): ts.Node | undefined {
  const { parent } = node;
  if (ts.isParenthesizedExpression(parent) || ts.isNonNullExpression(parent)) {
    return memberReadOn(program, parent);
  }
  if (ts.isPropertyAccessExpression(parent) && parent.expression === node) return parent;
  return ts.isElementAccessExpression(parent) &&
    parent.expression === node &&
    stringsIn(program, parent.argumentExpression).length > 0
    ? parent
    : undefined;
}

function whereItIsUsedWhole(program: Program, holder: ts.Node): ts.Node | undefined {
  const read = memberReadOn(program, holder);
  if (!read) return holder;
  return holdsARunner(program, read) ? whereItIsUsedWhole(program, read) : undefined;
}

function importedNames(nodes: readonly ts.Node[]): ts.Identifier[] {
  return nodes.flatMap((node) => {
    if (!ts.isImportClause(node) || isTypeOnlyImport(node)) return [];
    const bindings = node.namedBindings;
    const bound = bindings
      ? ts.isNamespaceImport(bindings)
        ? [bindings.name]
        : bindings.elements.filter((element) => !element.isTypeOnly).map((element) => element.name)
      : [];
    return node.name ? [node.name, ...bound] : bound;
  });
}

function canGiveARunner(
  program: Program,
  name: ts.Identifier,
  reaching: ReadonlySet<string>,
): boolean {
  const statement = findAncestor(name, ts.isImportDeclaration);
  const modules = statement ? declarationsOf(program, statement.moduleSpecifier).map(fileOf) : [];
  return modules.length === 0 || modules.some((file) => isPackageFile(file) || reaching.has(file));
}

function usedWhole(
  program: Program,
  nodes: readonly ts.Node[],
  reaching: ReadonlySet<string>,
): ts.Node[] {
  const holders = new Set(
    importedNames(nodes)
      .filter((name) => canGiveARunner(program, name, reaching) && holdsARunner(program, name))
      .map(({ text }) => text),
  );
  return nodes
    .filter(
      (node) => isValueReference(node) && holders.has(node.text) && holdsARunner(program, node),
    )
    .flatMap((holder) => whereItIsUsedWhole(program, holder) ?? []);
}

function waysRoundTheRunner(
  program: Program,
  file: string,
  reaching: ReadonlySet<string>,
): string[] {
  const source = program.sourceFile(file);
  if (!source) throw new Error(`${file}: TypeScript opened no source for this file.`);
  const nodes = descendants(source);
  const found = (node: ts.Node, why: string) =>
    `${located(node)}: ${firstLine(node)}: ${why} Instead, ${useTheRunner}`;
  const readers = reaching.has(source.fileName) ? nodes : [];
  return [
    ...readers
      .filter((node) => namesARunner(program, node))
      .map((node) => found(node, `this names one of ${runners.name}'s runners.`)),
    ...nodes
      .filter((node) => ts.isCallExpression(node))
      .filter((call) => namesThePackage(program, call))
      .map((call) =>
        found(
          call,
          `this call is given ${runners.name}'s name, or loads a file of it, so what it gets cannot be followed.`,
        ),
      ),
    ...usedWhole(program, readers, reaching).map((node) =>
      found(
        node,
        `this uses what holds ${runners.name}'s runners as a whole, or by a name the type checker does not know, so a runner can be reached through it unseen.`,
      ),
    ),
  ];
}

const packageRoot = realpathSync(join(repositoryRoot, "node_modules", runners.name));
const packageEntry = fileURLToPath(import.meta.resolve(runners.name));
const reExportingModule = virtualFile(`export * from "${runners.name}";\n`, ".ts");
const secondReExportingModule = virtualFile(
  `export * from "./${basename(reExportingModule)}";\n`,
  ".ts",
);
const refusedSpellings: Record<string, string> = {
  "an import under another name": `import { assert as run } from "${runners.name}";\nexport const kept = run;`,
  "a namespace import": `import * as whole from "${runners.name}";\nexport const kept = whole.assert;`,
  "a re-export under another name": `export { sample as drawn } from "${runners.name}";`,
  "an import from a module that re-exports the package": `import { statistics } from "./${basename(reExportingModule)}";\nexport const kept = statistics;`,
  "an import from a module two re-exports away from the package": `import { statistics } from "./${basename(secondReExportingModule)}";\nexport const kept = statistics;`,
  "a dynamic import": `export const later = await import("${runners.name}");`,
  "a dynamic import of a constant": `const name = "${runners.name}";\nexport const later: unknown = await import(name);`,
  "a dynamic import of a file of the package": `export const later: unknown = await import(${JSON.stringify(packageEntry)});`,
  "a require": `import { createRequire } from "node:module";\nexport const required: unknown = createRequire(import.meta.url)("${runners.name}");`,
  "a runner called through call": `import * as other from "${runners.name}";\nexport const called = other.assert.call(undefined, other.property(other.nat(), () => true));`,
  "a runner passed on as a value": `import * as other from "${runners.name}";\nexport const passed = [other.property(other.nat(), () => true)].map(other.sample);`,
  "an element access": `import * as other from "${runners.name}";\nexport const kept = other["configureGlobal"];`,
  "a destructuring": `import * as other from "${runners.name}";\nexport const { installGlobalPlugin: kept } = other;`,
  "the package under a new name": `import * as other from "${runners.name}";\nexport const renamed = other;`,
  "the package asserted to another type": `import * as other from "${runners.name}";\nexport const loose = other as unknown as Record<string, unknown>;`,
  "the package through a module that re-exports it": `import * as whole from "./${basename(reExportingModule)}";\nexport const loose = whole as unknown as Record<string, unknown>;`,
  "an element access by any of its names": `import * as other from "${runners.name}";\nexport const kept = (name: keyof typeof other) => other[name];`,
  "an element access by a name the type checker does not know": `import * as other from "${runners.name}";\nexport const kept = (name: string) => other[name as never];`,
  "the package handed to a function": `import * as other from "${runners.name}";\nexport const kept = (name: string) => Reflect.get(other, name);`,
};
const allowedSpellings: Record<string, string> = {
  "arbitraries, properties and commands by name": `import * as fc from "${runners.name}";\nexport const property = fc.property(fc.nat(), () => true);\nexport const commands = fc.commands([]);\nexport const ran = fc["modelRun"];`,
  "a type": `import type * as fc from "${runners.name}";\nexport type Numbers = fc.Arbitrary<number>;\nexport type Whole = typeof import("${runners.name}");`,
  "the property runner": `import { assertProperty } from "#/tests/support/properties.ts";\nexport const run = assertProperty;`,
  "a module name built at run time, which the rule cannot follow": `export const later: unknown = await import(${JSON.stringify(runners.name.split("-"))}.join("-"));`,
};
const spelt = (spellings: Record<string, string>): [string, string][] =>
  Object.entries(spellings).map(([spelling, text]) => [spelling, virtualFile(text, ".ts")]);
const refused = spelt(refusedSpellings);
const allowed = spelt(allowedSpellings);
const spelledWith = (
  spellings: Record<string, [text: string, extension: string]>,
): [string, string][] =>
  Object.entries(spellings).map(([spelling, [text, extension]]) => [
    spelling,
    virtualFile(text, extension),
  ]);
const refusedCaptures = spelledWith(refusedCaptureSpellings);
const allowedCaptures = spelledWith(allowedCaptureSpellings);

const program = openProgram(checkedFiles.map((file) => join(repositoryRoot, file)));
const spellings = openProgram(
  [...refused, ...allowed, ...refusedCaptures, ...allowedCaptures].map(([, file]) => file),
);
const reachesTheRunners = filesReachingPackage(
  program,
  checkedFiles.map((file) => join(repositoryRoot, file)),
  runners.name,
);
const spellingsReachTheRunners = filesReachingPackage(
  spellings,
  [...refused, ...allowed].map(([, file]) => file),
  runners.name,
);
afterAll(() => {
  program.dispose();
  spellings.dispose();
});

test("the lint rule that refuses fast-check's runners is on, exempts exactly one module, and that module names a runner", () => {
  expect(config.lint?.rules?.[lintRule]).toBe("error");
  expect(exempt).toHaveLength(1);
  expect(waysRoundTheRunner(program, exempt[0], reachesTheRunners)).not.toEqual([]);
});

test("no installed package depends on fast-check, so a file reaches its runners only through files of this repository", () => {
  const lockfile = readFileSync(join(repositoryRoot, "pnpm-lock.yaml"), "utf8");
  const dependsOnIt = new RegExp(`^ {6}'?${runners.name}'?: .+$`, "gm");

  expect(lockfile).toContain(`${runners.name}@`);
  expect(
    lockfile.match(dependsOnIt) ?? [],
    `a package of pnpm-lock.yaml depends on ${runners.name}, so its types can hold the runners. Make filesReachingPackage in tests/support/files-reaching-a-package.ts follow that package too.`,
  ).toEqual([]);
});

test(
  "outside the property runner, no script file names one of fast-check's runners, gives the package's name to a call, or uses what holds its runners as a whole",
  { tags: ["rule:test-runs-generated-property"] },
  () => {
    expect(
      checkedFiles
        .map((file) => join(repositoryRoot, file))
        .filter((file) => !exempt.includes(file))
        .flatMap((file) => waysRoundTheRunner(program, file, reachesTheRunners)),
    ).toEqual([]);
  },
);

test("every file git tracks whose name ends as a script's does, .mts and .jsx included, is one that rule reads, in a dot directory or not", () => {
  const tracked = trackedFiles().filter((file) => anyScriptFile.test(file));

  expect(tracked.length).toBeGreaterThan(10);
  expect(tracked.filter((file) => !checkedFiles.includes(file))).toEqual([]);
});

test.for(refused)("the rule refuses %s", ([, file]) => {
  expect(waysRoundTheRunner(spellings, file, spellingsReachTheRunners)).not.toEqual([]);
});

test.for<[string, Record<string, string>]>([
  [
    "a global that a declaration file with no import or export gives every file",
    {
      "global.d.ts": `declare const whole: typeof import("${runners.name}");\n`,
      "uses.ts": "export const kept = whole.assert;\n",
    },
  ],
  [
    "a global that a module declares",
    {
      "global.ts": `export {};\ndeclare global {\n  const whole: typeof import("${runners.name}");\n}\n`,
      "uses.ts": "export const kept = whole.assert;\n",
    },
  ],
  [
    "a name that a declaration file exports as a namespace",
    {
      "names.d.ts": `export * from "${runners.name}";\nexport as namespace Whole;\n`,
      "uses.ts": "export const kept = Whole.assert;\n",
    },
  ],
  [
    "a package that another file gives the runners by adding to its types",
    {
      "node_modules/inner/index.d.ts":
        "export interface Held {}\nexport declare const held: Held;\n",
      "node_modules/outer/index.d.ts": 'export { held } from "inner";\n',
      "adds.ts": `export {};\ndeclare module "inner" {\n  interface Held {\n    whole: typeof import("${runners.name}");\n  }\n}\n`,
      "uses.ts": 'import { held } from "outer";\nexport const kept = held.whole.assert;\n',
    },
  ],
  [
    "an import of a module that imports the package with import and require",
    {
      "whole.cts": `import whole = require("${runners.name}");\nexport = whole;\n`,
      "uses.cts": 'import whole = require("./whole.cts");\nexport const kept = whole.assert;\n',
    },
  ],
  [
    "an import of the package installed under another name",
    { "uses.ts": 'import { assert as run } from "other-name";\nexport const kept = run;\n' },
  ],
])("the rule refuses %s", async ([, files]) => {
  await inTemporaryTree(files, async (root) => {
    mkdirSync(join(root, "node_modules"), { recursive: true });
    for (const name of [runners.name, "other-name"]) {
      symlinkSync(packageRoot, join(root, "node_modules", name));
    }
    const paths = Object.keys(files)
      .filter((file) => !file.startsWith("node_modules/"))
      .map((file) => join(root, file));
    const tree = openProgram(paths);
    try {
      const reaching = filesReachingPackage(tree, paths, runners.name);
      const uses = paths.filter((file) => basename(file).startsWith("uses."));
      expect(uses).toHaveLength(1);
      expect(uses.flatMap((file) => waysRoundTheRunner(tree, file, reaching))).not.toEqual([]);
    } finally {
      tree.dispose();
    }
  });
});

test.for(allowed)("the rule passes %s", ([, file]) => {
  expect(waysRoundTheRunner(spellings, file, spellingsReachTheRunners)).toEqual([]);
});

const checkedFolders = Map.groupBy(checkedFiles, (file) =>
  dirname(file).split("/").slice(0, 3).join("/"),
);

test.for([...checkedFolders])(
  `no script file in %s captures an image or a recording through Playwright: it reaches none of ${captures.join(", ")} as a member the type checker resolves, as an option it gives, or by name on a value typed any`,
  { tags: ["rule:script-file-captures-image"] },
  ([, files]) => {
    expect(files.flatMap((file) => capturesIn(program, join(repositoryRoot, file)))).toEqual([]);
  },
);

test.for(refusedCaptures)("the capture rule refuses %s", ([, file]) => {
  expect(capturesIn(spellings, file)).not.toEqual([]);
});

test.for(allowedCaptures)("the capture rule passes %s", ([, file]) => {
  expect(capturesIn(spellings, file)).toEqual([]);
});

test.for<[what: string, written: Record<string, string>]>([
  [
    "the copy of the repository that a stopped mutation run leaves in .stryker-tmp",
    {
      ".stryker-tmp/sandbox-a/scripts/copied.ts": "",
      ".stryker-tmp/sandbox-a/.agents/skills/copied.ts": "",
    },
  ],
  [
    "a snippet that the round trip of the configurator writes to .round-trip and deletes",
    { "apps/configurator/.round-trip/browser/ListItem-1.tsx": "" },
  ],
])("%s adds no file to the files the rules read", async ([, written]) => {
  const tree = { ".agents/skills/kept.ts": "", ...written };
  expect(await inTemporaryTree(tree, scriptFilesInDotDirectoriesIn)).toEqual([
    ".agents/skills/kept.ts",
  ]);
});
