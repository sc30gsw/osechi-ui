import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
import { formalModels, kernelModules, kernelReplays } from "#/scripts/formal-verification.ts";
import { fileNamedBy } from "#/scripts/subpath.ts";
import { exportsOf, moduleSpecifierOf, parse, ts } from "#/scripts/syntax.ts";
import { gitRun } from "#/scripts/git.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const uncalledKernel = "tests/fixtures/formal-kernels/never-called.ts";
const constKernel = "tests/fixtures/formal-kernels/exports-a-const.ts";
const takesTheBarrel = "tests/fixtures/formal-kernels/takes-the-barrel.ts";
const takesARelativeSource =
  "apps/playground/tests/fixtures/formal-kernels/takes-a-relative-source.ts";
const librarySourceFile = /^packages\/[\w-]+\/src\/.+\.tsx?$/;

type Manifest = {
  name?: string;
  exports?: Record<string, { types?: string; "osechi-source"?: string } | string>;
};

function read(file: string): string {
  return readFileSync(join(repositoryRoot, file), "utf8");
}

const workspaceEntries = new Map(
  trackedFiles()
    .filter((file) => /^packages\/[\w-]+\/package\.json$/.test(file))
    .flatMap((file) => {
      const manifest: Manifest = JSON.parse(read(file));
      const entry = manifest.exports?.["."];
      const types = typeof entry === "object" ? (entry["osechi-source"] ?? entry.types) : entry;
      return manifest.name === undefined || types === undefined
        ? []
        : [[manifest.name, join(dirname(file), types)] as const];
    }),
);

type ValueImport = {
  readonly specifier: string;
  readonly names: readonly string[];
  readonly source: string | undefined;
};

const wholeModule = ["the whole module"];
const pureImports: ReadonlySet<string> = new Set(["isWrappable of solid-js"]);

function namesTakenBy(statement: ts.Statement): readonly string[] {
  const bindings = ts.isImportDeclaration(statement)
    ? statement.importClause?.namedBindings
    : undefined;
  if (bindings === undefined || !ts.isNamedImports(bindings)) return wholeModule;
  return bindings.elements.map((element) => (element.propertyName ?? element.name).text);
}

function valueImportOf(file: string, statement: ts.Statement): ValueImport | undefined {
  const typeOnly =
    (ts.isImportDeclaration(statement) &&
      statement.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword) ||
    (ts.isExportDeclaration(statement) && statement.isTypeOnly);
  const specifier = moduleSpecifierOf(statement);
  if (typeOnly || specifier === undefined || !ts.isStringLiteral(specifier)) return undefined;
  const taken = { specifier: specifier.text, names: namesTakenBy(statement) };
  const entry = workspaceEntries.get(specifier.text);
  if (entry !== undefined) return { ...taken, source: entry };
  const reached = fileNamedBy(join(repositoryRoot, file), specifier.text);
  const source =
    reached === undefined || !existsSync(reached) ? undefined : relative(repositoryRoot, reached);
  return { ...taken, source };
}

function valueImportsOf(file: string): ValueImport[] {
  return parse(join(repositoryRoot, file)).statements.flatMap((statement) => {
    const taken = valueImportOf(file, statement);
    return taken === undefined ? [] : [taken];
  });
}

function importsOfFile(file: string): string[] {
  return valueImportsOf(file).flatMap(({ source }) => (source === undefined ? [] : [source]));
}

function outsideImportsReachedBy(kernel: string): string[] {
  const reached = new Set([kernel]);
  const outside: string[] = [];
  for (const file of reached) {
    for (const { specifier, names, source } of valueImportsOf(file)) {
      if (source !== undefined) reached.add(source);
      else {
        outside.push(
          ...names
            .map((name) => `${name} of ${specifier}`)
            .filter((taken) => !pureImports.has(taken))
            .map((taken) => `${kernel} reaches ${taken} through ${file}.`),
        );
      }
    }
  }
  return outside;
}

function namesImportedFrom(file: string, kernel: string): string[] {
  return valueImportsOf(file).flatMap(({ names, source }) => (source === kernel ? names : []));
}

function exportedValuesOf(file: string): string[] {
  const { functions, others } = exportsOf(parse(join(repositoryRoot, file)));
  return [...functions, ...others.filter((name) => /^\w+$/.test(name))];
}

