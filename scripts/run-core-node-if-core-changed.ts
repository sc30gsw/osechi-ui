import { spawnSync } from "node:child_process";
import { installedVp } from "#/scripts/repository.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { gitIn } from "#/scripts/worktree-run.ts";

const coreSources = "packages/core/src";
const coreNodeProject = ["test", "run", "--project", "node", "packages/core/tests"];

export function coreSourcesChanged(root: string, base: string): string[] {
  return gitIn(root, [
    "diff",
    "--name-only",
    "--no-renames",
    "--merge-base",
    base,
    "--",
    coreSources,
  ])
    .split("\n")
    .filter(Boolean);
}

if (import.meta.main) {
  const base = process.argv[2];
  if (base === undefined) {
    throw new Error("Usage: node scripts/run-core-node-if-core-changed.ts <base>");
  }
  const changed = coreSourcesChanged(repositoryRoot, base);
  if (changed.length === 0) {
    console.log(
      `No file under ${coreSources} changed since ${base}, so the core node project did not run.`,
    );
  } else {
    console.log(
      `${changed.join(", ")} changed since ${base}, and the core node tests read the package built from ${coreSources}, so they run: vp ${coreNodeProject.join(" ")}`,
    );
    const run = spawnSync(installedVp, coreNodeProject, { cwd: repositoryRoot, stdio: "inherit" });
    process.exitCode = run.status ?? 1;
  }
}
