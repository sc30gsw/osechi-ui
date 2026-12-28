import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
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
export const everyRunReads = [
  "package.json",
  "pnpm-lock.yaml",
  workspaceFile,
  "tsconfig.base.json",
  "tsconfig.json",
  ".github/workflows/ci.yml",
  ".source/workflows/ci.ts",
];
const testsFolder = "tests";

type Workspace = ReadonlyMap<string, Manifest>;

export function workspaceAt(projectRoot: string): Workspace {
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

export function directoriesBuiltInto(
  workspace: Workspace,
  apps: readonly string[],
): ReadonlySet<string> {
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

function sourcesOf(projectRoot: string, directory: string, withTests: boolean): string[] {
  const root = join(projectRoot, directory);
  return [...scriptFilesIn(root), ...scriptFilesInDotDirectoriesIn(root)]
    .filter((file) => withTests || !insideTests(file))
    .map((file) => join(root, file));
}

function reachesTheApp(
  directories: ReadonlySet<string>,
  file: string,
  withTests: boolean,
): boolean {
  return [...directories].some(
    (directory) =>
      insideOf(directory, file) && (withTests || !insideTests(file.slice(directory.length + 1))),
  );
}

type Reach = {
  readonly closureOf: (entries: readonly string[]) => string[];
  readonly firstReaching: (changed: readonly string[]) => string | undefined;
};

export function reachOf({
  projectRoot,
  configFile,
  apps,
  configReadsFiles = true,
  testsAreInputs = false,
  decidedBy = [],
  changed = [],
}: {
  readonly projectRoot: string;
  readonly configFile: string;
  readonly apps: readonly string[];
  readonly configReadsFiles?: boolean;
  readonly testsAreInputs?: boolean;
  readonly decidedBy?: readonly string[];
  readonly changed?: readonly string[];
}): Reach {
  const closureIn = (entries: readonly string[], byPath: boolean): string[] =>
    importClosure(entries, {
      changed: changed.map((file) => join(projectRoot, file)),
      ...(byPath ? { literalsFrom: projectRoot } : {}),
    }).map((file) => posix(relative(projectRoot, file)));
  const directories = directoriesBuiltInto(workspaceAt(projectRoot), apps);
  const alwaysRuns = new Set([
    ...everyRunReads,
    ...closureIn([join(projectRoot, configFile)], configReadsFiles),
    ...closureIn(
      decidedBy.map((file) => join(projectRoot, file)),
      false,
    ),
    ...closureIn(
      [...directories].flatMap((directory) => sourcesOf(projectRoot, directory, testsAreInputs)),
      true,
    ),
  ]);
  return {
    closureOf: (entries) => closureIn(entries, true),
    firstReaching: (changed) =>
      changed.find(
        (file) => alwaysRuns.has(file) || reachesTheApp(directories, file, testsAreInputs),
      ),
  };
}
