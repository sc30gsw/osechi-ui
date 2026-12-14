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

export type NarrowingInput = {
  readonly files: readonly string[];
  readonly scopes: readonly ProjectScope[];
  readonly testFilesOf: (scope: ProjectScope) => readonly string[];
  readonly textOf: (scope: ProjectScope, file: string) => string;
};

export function narrowedProjects({
  files,
  scopes,
  testFilesOf: listed,
  textOf,
}: NarrowingInput): string[] | undefined {
  if (files.length === 0) return undefined;
  const selected = new Set<string>();
  for (const filter of files) {
    const wanted = filter.toLowerCase();
    let matched = false;
    for (const scope of scopes) {
      for (const file of listed(scope)) {
        if (!`${scope.root}/${file}`.toLowerCase().includes(wanted)) continue;
        matched = true;
        selected.add(scope.name);
        if (readsEveryProject.test(textOf(scope, file))) return undefined;
      }
    }
    if (!matched) return undefined;
  }
  return [...selected];
}
