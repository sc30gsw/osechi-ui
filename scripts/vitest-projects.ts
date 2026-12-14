import { globSync } from "node:fs";
import { matchesGlob } from "node:path";

export type ProjectScope = {
  readonly name: string;
  readonly root: string;
  readonly include: readonly string[];
  readonly exclude: readonly string[];
};

const defaultExclude = ["**/node_modules/**", "**/.git/**"];
const readsEveryProject = /testFilesOfEachProject|runSettingsOfEachProject|run-settings/;

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : [];
}

function fieldOf(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

export function projectScopesOf(projects: readonly unknown[], root: string): ProjectScope[] {
  return projects.flatMap((project) => {
    const test = fieldOf(project, "test");
    const name = fieldOf(test, "name");
    const include = strings(fieldOf(test, "include"));
    if (typeof name !== "string" || include.length === 0) return [];
    const projectRoot = fieldOf(project, "root");
    const exclude = fieldOf(test, "exclude");
    return [
      {
        name,
        root: typeof projectRoot === "string" ? projectRoot : root,
        include,
        exclude: exclude === undefined ? defaultExclude : strings(exclude),
      },
    ];
  });
}

export function testFilesOf(scope: ProjectScope): string[] {
  return globSync([...scope.include], { cwd: scope.root }).filter(
    (file) => !scope.exclude.some((pattern) => matchesGlob(file, pattern)),
  );
}

type NarrowingInput = {
  readonly files: readonly string[];
  readonly scopes: readonly ProjectScope[];
  readonly testFilesOf: (scope: ProjectScope) => readonly string[];
  readonly textOf: (scope: ProjectScope, file: string) => string;
};

type Match = { readonly scope: ProjectScope; readonly file: string };

function matchesOf(
  wanted: string,
  scopes: readonly ProjectScope[],
  listed: NarrowingInput["testFilesOf"],
): Match[] {
  return scopes.flatMap((scope) =>
    listed(scope)
      .filter((file) => `${scope.root}/${file}`.toLowerCase().includes(wanted))
      .map((file) => ({ scope, file })),
  );
}

export function narrowedProjects({
  files,
  scopes,
  testFilesOf: listed,
  textOf,
}: NarrowingInput): string[] | undefined {
  if (files.length === 0) return undefined;
  const cache = new Map<ProjectScope, readonly string[]>();
  const listedOnce = (scope: ProjectScope) => {
    const known = cache.get(scope) ?? listed(scope);
    cache.set(scope, known);
    return known;
  };
  const matches = files.map((filter) => matchesOf(filter.toLowerCase(), scopes, listedOnce));
  if (matches.some((found) => found.length === 0)) return undefined;
  const all = matches.flat();
  if (all.some(({ scope, file }) => readsEveryProject.test(textOf(scope, file)))) return undefined;
  return [...new Set(all.map(({ scope }) => scope.name))];
}
