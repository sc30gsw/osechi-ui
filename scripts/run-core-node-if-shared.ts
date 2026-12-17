import { spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { importedFiles } from "#/scripts/import-closure.ts";
import { installedVp } from "#/scripts/repository.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { gitIn } from "#/scripts/worktree-run.ts";

export const sharedModuleImporters = 12;
const coreSources = "packages/core/src/**/*.{ts,tsx}";
const coreNodeProject = ["test", "run", "--project", "node", "packages/core/tests"];

export function coreImportsIn(root: string): Map<string, string[]> {
  return new Map(
    globSync(coreSources, { cwd: root }).map((file) => [
      file,
      importedFiles(join(root, file), readFileSync(join(root, file), "utf8")).map((imported) =>
        relative(root, imported),
      ),
    ]),
  );
}

export function sharedModules(
  imports: ReadonlyMap<string, readonly string[]>,
  threshold = sharedModuleImporters,
): string[] {
  const importers = Map.groupBy(
    [...imports].flatMap(([importer, imported]) =>
      [...new Set(imported)].map((module) => ({ importer, module })),
    ),
    ({ module }) => module,
  );
  return [...importers]
    .filter(([module, by]) => imports.has(module) && by.length >= threshold)
    .map(([module]) => module)
    .sort();
}

export function sharedModulesTouched(
  changed: readonly string[],
  shared: readonly string[],
): string[] {
  return shared.filter((module) => changed.includes(module));
}

if (import.meta.main) {
  const base = process.argv[2];
  if (base === undefined) throw new Error("Usage: node scripts/run-core-node-if-shared.ts <base>");
  const changed = gitIn(repositoryRoot, [
    "diff",
    "--name-only",
    "--no-renames",
    "--merge-base",
    base,
  ])
    .split("\n")
    .filter(Boolean);
  const touched = sharedModulesTouched(changed, sharedModules(coreImportsIn(repositoryRoot)));
  if (touched.length === 0) {
    console.log(
      `No change since ${base} touches a core module that ${sharedModuleImporters} or more core modules import, so the core node project did not run.`,
    );
  } else {
    console.log(
      `${touched.join(", ")} changed since ${base}, and ${sharedModuleImporters} or more core modules import each, so the tests that reach it through the built package run: vp ${coreNodeProject.join(" ")}`,
    );
    const run = spawnSync(installedVp, coreNodeProject, { cwd: repositoryRoot, stdio: "inherit" });
    process.exitCode = run.status ?? 1;
  }
}
