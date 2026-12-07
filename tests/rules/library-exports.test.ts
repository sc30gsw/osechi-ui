import { posix } from "node:path";
import { expect, test } from "vite-plus/test";
import { type ExportTarget, type Manifest } from "#/scripts/repository.ts";
import { libraryPackages } from "#/tests/support/workspace.ts";

const solidCondition = "solid";
const typesCondition = "types";
const solidPeer = "solid-js";
const stylesheet = /\.css$/;

type Library = { path: string; manifest: Manifest };

function subpathsOf(exported: ExportTarget | undefined): [string, ExportTarget][] {
  if (exported === undefined) return [];
  const isSubpathMap =
    typeof exported === "object" &&
    exported !== null &&
    !Array.isArray(exported) &&
    Object.keys(exported).every((key) => key.startsWith("."));
  return isSubpathMap ? Object.entries(exported) : [[".", exported]];
}

function targetsOf(target: ExportTarget): string[] {
  if (typeof target === "string") return [target];
  if (target === null) return [];
  return Object.values(target).flatMap(targetsOf);
}

function conditionProblems(path: string, subpath: string, target: ExportTarget): string[] {
  if (typeof target === "string") {
    return stylesheet.test(target)
      ? []
      : [
          `${path}: export "${subpath}" is the bare file "${target}". Write it as { "${typesCondition}": ..., "${solidCondition}": "${target}", "default": "${target}" }, so a Solid-aware build compiles it for its own target.`,
        ];
  }
  if (target === null || Array.isArray(target)) {
    return [`${path}: export "${subpath}" is not an object of conditions. Write one.`];
  }
  const conditions = Object.keys(target);
  const at = conditions.indexOf(solidCondition);
  if (at === -1) {
    return [
      `${path}: export "${subpath}" has no "${solidCondition}" condition. Add it before "default".`,
    ];
  }
  const before = conditions.slice(0, at).filter((condition) => condition !== typesCondition);
  return before.length === 0
    ? []
    : [
        `${path}: export "${subpath}" names ${before.map((condition) => `"${condition}"`).join(", ")} before "${solidCondition}", so a build that knows both picks that one first. Put "${solidCondition}" right after "${typesCondition}".`,
      ];
}

function sideEffectProblems(path: string, manifest: Manifest, files: string[]): string[] {
  const globs = Array.isArray(manifest.sideEffects) ? manifest.sideEffects : [];
  return files
    .filter(
      (file) =>
        !globs.some((glob) =>
          posix.matchesGlob(file.replace(/^\.\//, ""), glob.replace(/^\.\//, "")),
        ),
    )
    .map(
      (file) =>
        `${path}: list "${file}" in "sideEffects" with a glob such as "**/*.css", so a bundler keeps the stylesheet a consumer imports for nothing else.`,
    );
}

function libraryExportProblems(libraries: readonly Library[]): string[] {
  return libraries
    .filter(({ manifest }) => manifest.peerDependencies?.[solidPeer] !== undefined)
    .flatMap(({ path, manifest }) => {
      const subpaths = subpathsOf(manifest.exports);
      const stylesheets = subpaths
        .flatMap(([, target]) => targetsOf(target))
        .filter((file) => stylesheet.test(file));
      return [
        ...subpaths.flatMap(([subpath, target]) => conditionProblems(path, subpath, target)),
        ...sideEffectProblems(path, manifest, stylesheets),
      ];
    });
}

test(
  "a library that names solid-js as a peer exports each JavaScript entry with a solid condition right after types, and lists each stylesheet it exports in sideEffects",
  { tags: ["rule:library-exports-solid-condition"] },
  () => {
    const exportsOf = (exported: ExportTarget, rest: Partial<Manifest> = {}): Library[] => [
      {
        path: "packages/a/package.json",
        manifest: {
          name: "a",
          peerDependencies: { [solidPeer]: "^2.0.0" },
          exports: exported,
          ...rest,
        },
      },
    ];
    const entry = { types: "./src/index.ts", solid: "./dist/index.js", default: "./dist/index.js" };

    expect(libraryPackages.some(({ manifest }) => manifest.peerDependencies?.[solidPeer])).toBe(
      true,
    );
    expect(libraryExportProblems(libraryPackages)).toEqual([]);
    expect(libraryExportProblems(exportsOf({ ".": entry }))).toEqual([]);
    expect(libraryExportProblems(exportsOf(entry))).toEqual([]);
    expect(
      libraryExportProblems(exportsOf({ ".": { solid: entry.solid, default: entry.default } })),
    ).toEqual([]);
    expect(
      libraryExportProblems([
        {
          path: "packages/b/package.json",
          manifest: { name: "b", exports: { ".": "./dist/index.js" } },
        },
      ]),
    ).toEqual([]);

    expect(
      libraryExportProblems(
        exportsOf({ ".": { types: entry.types, default: entry.default, solid: entry.solid } }),
      ),
    ).toEqual([expect.stringContaining('names "default" before "solid"')]);
    expect(
      libraryExportProblems(
        exportsOf({ ".": { import: entry.default, solid: entry.solid, default: entry.default } }),
      ),
    ).toEqual([expect.stringContaining('names "import" before "solid"')]);
    expect(libraryExportProblems(exportsOf({ ".": { default: entry.default } }))).toEqual([
      expect.stringContaining('has no "solid" condition'),
    ]);
    expect(
      libraryExportProblems(exportsOf({ ".": entry, "./button": { default: "./dist/button.js" } })),
    ).toEqual([expect.stringContaining('export "./button" has no "solid" condition')]);
    expect(libraryExportProblems(exportsOf({ ".": "./dist/index.js" }))).toEqual([
      expect.stringContaining('is the bare file "./dist/index.js"'),
    ]);

    const withStyles = { ".": entry, "./styles.css": "./dist/styles.css" };
    expect(libraryExportProblems(exportsOf(withStyles, { sideEffects: ["**/*.css"] }))).toEqual([]);
    expect(libraryExportProblems(exportsOf(withStyles, { sideEffects: ["./dist/*.css"] }))).toEqual(
      [],
    );
    const unlisted = [expect.stringContaining('list "./dist/styles.css" in "sideEffects"')];
    expect(libraryExportProblems(exportsOf(withStyles, { sideEffects: false }))).toEqual(unlisted);
    expect(libraryExportProblems(exportsOf(withStyles))).toEqual(unlisted);
    expect(libraryExportProblems(exportsOf(withStyles, { sideEffects: ["**/*.scss"] }))).toEqual(
      unlisted,
    );
  },
);
