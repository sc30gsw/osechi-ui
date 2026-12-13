import { posix } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  type ExportTarget,
  type Manifest as PackageManifest,
  libraryPackages,
} from "#/tests/support/workspace.ts";

const solidCondition = "solid";
const typesCondition = "types";
const sourceCondition = "osechi-source";
const solidPeer = "solid-js";
const solidRuntimes = [solidPeer, "@solidjs/web"];
const javaScript = /\.[cm]?jsx?$/;
const stylesheet = /\.css$/;
const extensionless = /(^|\/)[^./]+$/;

type Manifest = PackageManifest & { sideEffects?: boolean | string[] };
type Library = { path: string; manifest: Manifest };

function exportedFiles(target: ExportTarget | undefined): string[] {
  if (target === undefined || target === null) return [];
  if (typeof target === "string") return [target.replace(/^\.\//, "")];
  return Object.values(target).flatMap(exportedFiles);
}

function isJavaScript(file: string): boolean {
  return javaScript.test(file) || extensionless.test(file);
}

function namesSolidPeer({ manifest }: Library): boolean {
  return manifest.peerDependencies?.[solidPeer] !== undefined;
}

function isSubpath(key: string): boolean {
  return key.startsWith(".");
}

function subpathsOf(exported: ExportTarget | undefined): [string, ExportTarget][] {
  if (exported === undefined) return [];
  const isMap = typeof exported === "object" && exported !== null && !Array.isArray(exported);
  return isMap && Object.keys(exported).every(isSubpath)
    ? Object.entries(exported)
    : [[".", exported]];
}

function mixesSubpathsAndConditions(exported: ExportTarget | undefined): boolean {
  if (typeof exported !== "object" || exported === null || Array.isArray(exported)) return false;
  const keys = Object.keys(exported);
  return keys.some(isSubpath) && !keys.every(isSubpath);
}

function conditionProblems(path: string, subpath: string, target: ExportTarget): string[] {
  if (typeof target !== "object" || target === null || Array.isArray(target)) {
    return [
      `${path}: export "${subpath}" is not an object of conditions. Write { "${typesCondition}": ..., "${solidCondition}": ..., "default": ... }, so a Solid-aware build compiles it for its own target.`,
    ];
  }
  const conditions = Object.keys(target);
  const at = conditions.indexOf(solidCondition);
  if (at !== -1 && exportedFiles(target[solidCondition]).length === 0) {
    return [`${path}: export "${subpath}" gives "${solidCondition}" no file. Name the file.`];
  }
  if (at === -1) {
    return [
      `${path}: export "${subpath}" has no "${solidCondition}" condition. Add it before "default".`,
    ];
  }
  const before = conditions
    .slice(0, at)
    .filter((condition) => condition !== typesCondition && condition !== sourceCondition);
  return before.length === 0
    ? []
    : [
        `${path}: export "${subpath}" names ${before.map((condition) => `"${condition}"`).join(", ")} before "${solidCondition}", so a build that knows both picks that one first. Put "${solidCondition}" before every condition but "${typesCondition}" and "${sourceCondition}".`,
      ];
}

function keepsFile(sideEffects: Manifest["sideEffects"], file: string): boolean {
  if (sideEffects === true) return true;
  if (!Array.isArray(sideEffects)) return false;
  return sideEffects.some((glob) => {
    const pattern = glob.replace(/^\.\//, "");
    return posix.matchesGlob(file, pattern.includes("/") ? pattern : `**/${pattern}`);
  });
}

function libraryExportProblems(libraries: readonly Library[]): string[] {
  return libraries.filter(namesSolidPeer).flatMap(({ path, manifest }) => {
    const subpaths = subpathsOf(manifest.exports);
    if (!subpaths.some(([, target]) => exportedFiles(target).some(isJavaScript))) {
      return [
        `${path}: names "${solidPeer}" as a peer but exports no JavaScript file. Add it to "exports".`,
      ];
    }
    if (mixesSubpathsAndConditions(manifest.exports)) {
      return [
        `${path}: "exports" mixes subpaths with conditions. Put every condition under "." or under a subpath.`,
      ];
    }
    const bundled = solidRuntimes.filter(
      (name) => name in { ...manifest.dependencies, ...manifest.optionalDependencies },
    );
    return [
      ...bundled.map(
        (name) =>
          `${path}: move "${name}" from its dependencies to peerDependencies, so a consumer gets one copy of Solid.`,
      ),
      ...subpathProblems(path, manifest, subpaths),
    ];
  });
}

function subpathProblems(
  path: string,
  manifest: Manifest,
  subpaths: [string, ExportTarget][],
): string[] {
  return subpaths.flatMap(([subpath, target]) => {
    const files = exportedFiles(target);
    return [
      ...(files.some(isJavaScript) ? conditionProblems(path, subpath, target) : []),
      ...files
        .filter((file) => stylesheet.test(file) && !keepsFile(manifest.sideEffects, file))
        .map(
          (file) =>
            `${path}: list "${file}" in "sideEffects" with a glob such as "**/*.css", so a bundler keeps the stylesheet a consumer imports for nothing else.`,
        ),
    ];
  });
}

test(
  "a library that names solid-js as a peer exports each JavaScript entry with a solid condition before every condition but types, and lists each stylesheet it exports in sideEffects",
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
    const solidFirst = { solid: entry.solid, default: entry.default };

    expect(libraryPackages.some(namesSolidPeer)).toBe(true);
    expect(libraryExportProblems(libraryPackages)).toEqual([]);
    expect(libraryExportProblems(exportsOf({ ".": entry }))).toEqual([]);
    expect(libraryExportProblems(exportsOf(entry))).toEqual([]);
    expect(libraryExportProblems(exportsOf({ ".": solidFirst }))).toEqual([]);
    expect(
      libraryExportProblems(exportsOf({ ".": entry, "./package.json": "./package.json" })),
    ).toEqual([]);
    expect(
      libraryExportProblems([
        {
          path: "packages/b/package.json",
          manifest: { name: "b", exports: { ".": "./dist/index.js" } },
        },
      ]),
    ).toEqual([]);

    const solidLate = { types: entry.types, default: entry.default, solid: entry.solid };
    const importFirst = { import: entry.default, solid: entry.solid, default: entry.default };
    expect(libraryExportProblems(exportsOf({ ".": solidLate }))).toEqual([
      expect.stringContaining('names "default" before "solid"'),
    ]);
    expect(libraryExportProblems(exportsOf({ ".": importFirst }))).toEqual([
      expect.stringContaining('names "import" before "solid"'),
    ]);
    expect(libraryExportProblems(exportsOf({ ".": { default: entry.default } }))).toEqual([
      expect.stringContaining('has no "solid" condition'),
    ]);
    expect(
      libraryExportProblems(exportsOf({ ".": entry, "./button": { default: "./dist/button.js" } })),
    ).toEqual([expect.stringContaining('export "./button" has no "solid" condition')]);
    expect(libraryExportProblems(exportsOf({ ".": "./dist/index.js" }))).toEqual([
      expect.stringContaining('export "." is not an object of conditions'),
    ]);
    for (const none of [{}, null, [], { ".": null }, { "./package.json": "./package.json" }]) {
      expect(libraryExportProblems(exportsOf(none as ExportTarget))).toEqual([
        expect.stringContaining("exports no JavaScript file"),
      ]);
    }
    expect(
      libraryExportProblems(
        exportsOf({
          ".": entry,
          "./nested": { ...solidFirst, solid: { development: "./d.js", default: "./i.js" } },
        }),
      ),
    ).toEqual([]);
    for (const pattern of ["./*", "./styles/*"]) {
      expect(
        libraryExportProblems(
          exportsOf({ ".": entry, [pattern]: "./dist/*" }, { sideEffects: false }),
        ),
      ).toEqual([expect.stringContaining("is not an object of conditions")]);
    }

    const solidDependency = { dependencies: { [solidPeer]: "^2.0.0" } };
    expect(libraryExportProblems(exportsOf({ ".": entry }, solidDependency))).toEqual([
      expect.stringContaining('move "solid-js" from its dependencies to peerDependencies'),
    ]);
    expect(
      libraryExportProblems(
        exportsOf({ ".": entry }, { optionalDependencies: { "@solidjs/web": "^2.0.0" } }),
      ),
    ).toEqual([expect.stringContaining('move "@solidjs/web"')]);
    expect(libraryExportProblems(exportsOf({ ".": { ...solidFirst, solid: null } }))).toEqual([
      expect.stringContaining('gives "solid" no file'),
    ]);
    expect(
      libraryExportProblems(exportsOf({ solid: entry.solid, ".": entry, "./b": entry })),
    ).toEqual([expect.stringContaining('"exports" mixes subpaths with conditions')]);
    expect(libraryExportProblems(exportsOf({ ".": entry, "./internal/*": null }))).toEqual([]);
    expect(
      libraryExportProblems(
        exportsOf(
          { ".": entry, "./styles/*.css": "./dist/styles/*.css" },
          { sideEffects: ["**/*.css"] },
        ),
      ),
    ).toEqual([]);

    const withStyles = { ".": entry, "./styles.css": "./dist/styles.css" };
    for (const sideEffects of [["**/*.css"], ["./dist/*.css"], ["*.css"], true]) {
      expect(libraryExportProblems(exportsOf(withStyles, { sideEffects }))).toEqual([]);
    }
    const unlisted = [expect.stringContaining('list "dist/styles.css" in "sideEffects"')];
    for (const sideEffects of [false, undefined, ["**/*.scss"], []]) {
      expect(libraryExportProblems(exportsOf(withStyles, { sideEffects }))).toEqual(unlisted);
    }
    expect(
      libraryExportProblems(
        exportsOf(
          { ".": entry, "./styles.css": { default: "./dist/styles.css" } },
          { sideEffects: false },
        ),
      ),
    ).toEqual(unlisted);
  },
);
