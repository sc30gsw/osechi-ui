import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { cachedBuildArguments, inTheCacheKey } from "#/scripts/cached-build.ts";
import { git } from "#/scripts/git.ts";
import { componentPackages } from "#/scripts/libraries.ts";
import { growthProblem, growthReport, type StylesheetSizes } from "#/scripts/stylesheet-growth.ts";
import {
  cleanEnvironment,
  installIfNeeded,
  removeWorktree,
  runCommand,
  seedTaskCache,
  withTheTreesOwnBin,
} from "#/scripts/worktree-run.ts";

const usage = "usage: check-stylesheet-growth.ts <base commit>";
const buildTimeoutMs = 600_000;
const reachesAStylesheet = ["packages", "scripts", "pnpm-lock.yaml", "pnpm-workspace.yaml"];

async function sizesIn(tree: string): Promise<StylesheetSizes> {
  const env = inTheCacheKey(withTheTreesOwnBin(cleanEnvironment(), tree));
  const { end, output } = await runCommand("vp", cachedBuildArguments, tree, env, buildTimeoutMs);
  if (end.kind !== "exited" || end.code !== 0) throw new Error(`${tree} did not build.\n${output}`);
  return Object.fromEntries(
    componentPackages.flatMap(({ name, folder }) => {
      const stylesheet = join(tree, folder, "dist/styles.css");
      return existsSync(stylesheet)
        ? [[name, gzipSync(readFileSync(stylesheet), { level: 9 }).length]]
        : [];
    }),
  );
}

async function sizesAt(commit: string, root: string): Promise<StylesheetSizes> {
  const tree = mkdtempSync(join(tmpdir(), "osechi-stylesheet-growth-"));
  git(["worktree", "add", "--quiet", "--detach", tree, commit], { cwd: root });
  try {
    installIfNeeded(tree);
    seedTaskCache(root, tree);
    return await sizesIn(tree);
  } finally {
    removeWorktree(root, tree);
  }
}

async function main([base, ...extra]: readonly string[]): Promise<number> {
  if (base === undefined || extra.length > 0) {
    console.error(usage);
    return 2;
  }
  const root = git(["rev-parse", "--show-toplevel"]).trim();
  const from = git(["merge-base", base, "HEAD"]).trim();
  const changed = git(["diff", "--name-only", from, "HEAD", "--", ...reachesAStylesheet]);
  if (changed === "") {
    console.log("stylesheets: the change reaches none.");
    return 0;
  }
  const before = await sizesAt(from, root);
  const after = await sizesIn(root);
  console.log(growthReport({ before, after }));
  const messages = git(["log", "--no-merges", "--format=%B", `${from}..HEAD`]);
  const problem = growthProblem({ before, after, messages });
  if (problem === undefined) return 0;
  console.error(problem);
  return 1;
}

process.exitCode = await main(process.argv.slice(2));
