import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { repositoryRoot } from "#/tests/support/workspace.ts";

type ListedPair = { file: string; title: string; target: string; kind: string };
export type E2eListing = { pairs: readonly ListedPair[] } | { refused: string };

function e2e(args: readonly string[]): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(join(repositoryRoot, "node_modules/.bin/e2e"), args, {
    cwd: repositoryRoot,
    encoding: "utf8",
    env: { ...process.env, E2E_TELEMETRY_DISABLED: "1" },
  });
}

const unknownOption = /unknown option '([^']+)'/;
const listReporterRefused = /option '--reporter <id>' argument '([^']*)' is invalid/;
const noFile = "no-e2e-file-has-this-name";
const noFileMatched = `no test file matched ${noFile}`;

function withoutOption(words: readonly string[], option: string, value?: string): string[] {
  const at = words.findIndex((word) => word === option || word.startsWith(`${option}=`));
  if (at === -1) return [...words];
  const takesNext = value !== undefined && words[at] === option && words[at + 1] === value;
  return [...words.slice(0, at), ...words.slice(at + (takesNext ? 2 : 1))];
}

function listableArgumentsOf(runArguments: readonly string[]): string[] {
  let kept = [...runArguments];
  for (let tries = 0; tries < runArguments.length; tries += 1) {
    const said = e2e(["list", noFile, ...kept, "--reporter", "json"]).stderr;
    const unknown = unknownOption.exec(said)?.[1];
    const reporter = listReporterRefused.exec(said)?.[1];
    if (unknown !== undefined) kept = withoutOption(kept, unknown);
    else if (reporter !== undefined) kept = withoutOption(kept, "--reporter", reporter);
    else break;
  }
  return kept;
}

function isPair(value: unknown): value is ListedPair {
  if (typeof value !== "object" || value === null) return false;
  return ["file", "title", "target", "kind"].every(
    (key) => typeof Reflect.get(value, key) === "string",
  );
}

function pairsIn(output: string): ListedPair[] | undefined {
  try {
    const pairs: unknown = Reflect.get(JSON.parse(output), "pairs");
    return Array.isArray(pairs) && pairs.every(isPair) ? pairs : undefined;
  } catch {
    return undefined;
  }
}

function listed(args: readonly string[]): E2eListing {
  const run = e2e(["list", ...args, "--reporter", "json"]);
  const pairs = run.status === 0 ? pairsIn(run.stdout) : undefined;
  return pairs === undefined ? { refused: `${run.stderr}${run.stdout}`.trim() } : { pairs };
}

export function e2eListing(listArguments: readonly string[]): E2eListing {
  return listed(listArguments);
}

const stateSelections = ["--last-failed", "--changed-since", "--shard", "--pass-with-no-tests"];

type E2eSelection = { files: string[] } | { why: string };

export function e2eSelectionOf(runArguments: readonly string[]): E2eSelection {
  const state = stateSelections.find((flag) =>
    runArguments.some((word) => word === flag || word.startsWith(`${flag}=`)),
  );
  if (state !== undefined) {
    return {
      why: `whose ${state} selects tests by the state of a run, not by the files it names. Drop it.`,
    };
  }
  const listable = listableArgumentsOf(runArguments);
  const besideNoFile = listed([noFile, ...listable]);
  if ("refused" in besideNoFile && besideNoFile.refused.includes(noFileMatched)) {
    return { why: "which names no e2e file, so it runs every e2e test. Name the files it runs." };
  }
  const listing = listed(listable);
  if ("refused" in listing) {
    return { why: `which selects no test: ${listing.refused.split("\n")[0]}` };
  }
  const files = [...new Set(listing.pairs.map(({ file }) => file))];
  return files.length === 0 ? { why: "which selects no test." } : { files };
}
