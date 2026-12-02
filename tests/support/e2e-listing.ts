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

export type E2eRefusal =
  | { kind: "optionNotTaken"; option: string }
  | { kind: "optionWithoutValue"; option: string }
  | { kind: "reporterNotShipped"; reporter: string }
  | { kind: "namesNoFile" }
  | { kind: "directory"; word: string }
  | { kind: "notAnE2eFile"; word: string }
  | { kind: "listRefused"; said: string }
  | { kind: "selectsNothing" };

type E2eSelection = { files: string[] } | { refusal: E2eRefusal };

const shippedReporters = Object.keys(reporterFactories);
const optionsTaken = ["--target", "--grep", "--reporter"];

export function whyRefused(refusal: E2eRefusal): string {
  switch (refusal.kind) {
    case "optionNotTaken":
      return `whose ${refusal.option} is no option an e2e mutation command takes: it takes e2e files, --target, --grep and --reporter. Drop it.`;
    case "optionWithoutValue":
      return `whose ${refusal.option} has no value.`;
    case "reporterNotShipped":
      return `whose --reporter ${refusal.reporter} is no reporter e2e ships: ${shippedReporters.join(", ")}.`;
    case "namesNoFile":
      return "which names no e2e file, so it runs every e2e test. Name the files it runs.";
    case "directory":
      return `whose ${refusal.word} is a directory, so it runs every e2e file under it. Name the files it runs.`;
    case "notAnE2eFile":
      return `whose ${refusal.word} names no e2e file.`;
    case "listRefused":
      return `which selects no test: ${refusal.said.split("\n")[0]}`;
    case "selectsNothing":
      return "which selects no test.";
  }
}

type Parsed = { files: string[]; listed: string[] } | { refusal: E2eRefusal };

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
    if (!optionsTaken.includes(option)) return { refusal: { kind: "optionNotTaken", option } };
    const value = inline ?? runArguments[index + 1];
    if (value === undefined) return { refusal: { kind: "optionWithoutValue", option } };
    const words = inline === undefined ? [word, value] : [word];
    if (inline === undefined) index += 1;
    if (option !== "--reporter") {
      listed.push(...words);
      continue;
    }
    const reporter = value.split(",").find((id) => !shippedReporters.includes(id));
    if (reporter !== undefined) return { refusal: { kind: "reporterNotShipped", reporter } };
  }
  return { files, listed };
}

function isDirectory(word: string): boolean {
  return statSync(join(repositoryRoot, word), { throwIfNoEntry: false })?.isDirectory() ?? false;
}

export function e2eSelectionOf(runArguments: readonly string[]): E2eSelection {
  const parsed = parsedCommandOf(runArguments);
  if ("refusal" in parsed) return parsed;
  const { files, listed } = parsed;
  if (files.length === 0) return { refusal: { kind: "namesNoFile" } };
  const directory = files.find(isDirectory);
  if (directory !== undefined) return { refusal: { kind: "directory", word: directory } };
  const notAFile = files.find((word) => "refused" in e2eListing([word]));
  if (notAFile !== undefined) return { refusal: { kind: "notAnE2eFile", word: notAFile } };
  const listing = e2eListing(listed);
  if ("refused" in listing) return { refusal: { kind: "listRefused", said: listing.refused } };
  const selected = [...new Set(listing.pairs.map(({ file }) => file))];
  return selected.length === 0 ? { refusal: { kind: "selectsNothing" } } : { files: selected };
}
