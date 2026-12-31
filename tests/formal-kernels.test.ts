import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
import { formalModels, kernelModules } from "#/scripts/formal-verification.ts";
import { fileNamedBy } from "#/scripts/subpath.ts";
import { exportsOf, isTypeOnlyImport, moduleSpecifierOf, parse, ts } from "#/scripts/syntax.ts";
import { gitRun, pathsIn } from "#/scripts/git.ts";
import { checkSkillNames } from "#/scripts/verification-skills.ts";
import { importChecks, type SkillChecks } from "#/scripts/skill-checks.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const kernelReplays = trackedFiles().filter((file) =>
  /^(?:tests\/support\/formal-.*successors\.ts|formal\/.+\.tla\.ts)$/.test(file),
);
const uncalledKernel = "tests/fixtures/formal-kernels/never-called.ts";
const takesAType = "tests/fixtures/formal-kernels/takes-a-type.ts";
const constKernel = "tests/fixtures/formal-kernels/exports-a-const.ts";
const waitsForItsCaller = ["packages/dates/src/internal-selection.ts"];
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

function namesTakenBy(statement: ts.ImportDeclaration | ts.ExportDeclaration): readonly string[] {
  if (ts.isImportDeclaration(statement) && statement.importClause?.name !== undefined) {
    return wholeModule;
  }
  const named = ts.isImportDeclaration(statement)
    ? statement.importClause?.namedBindings
    : statement.exportClause;
  if (named === undefined || !(ts.isNamedImports(named) || ts.isNamedExports(named))) {
    return wholeModule;
  }
  return [...named.elements]
    .filter((element) => !element.isTypeOnly)
    .map((element) => (element.propertyName ?? element.name).text);
}

function sourceNamedBy(file: string, specifier: string): string | undefined {
  const entry = workspaceEntries.get(specifier);
  if (entry !== undefined) return entry;
  const reached = fileNamedBy(join(repositoryRoot, file), specifier);
  return reached === undefined || !existsSync(reached)
    ? undefined
    : relative(repositoryRoot, reached);
}

function valueImportOf(file: string, statement: ts.Statement): ValueImport | undefined {
  if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) return undefined;
  const typeOnly = ts.isImportDeclaration(statement)
    ? isTypeOnlyImport(statement.importClause)
    : statement.isTypeOnly;
  const specifier = moduleSpecifierOf(statement);
  if (typeOnly || specifier === undefined || !ts.isStringLiteral(specifier)) return undefined;
  const names = namesTakenBy(statement);
  return names.length === 0
    ? undefined
    : { specifier: specifier.text, names, source: sourceNamedBy(file, specifier.text) };
}

function valueImportsOf(file: string): ValueImport[] {
  return parse(join(repositoryRoot, file)).statements.flatMap((statement) => {
    const taken = valueImportOf(file, statement);
    return taken === undefined ? [] : [taken];
  });
}

const importsRead = new Map<string, readonly string[]>();

function importsOfFile(file: string): readonly string[] {
  const imports =
    importsRead.get(file) ??
    valueImportsOf(file).flatMap(({ source }) => (source === undefined ? [] : [source]));
  importsRead.set(file, imports);
  return imports;
}

function filesReachedBy(kernel: string): string[] {
  const reached = new Set([kernel]);
  for (const file of reached) for (const source of importsOfFile(file)) reached.add(source);
  return [...reached];
}

function outsideImportsReachedBy(kernel: string): string[] {
  return filesReachedBy(kernel).flatMap((file) =>
    valueImportsOf(file)
      .filter(({ source }) => source === undefined)
      .flatMap(({ specifier, names }) => names.map((name) => `${name} of ${specifier}`))
      .filter((taken) => !pureImports.has(taken))
      .map((taken) => `${kernel} reaches ${taken} through ${file}.`),
  );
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
        `${kernel} exports ${name}, which no model and no differential replay calls. Call it from ${kernelReplays.join(" or ")}, so a model checks it.`,
    );
}

function librarySourcesTakenBy(replay: string): string[] {
  return importsOfFile(replay)
    .filter(
      (file) => librarySourceFile.test(file) && !kernelModules.some((kernel) => kernel === file),
    )
    .map((file) => `${replay} imports ${file}, which kernelModules does not list.`);
}

function modelsReplayedBy(page: string): string[] {
  const named = filesReachedBy(page).flatMap((file) =>
    [...read(file).matchAll(/"(formal\/[^"*]+\.tla\.ts)"/g)].flatMap(([, model]) => model ?? []),
  );
  return [...new Set(named)];
}

function pageRunsThatNeverStart(skill: string, { breaks }: Pick<SkillChecks, "breaks">): string[] {
  return breaks.flatMap(({ name, edits, steps }) =>
    steps.flatMap(({ run }) =>
      !("files" in run)
        ? []
        : run.files.flatMap((page) =>
            modelsReplayedBy(page).flatMap((model) =>
              edits
                .filter(({ file }) => filesReachedBy(model).includes(file))
                .map(
                  ({ file }) =>
                    `${skill} break "${name}" edits ${file}, which ${model} runs, so ${page} has no graph to replay. Run the model instead, or edit the code that calls the kernel.`,
                ),
            ),
          ),
    ),
  );
}

const sources = trackedFiles().filter((file) => librarySourceFile.test(file));

