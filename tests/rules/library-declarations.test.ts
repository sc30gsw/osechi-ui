import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
import { emitDeclarations } from "#/packages/core/build-declarations.mjs";
import { descendants, moduleSpecifierOf, parse, ts } from "#/scripts/syntax.ts";
import { type ExportTarget, libraryPackages, repositoryRoot } from "#/tests/support/workspace.ts";

const typesCondition = "types";
const declaration = /\.d\.[cm]?ts$/;
const emitTimeout = 60_000;

function typesTargets(target: ExportTarget | undefined): string[] {
  if (target === undefined || target === null || typeof target === "string") return [];
  if (Array.isArray(target)) return target.flatMap(typesTargets);
  return Object.entries(target).flatMap(([condition, value]) =>
    condition === typesCondition && typeof value === "string" ? [value] : typesTargets(value),
  );
}

const withTypes = libraryPackages.map((library) => ({
  ...library,
  types: typesTargets(library.manifest.exports),
}));
const publishingDeclarations = withTypes.filter(
  ({ types }) => types.length > 0 && types.every((file) => declaration.test(file)),
);
const publishingSources = withTypes.flatMap(({ manifest, types }) =>
  manifest.name !== undefined && types.some((file) => !declaration.test(file))
    ? [manifest.name]
    : [],
);

function namesPackage(specifier: string, name: string): boolean {
  return specifier === name || specifier.startsWith(`${name}/`);
}

function namedModules(file: string): string[] {
  const source = parse(file);
  const specifiers = descendants(source).flatMap((node) => {
    const specifier = moduleSpecifierOf(node);
    return specifier !== undefined && ts.isStringLiteral(specifier) ? [specifier.text] : [];
  });
  return [...specifiers, ...source.typeReferenceDirectives.map(({ fileName }) => fileName)];
}

function sourceTypeLeaks(packageRoot: string, outputDirectory: string): string[] {
  const home = relative(repositoryRoot, packageRoot);
  const declarations = emitDeclarations(packageRoot, outputDirectory);
  if (declarations.length === 0) return [`${home}: tsc wrote no declaration file.`];
  return declarations.flatMap((file) =>
    namedModules(file).flatMap((specifier) =>
      publishingSources
        .filter((name) => namesPackage(specifier, name))
        .map(
          (name) =>
            `${home}/dist/${relative(outputDirectory, file)} names "${specifier}", and ${name} gives its sources as its "types", so a consumer's strict nodenext compiler reads them and fails on their .ts import paths. Re-declare the type in ${home}/src, or import it from the package that publishes it, such as solid-js for Accessor.`,
        ),
    ),
  );
}

test("the libraries whose types are built declarations, and those whose types are their sources, are found", () => {
  expect(publishingDeclarations.map(({ manifest }) => manifest.name)).toContain("@osechi/core");
  expect(publishingSources).toContain("@osechi/primitives");
});

test(
  "the declarations tsc writes for a library whose types are built declarations name no library whose types are its sources",
  { tags: ["rule:library-declarations-name-no-source-types"], timeout: emitTimeout },
  () => {
    const leaks = publishingDeclarations.flatMap(({ directory }) => {
      const outputDirectory = mkdtempSync(join(tmpdir(), "declarations-"));
      try {
        return sourceTypeLeaks(directory, outputDirectory);
      } finally {
        rmSync(outputDirectory, { recursive: true, force: true });
      }
    });

    expect(leaks).toEqual([]);
  },
);