function unreplayedExportsOf(kernel: string, replays: readonly string[]): string[] {
  const replayed = new Set(replays.flatMap((replay) => namesImportedFrom(replay, kernel)));
  return exportedValuesOf(kernel)
    .filter((name) => !replayed.has(name))
    .map(
      (name) =>
        `${kernel} exports ${name}, which no differential replay calls. Call it from ${kernelReplays.join(" or ")}, so the model is held to it.`,
    );
}

function librarySourcesTakenBy(replay: string): string[] {
  return importsOfFile(replay)
    .filter(
      (file) => librarySourceFile.test(file) && !kernelModules.some((kernel) => kernel === file),
    )
    .map((file) => `${replay} imports ${file}, which kernelModules does not list.`);
}

const sources = trackedFiles().filter((file) => librarySourceFile.test(file));

test(
  "every value a kernel module exports is called by a differential replay, and an export no replay calls fails, a constant among them",
  { tags: ["rule:tla-model-specification"] },
  () => {
    expect(kernelModules.flatMap((kernel) => unreplayedExportsOf(kernel, kernelReplays))).toEqual(
      [],
    );
    expect(unreplayedExportsOf(uncalledKernel, [])).toEqual([
      `${uncalledKernel} exports nextIndex, which no differential replay calls. Call it from ${kernelReplays.join(" or ")}, so the model is held to it.`,
    ]);
    expect(unreplayedExportsOf(constKernel, [])).toEqual([
      `${constKernel} exports nextOf, which no differential replay calls. Call it from ${kernelReplays.join(" or ")}, so the model is held to it.`,
    ]);
  },
);

test(
  "a differential replay takes from a library's sources only kernel modules, by a subpath, a relative path or the package's name, and every kernel module is called by a source of its library",
  { tags: ["rule:tla-model-specification"] },
  () => {
    const libraryOf = (file: string) => file.split("/").slice(0, 2).join("/");
    const callers = (kernel: string) =>
      sources.filter(
        (source) =>
          source !== kernel &&
          libraryOf(source) === libraryOf(kernel) &&
          importsOfFile(source).includes(kernel),
      );

    expect(kernelReplays.flatMap(librarySourcesTakenBy)).toEqual([]);
    expect(librarySourcesTakenBy(takesTheBarrel)).toEqual([
      `${takesTheBarrel} imports packages/core/src/index.ts, which kernelModules does not list.`,
    ]);
    expect(librarySourcesTakenBy(takesARelativeSource)).toEqual([
      `${takesARelativeSource} imports packages/core/src/stable-class.ts, which kernelModules does not list.`,
    ]);
    expect(
      kernelModules
        .filter((kernel) => callers(kernel).length === 0)
        .map((kernel) => `${kernel}: no source of its library calls it.`),
    ).toEqual([]);
  },
);

test(
  "a kernel module takes nothing from a package, itself or through what it imports, but a pure predicate, so it holds no reactive state",
  { tags: ["rule:tla-model-specification"] },
  () => {
    expect(kernelModules.flatMap(outsideImportsReachedBy)).toEqual([]);
    expect(outsideImportsReachedBy(takesTheBarrel)).toContain(
      `${takesTheBarrel} reaches createMemo of solid-js through packages/core/src/osechi-provider.tsx.`,
    );
  },
);

test(
  "git ignores no model, config or view beside the models, and ignores the trace and states TLC writes when it runs there",
  { tags: ["rule:tla-model-specification"] },
  () => {
    const ignored = (path: string) =>
      gitRun(["-C", repositoryRoot, "check-ignore", "--quiet", path]).status === 0;
    const models = trackedFiles().filter((file) => /^formal\/.+\.tla$/.test(file));

    expect(models.length).toBeGreaterThan(0);
    expect(
      models.flatMap((model) => [model, model.replace(/\.tla$/, ".cfg")]).filter(ignored),
    ).toEqual([]);
    expect(
      [
        "formal/tabs/RovingList_TTrace_1790000000.tla",
        "formal/tabs/RovingList_TTrace_1790000000.bin",
        "formal/tabs/states/1-2/MC.out",
      ].filter((path) => !ignored(path)),
    ).toEqual([]);
  },
);

test(
  "formalModels lists every tracked TLA+ model once",
  { tags: ["rule:tla-model-specification"] },
  () => {
    const listed = Object.values(formalModels).toSorted();
    const tracked = trackedFiles()
      .filter((file) => /^formal\/.+\.tla$/.test(file))
      .toSorted();
    expect(listed).toEqual(tracked);
  },
);
