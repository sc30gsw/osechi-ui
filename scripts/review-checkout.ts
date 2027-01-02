import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import semver from "semver";
import { browserType, engineNames } from "#/scripts/browser-engines.ts";
import { git, gitRun } from "#/scripts/git.ts";
import { mainRef } from "#/scripts/pull-request-check/base.ts";
import {
  type Execute,
  executeIn,
  type FailedOnBase,
  failedOnBaseIn,
} from "#/scripts/pull-request-check/execute.ts";
import { problemsOf } from "#/scripts/pull-request-check/record.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { keepRulesPassed, rulesHavePassed } from "#/scripts/review-record.ts";

export type ReviewCheckoutProbe = {
  readonly worktree: string;
  readonly worktreeCreated: boolean;
  readonly dependenciesInstalled: boolean;
  readonly nodeVersion: string;
  readonly requiredNodeRange: string;
  readonly installedEngines: readonly string[];
  readonly expectedEngines: readonly string[];
  readonly requireAllEngines?: boolean;
};

export function reviewCheckoutProblems(probe: ReviewCheckoutProbe): string[] {
  const problems: string[] = [];
  if (!probe.worktreeCreated) {
    problems.push(`Could not create git worktree at ${probe.worktree}.`);
  } else if (!probe.dependenciesInstalled) {
    problems.push(
      `Dependencies are missing in ${probe.worktree}: run \`pnpm install --frozen-lockfile\`.`,
    );
  }
  if (!semver.satisfies(probe.nodeVersion, probe.requiredNodeRange)) {
    problems.push(
      `Node ${probe.nodeVersion} does not satisfy engines.node (${probe.requiredNodeRange}).`,
    );
  }
  const missing = probe.expectedEngines.filter(
    (engine) => !probe.installedEngines.includes(engine),
  );
  if (probe.installedEngines.length === 0) {
    problems.push(
      `No Playwright browser engine is installed (expected: ${probe.expectedEngines.join(", ")}).`,
    );
  } else if (probe.requireAllEngines && missing.length > 0) {
    problems.push(`Missing Playwright browser engines: ${missing.join(", ")}.`);
  }
  return problems;
}

export function formatReviewCheckoutReport(probe: ReviewCheckoutProbe): string {
  const missing = probe.expectedEngines.filter(
    (engine) => !probe.installedEngines.includes(engine),
  );
  return [
    `worktree: ${probe.worktree}`,
    `node: ${probe.nodeVersion} (requires ${probe.requiredNodeRange})`,
    `engines installed: ${probe.installedEngines.join(", ") || "none"}`,
    `engines missing: ${missing.join(", ") || "none"}`,
  ].join("\n");
}

export async function rulesProblemsIn(
  worktree: string,
  execute: Execute,
  failedOnBase: FailedOnBase,
): Promise<string[]> {
  const folder = "tests/rules";
  const files = readdirSync(join(worktree, folder))
    .filter((name) => name.endsWith(".test.ts"))
    .map((name) => `${folder}/${name}`);
  const check = { id: "rules", files } as const;
  const seen = await execute(check);
  const failed = seen.tests.filter(({ state }) => state === "failed").map(({ file }) => file);
  const known = failed.length === 0 ? [] : await failedOnBase(check, [...new Set(failed)]);
  return problemsOf(seen, known);
}

async function provedRules(worktree: string): Promise<string[]> {
  if (rulesHavePassed(worktree)) return [];
  const base = git(["merge-base", mainRef, "HEAD"], { cwd: worktree }).trim();
  const problems = await rulesProblemsIn(
    worktree,
    executeIn(worktree, base),
    failedOnBaseIn(worktree, base),
  );
  if (problems.length === 0) keepRulesPassed(worktree);
  return problems;
}

function requiredNodeRangeOf(root: string): string {
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
    engines?: { node?: string };
  };
  return manifest.engines?.node ?? "*";
}

async function main(): Promise<void> {
  const [head, target] = process.argv.slice(2);
  if (head === undefined || head === "") {
    console.error("Usage: node scripts/review-checkout.ts <head> [worktree-dir]");
    process.exit(2);
  }
  const worktree =
    target !== undefined && target !== ""
      ? resolve(target)
      : mkdtempSync(join(tmpdir(), "osechi-review-"));
  const added = gitRun(["worktree", "add", "--detach", worktree, head], {
    cwd: repositoryRoot,
    stdio: "inherit",
  });
  const worktreeCreated = added.status === 0;
  const installed = worktreeCreated
    ? spawnSync("pnpm", ["install", "--frozen-lockfile"], {
        cwd: worktree,
        stdio: "inherit",
      }).status === 0 && existsSync(join(worktree, "node_modules"))
    : false;
  const installedEngines = engineNames.filter((name) =>
    existsSync(browserType(name).executablePath()),
  );
  const probe: ReviewCheckoutProbe = {
    worktree,
    worktreeCreated,
    dependenciesInstalled: installed,
    nodeVersion: process.versions.node,
    requiredNodeRange: requiredNodeRangeOf(worktreeCreated ? worktree : repositoryRoot),
    installedEngines,
    expectedEngines: engineNames,
    requireAllEngines: Boolean(process.env.CI),
  };
  console.log(formatReviewCheckoutReport(probe));
  const problems = reviewCheckoutProblems(probe);
  if (problems.length === 0) problems.push(...(await provedRules(worktree)));
  for (const problem of problems) console.error(problem);
  process.exit(problems.length === 0 ? 0 : 1);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
