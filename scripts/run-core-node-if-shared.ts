import { spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { importedFiles } from "#/scripts/import-closure.ts";
import { installedVp } from "#/scripts/repository.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { gitIn } from "#/scripts/worktree-run.ts";

const coreSources = "packages/core/src";
const componentSource = /^[A-Z][A-Za-z0-9]*\.tsx$/;
const coreNodeProject = ["test", "run", "--project", "node", "packages/core/tests"];

function componentsAmong(files: readonly string[]): string[] {
  return files.filter((file) => componentSource.test(basename(file)));
}

function importedByComponents(
  root: string,
  components: readonly string[],
  read: (file: string) => string,
): string[] {
  return components.flatMap((file) =>
    importedFiles(join(root, file), read(file)).map((imported) => relative(root, imported)),
  );
}

export function sharedModulesTouched(root: string, base: string): string[] {
  const mergeBase = gitIn(root, ["merge-base", base, "HEAD"]).trim();
  const changed = gitIn(root, ["diff", "--name-only", "--no-renames", "--merge-base", base])
    .split("\n")
    .filter(Boolean);
  const shared = new Set([
    ...importedByComponents(
      root,
      componentsAmong(globSync(`${coreSources}/**/*.tsx`, { cwd: root })),
      (file) => readFileSync(join(root, file), "utf8"),
    ),
    ...importedByComponents(
      root,
      componentsAmong(
        gitIn(root, ["ls-tree", "-r", "--name-only", mergeBase, "--", coreSources])
          .split("\n")
          .filter(Boolean),
      ),
      (file) => gitIn(root, ["show", `${mergeBase}:${file}`]),
    ),
  ]);
  return changed.filter((file) => shared.has(file)).sort();
}

if (import.meta.main) {
  const base = process.argv[2];
  if (base === undefined) throw new Error("Usage: node scripts/run-core-node-if-shared.ts <base>");
  const touched = sharedModulesTouched(repositoryRoot, base);
  if (touched.length === 0) {
    console.log(
      `No change since ${base} touches a core module that a component imports, so the core node project did not run.`,
    );
  } else {
    console.log(
      `${touched.join(", ")} changed since ${base}, and a component imports each, so the tests that reach it through the built package run: vp ${coreNodeProject.join(" ")}`,
    );
    const run = spawnSync(installedVp, coreNodeProject, { cwd: repositoryRoot, stdio: "inherit" });
    process.exitCode = run.status ?? 1;
  }
}
