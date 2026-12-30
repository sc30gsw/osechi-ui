import { existsSync, globSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { cachedBuildArguments, inTheCacheKey, removeBuildOutputs } from "#/scripts/cached-build.ts";
import { git } from "#/scripts/git.ts";
import { growthProblem, growthReport, type StylesheetSizes } from "#/scripts/stylesheet-growth.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";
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
const reachesAStylesheet = ["packages", "scripts", "pnpm-lock.yaml", workspaceFile];

type Built = { readonly sizes: StylesheetSizes } | { readonly failure: string };

async function builtIn(tree: string): Promise<Built> {
  removeBuildOutputs(tree);
  const env = inTheCacheKey(withTheTreesOwnBin(cleanEnvironment(), tree));
  const { end, output } = await runCommand("vp", cachedBuildArguments, tree, env, buildTimeoutMs);
  if (end.kind !== "exited") throw new Error(`The build in ${tree} ended early: ${end.kind}.`);
  if (end.code !== 0) return { failure: output };
  const stylesheets = globSync("packages/*/package.json", { cwd: tree })
    .map((manifest) => dirname(manifest))
    .map((folder) => ({
      name: basename(folder),
      file: join(tree, folder, "dist/styles.css"),
    }))
    .filter(({ file }) => existsSync(file));
  return {
    sizes: Object.fromEntries(
      stylesheets.map(({ name, file }) => [
        name,
        gzipSync(readFileSync(file), { level: 9 }).length,
      ]),
    ),
  };
}

async function builtAt(commit: string, root: string): Promise<Built> {
  const tree = mkdtempSync(join(tmpdir(), "osechi-stylesheet-growth-"));
  try {
    git(["worktree", "add", "--quiet", "--detach", tree, commit], { cwd: root });
    installIfNeeded(tree);
    seedTaskCache(root, tree);
    return await builtIn(tree);
  } finally {
    removeWorktree(root, tree);
  }
}

async function main([base, ...extra]: readonly string[]): Promise<number> {
  if (base === undefined || extra.length > 0) {
    console.error(usage);
    return 2;
  }
  const cwd = git(["rev-parse", "--show-toplevel"]).trim();
  if (git(["status", "--porcelain"], { cwd }) !== "") {
    console.error("The check measures commits. Commit or discard each change, then run it again.");
    return 1;
  }
  const from = git(["merge-base", base, "HEAD"], { cwd }).trim();
  if (git(["diff", "--name-only", from, "HEAD", "--", ...reachesAStylesheet], { cwd }) === "") {
    console.log("stylesheets: the change reaches none.");
    return 0;
  }
  const after = await builtIn(cwd);
  if ("failure" in after) {
    console.error(`The packages did not build.\n${after.failure}`);
    return 1;
  }
  const before = await builtAt(from, cwd);
  if ("failure" in before) {
    console.log(
      `stylesheets: not compared, because ${from.slice(0, 9)} does not build.\n${before.failure}`,
    );
    return 0;
  }
  const sizes = { before: before.sizes, after: after.sizes };
  console.log(growthReport(sizes));
  const messages = git(["log", "--no-merges", "--format=%B", `${from}..HEAD`], { cwd });
  const problem = growthProblem({ ...sizes, messages });
  if (problem === undefined) return 0;
  console.error(problem);
  return 1;
}

process.exitCode = await main(process.argv.slice(2));
