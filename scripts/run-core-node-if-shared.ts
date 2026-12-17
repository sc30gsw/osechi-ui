import { spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { fileNamedBy } from "#/scripts/subpath.ts";

export const sharedFanInThreshold = 10;
export const coreNodeCommand = ["test", "run", "--project", "node", "packages/core/tests"] as const;

const moduleSpecifier = /(?:\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(["'])([^"']+)\1/g;

export type SharedDecision =
  | {
      readonly run: true;
      readonly matched: readonly { readonly file: string; readonly fanIn: number }[];
    }
  | { readonly run: false; readonly matched: readonly [] };

export function fanInOf(edges: ReadonlyMap<string, readonly string[]>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const targets of edges.values()) {
    for (const target of new Set(targets)) {
      counts.set(target, (counts.get(target) ?? 0) + 1);
    }
  }
  return counts;
}

export function coreImportEdges(root: string = repositoryRoot): Map<string, string[]> {
  const files = globSync("packages/core/src/**/*.{ts,tsx}", { cwd: root })
    .sort()
    .map((file) => join(root, file));
  const edges = new Map<string, string[]>();
  for (const file of files) {
    const imports: string[] = [];
    for (const [, , specifier] of readFileSync(file, "utf8").matchAll(moduleSpecifier)) {
      const target = fileNamedBy(file, specifier);
      if (target !== undefined) imports.push(relative(root, target));
    }
    edges.set(relative(root, file), imports);
  }
  return edges;
}

export function sharedModulesAbove(
  fanIn: ReadonlyMap<string, number>,
  threshold: number = sharedFanInThreshold,
): Map<string, number> {
  return new Map([...fanIn.entries()].filter(([, count]) => count >= threshold));
}

export function decideCoreNodeRun(
  changedFiles: readonly string[],
  fanIn: ReadonlyMap<string, number>,
  threshold: number = sharedFanInThreshold,
): SharedDecision {
  const shared = sharedModulesAbove(fanIn, threshold);
  const matched = [...new Set(changedFiles)]
    .filter((file) => shared.has(file))
    .map((file) => ({ file, fanIn: shared.get(file) ?? 0 }))
    .sort((a, b) => b.fanIn - a.fanIn || a.file.localeCompare(b.file));
  return matched.length > 0 ? { run: true, matched } : { run: false, matched: [] };
}

function changedFilesAgainst(base: string, root: string): string[] {
  const diff = spawnSync("git", ["diff", "--name-only", `${base}...HEAD`], {
    cwd: root,
    encoding: "utf8",
  });
  if (diff.status !== 0) {
    throw new Error(`git diff --name-only ${base}...HEAD failed: ${diff.stderr.trim()}`);
  }
  return diff.stdout.split("\n").filter(Boolean);
}

function main(): void {
  const [base] = process.argv.slice(2);
  if (base === undefined || base === "") {
    console.error("Usage: node scripts/run-core-node-if-shared.ts <base>");
    process.exit(2);
  }
  const changed = changedFilesAgainst(base, repositoryRoot);
  const decision = decideCoreNodeRun(changed, fanInOf(coreImportEdges(repositoryRoot)));
  if (!decision.run) {
    console.log(
      `No shared core module (fan-in >= ${sharedFanInThreshold}) changed against ${base}; doing nothing.`,
    );
    process.exit(0);
  }
  const summary = decision.matched.map(({ file, fanIn }) => `${file} (fan-in ${fanIn})`).join(", ");
  console.log(`Shared core module changed (${summary}); running vp ${coreNodeCommand.join(" ")}.`);
  const run = spawnSync(join(repositoryRoot, "node_modules/.bin/vp"), [...coreNodeCommand], {
    cwd: repositoryRoot,
    stdio: "inherit",
  });
  process.exit(run.status ?? 1);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