test(
  "every value a kernel module exports is called by a model in TypeScript or a differential replay, and an export that none calls fails, a constant among them",
  { tags: ["rule:tla-model-specification"] },
  () => {
    expect(kernelReplays.length).toBeGreaterThan(0);
    expect(kernelModules.flatMap((kernel) => unreplayedExportsOf(kernel, kernelReplays))).toEqual(
      [],
    );
    expect(unreplayedExportsOf(uncalledKernel, [])).toEqual([
      `${uncalledKernel} exports nextIndex, which no model and no differential replay calls. Call it from ${kernelReplays.join(" or ")}, so a model checks it.`,
    ]);
    expect(unreplayedExportsOf(constKernel, [])).toEqual([
      `${constKernel} exports nextOf, which no model and no differential replay calls. Call it from ${kernelReplays.join(" or ")}, so a model checks it.`,
    ]);
  },
);

test(
  "a model in TypeScript and a differential replay take from a library's sources only kernel modules, by a subpath, a relative path or the package's name, and every kernel module but one that waits for its component is called by a source of its library",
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
      kernelModules.filter((kernel) => callers(kernel).length === 0),
      "kernel modules no source of their library calls. Take one off waitsForItsCaller once a source calls it.",
    ).toEqual(waitsForItsCaller);
  },
);

test(
  "a skill's break that a model in TypeScript refuses is not looked for in a page that replays that model",
  { tags: ["rule:tla-model-specification"] },
  async () => {
    const page = "packages/primitives/tests/create-headroom.browser.test.ts";
    const kernel = "packages/primitives/src/internal-scroll-decisions.ts";
    const breakOf = (file: string): SkillChecks["breaks"] => [
      {
        name: "a break",
        why: "",
        edits: [{ file, replace: "", with: "" }],
        steps: [{ run: { tool: "vitest", files: [page] }, expect: { fail: [{ file: page }] } }],
      },
    ];
    const skills = await Promise.all(
      checkSkillNames(repositoryRoot).map(async (skill) =>
        pageRunsThatNeverStart(skill, await importChecks(repositoryRoot, skill)),
      ),
    );

    expect(skills.flat()).toEqual([]);
    expect(pageRunsThatNeverStart("verify-x", { breaks: breakOf(kernel) })).toEqual([
      `verify-x break "a break" edits ${kernel}, which formal/scroll/Headroom.tla.ts runs, so ${page} has no graph to replay. Run the model instead, or edit the code that calls the kernel.`,
    ]);
    expect(
      pageRunsThatNeverStart("verify-x", {
        breaks: breakOf("packages/primitives/src/create-headroom.ts"),
      }),
    ).toEqual([]);
  },
);

test(
  "a kernel module takes nothing from a package, itself or through what it imports, but a pure predicate, so it holds no reactive state",
  { tags: ["rule:tla-model-specification"] },
  () => {
    expect([...kernelModules, takesAType].flatMap(outsideImportsReachedBy)).toEqual([]);
    expect(outsideImportsReachedBy(takesTheBarrel)).toContain(
      `${takesTheBarrel} reaches createMemo of solid-js through packages/core/src/osechi-provider.tsx.`,
    );
  },
);

test(
  "git ignores no model, config or view beside the models, and ignores the trace and states TLC writes when it runs there",
  { tags: ["rule:tla-model-specification"] },
  () => {
    const ignoredAmong = (paths: readonly string[]) =>
      pathsIn(
        gitRun(["-C", repositoryRoot, "check-ignore", "-z", "--stdin"], {
          input: Buffer.from(paths.join("\0")),
        }).stdout,
      );
    const writtenByTlc = [
      "formal/tabs/RovingList_TTrace_1790000000.tla",
      "formal/tabs/RovingList_TTrace_1790000000.bin",
      "formal/tabs/states/1-2/MC.out",
      "formal/pace/PaceChart.tla.ts",
    ];
    const models = trackedFiles().filter((file) => /^formal\/.+\.tla(?:\.ts)?$/.test(file));

    expect(models.length).toBeGreaterThan(0);
    expect(
      ignoredAmong([...models, ...models.map((model) => model.replace(/\.tla$/, ".cfg"))]),
    ).toEqual([]);
    expect(ignoredAmong(writtenByTlc)).toEqual(writtenByTlc);
  },
);

test(
  "formalModels lists every tracked model in TLA+ once, and none in TypeScript",
  { tags: ["rule:tla-model-specification"] },
  () => {
    const listed = Object.values(formalModels).toSorted();
    const tracked = trackedFiles()
      .filter((file) => /^formal\/.+\.tla$/.test(file))
      .toSorted();
    expect(listed).toEqual(tracked);
  },
);

test("formalModels is in alphabetical order, so that two pull requests that each add an entry seldom change the same lines", () => {
  const names = Object.keys(formalModels);
  expect(names).toEqual(names.toSorted());
});

test(
  "each model in TypeScript is checked by a skill that names it, and no skill checks all of them, because that takes longer than a run may",
  { tags: ["rule:tla-model-specification"] },
  async () => {
    const skills = await Promise.all(
      checkSkillNames(repositoryRoot).map((name) => importChecks(repositoryRoot, name)),
    );
    const runs = skills.flatMap(({ run }) => run);
    const named = new Set(runs.flatMap((run) => (run.tool === "tlc" ? [run.model] : [])));
    const broken = skills.flatMap(({ breaks }) =>
      breaks.flatMap(({ steps }) => steps.map(({ run }) => run)),
    );
    const files = [...runs, ...broken].flatMap((run) => (run.tool === "vitest" ? run.files : []));

    expect(
      trackedFiles().filter((file) => /^formal\/.+\.tla\.ts$/.test(file) && !named.has(file)),
    ).toEqual([]);
    expect(files).not.toContain("tests/formal-typescript-models.test.ts");
  },
);
