import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import type { TestFilter } from "e2e";
import { importClosure } from "#/scripts/import-closure.ts";
import {
  type Manifest,
  manifestPaths,
  scriptFilesIn,
  scriptFilesInDotDirectoriesIn,
} from "#/scripts/repository.ts";
import { insideOf, posix } from "#/scripts/subpath.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";

const dependencyFields = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const;
const everyRunReads = [
  "package.json",
  "pnpm-lock.yaml",
  workspaceFile,
  "tsconfig.base.json",
  "tsconfig.json",
  ".github/workflows/ci.yml",
];
const testsFolder = "tests";

type Workspace = ReadonlyMap<string, Manifest>;

function workspaceAt(projectRoot: string): Workspace {
  const members = new Map<string, Manifest>();
  for (const path of manifestPaths(projectRoot)) {
    const directory = dirname(path);
    if (directory !== ".")
      members.set(directory, JSON.parse(readFileSync(join(projectRoot, path), "utf8")));
  }
  return members;
}

function insideTests(path: string): boolean {
  return posix(path).split("/").includes(testsFolder);
}

function directoriesBuiltInto(workspace: Workspace, apps: readonly string[]): ReadonlySet<string> {
  const directories = new Set<string>();
  const visit = (directory: string): void => {
    if (directories.has(directory)) return;
    directories.add(directory);
    const manifest = workspace.get(directory);
    if (manifest === undefined) throw new Error(`${directory}: no package.json names a package.`);
    for (const field of dependencyFields) {
      for (const [name, range] of Object.entries(manifest[field] ?? {})) {
        const member = [...workspace].find(([, other]) => other.name === name);
        if (member !== undefined && range.startsWith("workspace:")) visit(member[0]);
      }
    }
  };
  for (const app of apps) visit(app);
  return directories;
}

function sourcesOf(projectRoot: string, directory: string): string[] {
  const root = join(projectRoot, directory);
  return [...scriptFilesIn(root), ...scriptFilesInDotDirectoriesIn(root)]
    .filter((file) => !insideTests(file))
    .map((file) => join(root, file));
}

function reachesTheApp(directories: ReadonlySet<string>, file: string): boolean {
  return [...directories].some(
    (directory) => insideOf(directory, file) && !insideTests(file.slice(directory.length + 1)),
  );
}

export function affectedTests({ apps }: { readonly apps: readonly string[] }): TestFilter {
  return {
    name: "affected",
    filter(tests, { projectRoot, changes, configFile }) {
      if (configFile === undefined) {
        return {
          exclude: {},
          note: "the config is not a file of the repository, so every test runs",
        };
      }
      const closureOf = (entries: readonly string[]): string[] =>
        importClosure(entries, { literalsFrom: projectRoot }).map((file) =>
          posix(relative(projectRoot, file)),
        );
      const directories = directoriesBuiltInto(workspaceAt(projectRoot), apps);
      const alwaysRuns = new Set([
        ...everyRunReads,
        ...closureOf([join(projectRoot, configFile)]),
        ...closureOf([...directories].flatMap((directory) => sourcesOf(projectRoot, directory))),
      ]);
      const reaching = changes.files.find(
        (file) => alwaysRuns.has(file) || reachesTheApp(directories, file),
      );
      if (reaching !== undefined) {
        return {
          exclude: {},
          note: `${reaching} reaches the app or the config, so every test runs`,
        };
      }

      const imported = new Map<string, ReadonlySet<string>>();
      const importedBy = (file: string): ReadonlySet<string> => {
        const known = imported.get(file);
        if (known !== undefined) return known;
        const closure = new Set(closureOf([join(projectRoot, file)]));
        imported.set(file, closure);
        return closure;
      };
      const exclude: Record<string, string> = {};
      for (const { id, file, setupFile } of tests) {
        const reads = setupFile === undefined ? [file] : [file, setupFile];
        const changed = reads.some((read) =>
          changes.files.some((path) => importedBy(read).has(path)),
        );
        if (!changed) {
          exclude[id] =
            `none of the ${changes.files.length} changed files is in the app or in what this test imports`;
        }
      }
      return { exclude };
    },
  };
}
