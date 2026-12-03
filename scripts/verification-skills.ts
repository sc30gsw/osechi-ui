import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export const verificationSkillPrefix = "verify-";
export const formalSkillPrefix = `${verificationSkillPrefix}formal-`;
export const featureMapIndex = "features/README.md";
export const coveredCodeHeader = "Covered code";

declare const digestBrand: unique symbol;
export type CoveredDigest = string & { readonly [digestBrand]: true };

const globCharacter = /[*?[\]{}]/;

function pathEntry(entry: string, root: string): boolean {
  return (
    entry.includes("/") ||
    entry.includes(".") ||
    globCharacter.test(entry) ||
    existsSync(join(root, entry))
  );
}

export function coveredEntriesOf(text: string, root: string, skill: string): string[] {
  return [
    ...new Set([
      ...coveredCellsOf(text).flatMap((cell) =>
        cell.flatMap((entry, index) => (index === 0 || pathEntry(entry, root) ? [entry] : [])),
      ),
      `.agents/skills/${skill}/checks.ts`,
    ]),
  ];
}

export function coveredPathsForDigest(text: string, root: string, skill: string): string[] {
  return [
    ...new Set(
      coveredEntriesOf(text, root, skill).flatMap((entry) =>
        globCharacter.test(entry)
          ? globSync(entry, { cwd: root }).filter((file) => statSync(join(root, file)).isFile())
          : [entry],
      ),
    ),
  ];
}

export function coveredDigest(
  paths: readonly string[],
  objectIdAt: (path: string) => string | undefined,
): CoveredDigest {
  const lines = [...paths].sort().map((path) => `${path}\t${objectIdAt(path) ?? "absent"}`);
  return createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 12) as CoveredDigest;
}

const backticked = /`([^`]+)`/g;

function tableColumnMatches(text: string, fallbackFirstColumn: boolean): string[][] {
  const rows = text.split("\n").map((line) => (line.startsWith("| ") ? line : undefined));
  return rows.flatMap((row, index) => {
    if (row === undefined || row.startsWith("| ---")) return [];
    const header = rows.slice(0, index + 1).findLastIndex((line) => line === undefined) + 1;
    if (header === index) return [];
    const cells = (rows[header] ?? "").replace(/^\| | \|$/g, "").split(" | ");
    const found = cells.indexOf(coveredCodeHeader);
    if (found === -1 && !fallbackFirstColumn) return [];
    const column = found === -1 ? 0 : found;
    return [[...(row.split(" | ")[column] ?? "").matchAll(backticked)].map(([, path]) => path)];
  });
}

export function coveredPathsOf(text: string, root = repositoryRoot): string[] {
  return tableColumnMatches(text, true)
    .flat()
    .filter((path) => existsSync(join(root, path)));
}

export function coveredCellsOf(text: string): string[][] {
  return tableColumnMatches(text, false);
}

function expandBraces(pattern: string): string[] {
  const open = pattern.indexOf("{");
  if (open === -1) return [pattern];
  const close = pattern.indexOf("}", open + 1);
  if (close === -1) return [pattern];
  return pattern
    .slice(open + 1, close)
    .split(",")
    .flatMap((part) => expandBraces(`${pattern.slice(0, open)}${part}${pattern.slice(close + 1)}`));
}

function globSource(pattern: string): string {
  let source = "";
  for (let index = 0; index < pattern.length; index += 1) {
    const character = pattern[index] ?? "";
    if (character === "*") {
      if (pattern[index + 1] === "*") {
        if (pattern[index + 2] === "/") {
          source += "(?:.*/)?";
          index += 2;
        } else {
          source += ".*";
          index += 1;
        }
      } else {
        source += "[^/]*";
      }
    } else if (character === "?") {
      source += "[^/]";
    } else if (character === "[") {
      const close = pattern.indexOf("]", index + 1);
      if (close === -1) source += "\\[";
      else {
        const content = pattern.slice(index + 1, close);
        source += `[${content.startsWith("!") ? `^${content.slice(1)}` : content}]`;
        index = close;
      }
    } else {
      source += character.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
    }
  }
  return source;
}

function matchesGlob(pattern: string, path: string): boolean {
  return expandBraces(pattern).some((expanded) =>
    new RegExp(`^${globSource(expanded)}$`).test(path),
  );
}

export function coversPath(listed: string, path: string): boolean {
  if (globCharacter.test(listed)) return matchesGlob(listed, path);
  return path === listed || path.startsWith(`${listed}/`);
}

type VerificationSkillKind = "app" | "check" | "formal";

export function verificationSkillKind(directory: string): VerificationSkillKind | undefined {
  const name = basename(directory);
  if (name.startsWith(formalSkillPrefix)) return "formal";
  if (!name.startsWith(verificationSkillPrefix)) return undefined;
  return existsSync(join(directory, featureMapIndex)) ? "app" : "check";
}

export function skillDocuments(directory: string): { file: string; path: string; text: string }[] {
  return globSync("**/*.md", { cwd: directory })
    .sort()
    .map((file) => ({
      file,
      path: relative(repositoryRoot, join(directory, file)),
      text: readFileSync(join(directory, file), "utf8"),
    }));
}

type BuildOutput = { folder: string; script: string };

export const buildOutputs: readonly BuildOutput[] = [
  { folder: "packages/core/dist", script: "build" },
  { folder: "apps/playground/dist", script: "build" },
  { folder: "apps/storybook/dist", script: "build-storybook" },
];

export function ignoredByGit(root: string, path: string): boolean {
  const { status } = spawnSync("git", ["check-ignore", "-q", "--", path], { cwd: root });
  if (status !== 0 && status !== 1)
    throw new Error(`git check-ignore ${path} in ${root} ended with status ${status}.`);
  return status === 0;
}

function trackedPathsIn(root: string): Set<string> {
  const { stdout } = spawnSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" });
  const files = stdout.split("\0").filter(Boolean);
  return new Set(
    files.flatMap((file) =>
      file.split("/").map((_, end, parts) => parts.slice(0, end + 1).join("/")),
    ),
  );
}

export function namedPathIsThere(
  root: string,
  outputs: readonly BuildOutput[],
): (path: string) => boolean {
  const tracked = trackedPathsIn(root);
  return (named) => {
    const path = named.replace(/\/$/, "");
    if (tracked.has(path) || !ignoredByGit(root, path)) return existsSync(join(root, path));
    return outputs.some(({ folder }) => path === folder || path.startsWith(`${folder}/`));
  };
}
