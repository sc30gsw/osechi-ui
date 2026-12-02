import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import { join } from "node:path";
import * as reporterFactories from "e2e/reporters";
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

export function e2eListing(args: readonly string[]): E2eListing {
  const run = e2e(["list", ...args, "--reporter", "json"]);
  const pairs = run.status === 0 ? pairsIn(run.stdout) : undefined;
  return pairs === undefined ? { refused: `${run.stderr}${run.stdout}`.trim() } : { pairs };
}

type E2eSelection = { files: string[] } | { why: string };

const shippedReporters = Object.keys(reporterFactories);
const optionsTaken = ["--target", "--grep", "--reporter"];

type Parsed = { files: string[]; listed: string[] } | { why: string };

function parsedCommandOf(runArguments: readonly string[]): Parsed {
  const files: string[] = [];
  const listed: string[] = [];
  for (let index = 0; index < runArguments.length; index += 1) {
    const word = runArguments[index] ?? "";
    if (!word.startsWith("-")) {
      files.push(word);
      listed.push(word);
      continue;
    }
    const [option = "", inline] = word.split(/=(.*)/s);
    if (!optionsTaken.includes(option)) {
      return {
        why: `whose ${option} is no option an e2e mutation command takes: it takes e2e files, --target, --grep and --reporter. Drop it.`,
      };
    }
    const value = inline ?? runArguments[index + 1];
    if (value === undefined) return { why: `whose ${option} has no value.` };
    const words = inline === undefined ? [word, value] : [word];
    if (inline === undefined) index += 1;
    if (option !== "--reporter") {
      listed.push(...words);
      continue;
    }
    const unknown = value.split(",").find((id) => !shippedReporters.includes(id));
    if (unknown !== undefined) {
      return {
        why: `whose --reporter ${unknown} is no reporter e2e ships: ${shippedReporters.join(", ")}.`,
      };
    }
  }
  return { files, listed };
}

export function e2eSelectionOf(runArguments: readonly string[]): E2eSelection {
  const parsed = parsedCommandOf(runArguments);
  if ("why" in parsed) return parsed;
  const { files, listed } = parsed;
  if (files.length === 0) {
    return { why: "which names no e2e file, so it runs every e2e test. Name the files it runs." };
  }
  const directory = files.find(
    (word) =>
      statSync(join(repositoryRoot, word), { throwIfNoEntry: false })?.isDirectory() ?? false,
  );
  if (directory !== undefined) {
    return {
      why: `whose ${directory} is a directory, so it runs every e2e file under it. Name the files it runs.`,
    };
  }
  const notAFile = files.find((word) => "refused" in e2eListing([word]));
  if (notAFile !== undefined) return { why: `whose ${notAFile} names no e2e file.` };
  const listing = e2eListing(listed);
  if ("refused" in listing) {
    return { why: `which selects no test: ${listing.refused.split("\n")[0]}` };
  }
  const selected = [...new Set(listing.pairs.map(({ file }) => file))];
  return selected.length === 0 ? { why: "which selects no test." } : { files: selected };
}
