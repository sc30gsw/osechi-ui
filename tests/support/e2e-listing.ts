import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { repositoryRoot } from "#/tests/support/workspace.ts";

export type ListedPair = { file: string; title: string; target: string; kind: string };
export type E2eListing = { pairs: readonly ListedPair[] } | { refused: string };

type OptionValue = "none" | "required" | "optional";

const optionLine = /^\s+(?:(-\w), )?(--[\w-]+)(?: (<[^>]+>|\[[^\]]+\]))?/;

function e2e(args: readonly string[]): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(join(repositoryRoot, "node_modules/.bin/e2e"), args, {
    cwd: repositoryRoot,
    encoding: "utf8",
    env: { ...process.env, E2E_TELEMETRY_DISABLED: "1" },
  });
}

function optionsOf(command: string): ReadonlyMap<string, OptionValue> {
  const options = new Map<string, OptionValue>();
  for (const line of e2e([command, "--help"]).stdout.split("\n")) {
    const [, short, long, value] = optionLine.exec(line) ?? [];
    if (long === undefined) continue;
    const kind: OptionValue =
      value === undefined ? "none" : value.startsWith("<") ? "required" : "optional";
    options.set(long, kind);
    if (short !== undefined) options.set(short, kind);
  }
  return options;
}

const helpOf = new Map<string, ReadonlyMap<string, OptionValue>>();

function cachedOptionsOf(command: string): ReadonlyMap<string, OptionValue> {
  const known = helpOf.get(command) ?? optionsOf(command);
  helpOf.set(command, known);
  return known;
}

export function listArgumentsOf(runArguments: readonly string[]): string[] {
  const run = cachedOptionsOf("run");
  const list = cachedOptionsOf("list");
  const kept: string[] = [];
  for (let index = 0; index < runArguments.length; index += 1) {
    const word = runArguments[index];
    const flag = word.split("=")[0];
    const value = run.get(flag);
    if (value === undefined || list.has(flag)) {
      kept.push(word);
      continue;
    }
    const next = runArguments[index + 1];
    const takesNext =
      !word.includes("=") &&
      (value === "required" ||
        (value === "optional" && next !== undefined && !next.startsWith("-")));
    if (takesNext) index += 1;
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

export function e2eListing(runArguments: readonly string[]): E2eListing {
  const listed = e2e(["list", ...listArgumentsOf(runArguments), "--reporter", "json"]);
  const pairs = listed.status === 0 ? pairsIn(listed.stdout) : undefined;
  return pairs === undefined ? { refused: `${listed.stderr}${listed.stdout}`.trim() } : { pairs };
}

const pathLike = /^[^-].*[./]/;
const leadingDotSlash = /^\.\//;
export const stateSelections = [
  "--last-failed",
  "--changed-since",
  "--shard",
  "--pass-with-no-tests",
];

export type E2eSelection = { files: string[] } | { why: string };

export function e2eSelectionOf(
  runArguments: readonly string[],
  select: (args: readonly string[]) => E2eListing = e2eListing,
): E2eSelection {
  const state = stateSelections.find((flag) =>
    runArguments.some((word) => word === flag || word.startsWith(`${flag}=`)),
  );
  if (state !== undefined) {
    return {
      why: `whose ${state} selects tests by the state of a run, not by the files it names. Drop it.`,
    };
  }
  const listing = select(runArguments);
  if ("refused" in listing)
    return { why: `which selects no test: ${listing.refused.split("\n")[0]}` };
  const files = [...new Set(listing.pairs.map(({ file }) => file))];
  if (files.length === 0) return { why: "which selects no test." };
  const namesAFile = runArguments.some(
    (word) =>
      pathLike.test(word) && files.some((file) => file.includes(word.replace(leadingDotSlash, ""))),
  );
  return namesAFile
    ? { files }
    : { why: "which names no e2e file, so it runs every e2e test. Name the files it runs." };
}
