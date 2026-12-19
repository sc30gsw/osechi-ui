import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, globSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, matchesGlob, relative } from "node:path";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { descendants, parseText, ts } from "#/scripts/syntax.ts";

export const verificationSkillPrefix = "verify-";
export const formalSkillPrefix = `${verificationSkillPrefix}formal-`;
export const featureMapIndex = "features/README.md";
export const coveredCodeHeader = "Covered code";
const pathsReachingTheMapHeading = "A change to any of these reaches this map";
const listedPath = /^- `([^`]+)`$/;

export function pathsReachingTheMap(index: string): string[] {
  const section = parseMarkdown(index).sections.find(
    ({ level, heading }) => level === 2 && heading === pathsReachingTheMapHeading,
  );
  return (section?.prose ?? []).flatMap((line) => {
    const path = listedPath.exec(line.trim())?.[1];
    return path === undefined ? [] : [path];
  });
}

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

export function coveredCellsOf(text: string): string[][] {
  const rows = text.split("\n").map((line) => (line.startsWith("| ") ? line : undefined));
  return rows.flatMap((row, index) => {
    if (row === undefined || row.startsWith("| ---")) return [];
    const header = rows.slice(0, index + 1).findLastIndex((line) => line === undefined) + 1;
    if (header === index) return [];
    const cells = (rows[header] ?? "").replace(/^\| | \|$/g, "").split(" | ");
    const found = cells.indexOf(coveredCodeHeader);
    if (found === -1) return [];
    return [[...(row.split(" | ")[found] ?? "").matchAll(backticked)].map(([, path]) => path)];
  });
}

export function coversPath(listed: string, path: string): boolean {
  if (globCharacter.test(listed)) return matchesGlob(path, listed);
  return path === listed || path.startsWith(`${listed}/`);
}

type VerificationSkillKind = "app" | "check" | "formal";

export function verificationSkillKind(directory: string): VerificationSkillKind | undefined {
  const name = basename(directory);
  if (name.startsWith(formalSkillPrefix)) return "formal";
  if (!name.startsWith(verificationSkillPrefix)) return undefined;
  return existsSync(join(directory, featureMapIndex)) ? "app" : "check";
}

export function checkSkillNames(root: string): string[] {
  const skillsRoot = join(root, ".agents/skills");
  return readdirSync(skillsRoot)
    .filter((name) => {
      const directory = join(skillsRoot, name);
      const kind = verificationSkillKind(directory);
      return (
        (kind === "check" || kind === "formal") &&
        existsSync(join(directory, "SKILL.md")) &&
        existsSync(join(directory, "checks.ts"))
      );
    })
    .sort();
}

export function skillDocuments(
  directory: string,
  pattern = "**/*.md",
): { file: string; path: string; text: string }[] {
  return globSync(pattern, { cwd: directory })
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

export function trackedIgnoredFilesIn(root: string): string[] {
  const { status, stdout } = spawnSync(
    "git",
    ["ls-files", "-ci", "--exclude-per-directory=.gitignore", "-z"],
    {
      cwd: root,
      encoding: "utf8",
    },
  );
  if (status !== 0) throw new Error(`git ls-files in ${root} ended with status ${status}.`);
  return stdout.split("\0").filter(Boolean);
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

export function coveredCodeHeaderProblems(name: string, text: string, root: string): string[] {
  const self = `.agents/skills/${name}/checks.ts`;
  const covered = coveredEntriesOf(text, root, name).filter((entry) => entry !== self);
  return covered.length > 0
    ? []
    : [
        `.agents/skills/${name}/SKILL.md: its Covered code table has no "${coveredCodeHeader}" column header, so coveredEntriesOf finds only checks.ts. Name the column "${coveredCodeHeader}".`,
      ];
}

const drivenTestFile = /`([^`\n]+\/[^`\n]+\.(?:test|e2e)\.tsx?)`\s+drives\s+/g;
const quotedTitle = /^"([^"\n]+)"/;
const chainedTitle = /^\s+and\s+"([^"\n]+)"/;
const testCalls = new Set(["test", "it", "describe"]);

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function testCallName(callee: ts.Expression): string | undefined {
  if (ts.isIdentifier(callee)) return callee.text;
  if (ts.isPropertyAccessExpression(callee)) return testCallName(callee.expression);
  if (ts.isCallExpression(callee)) return testCallName(callee.expression);
  return undefined;
}

function titleMatcherOf(node: ts.Expression): RegExp | undefined {
  if (ts.isStringLiteralLikeNode(node)) {
    const pattern = node.text.split("%s").map(escapeRegExp).join(".+");
    return new RegExp(`^${pattern}$`);
  }
  if (ts.isTemplateExpression(node)) {
    const parts = [
      escapeRegExp(node.head.text),
      ...node.templateSpans.map((span) => `.+${escapeRegExp(span.literal.text)}`),
    ];
    return new RegExp(`^${parts.join("")}$`);
  }
  return undefined;
}

function isTestCall(name: string): boolean {
  return testCalls.has(name) || name.endsWith("Test");
}

function declaredTestTitlesIn(file: string, source: string): RegExp[] {
  const ast = parseText(source, file);
  const matchers: RegExp[] = [];
  for (const node of descendants(ast)) {
    if (!ts.isCallExpression(node) || node.arguments.length === 0) continue;
    const name = testCallName(node.expression);
    if (name === undefined || !isTestCall(name)) continue;
    const first = node.arguments[0];
    if (first === undefined) continue;
    const matcher = titleMatcherOf(first);
    if (matcher !== undefined) matchers.push(matcher);
  }
  return matchers;
}

function drivenTitlesOn(line: string): { file: string; title: string }[] {
  const matches = [...line.matchAll(drivenTestFile)];
  return matches.flatMap((match, index) => {
    const file = match[1];
    if (file === undefined) return [];
    const start = (match.index ?? 0) + match[0].length;
    const end = matches[index + 1]?.index ?? line.length;
    let rest = line.slice(start, end);
    const first = quotedTitle.exec(rest);
    if (first?.[1] === undefined) return [];
    const titles = [first[1]];
    rest = rest.slice(first[0].length);
    for (
      let next = chainedTitle.exec(rest);
      next?.[1] !== undefined;
      next = chainedTitle.exec(rest)
    ) {
      titles.push(next[1]);
      rest = rest.slice(next[0].length);
    }
    return titles.map((title) => ({ file, title }));
  });
}

function titleMatchesDeclared(title: string, declared: readonly RegExp[]): boolean {
  const sample = title.replaceAll("%s", "placeholder");
  return declared.some((matcher) => matcher.test(title) || matcher.test(sample));
}

export function featureTestTitleProblems(
  document: string,
  text: string,
  readTest: (path: string) => string | undefined,
): string[] {
  const cache = new Map<string, RegExp[] | undefined>();
  const titlesOf = (file: string): RegExp[] | undefined => {
    if (cache.has(file)) return cache.get(file);
    const source = readTest(file);
    const matchers = source === undefined ? undefined : declaredTestTitlesIn(file, source);
    cache.set(file, matchers);
    return matchers;
  };
  return text.split("\n").flatMap((line, index) =>
    drivenTitlesOn(line).flatMap(({ file, title }) => {
      const declared = titlesOf(file);
      if (declared === undefined || titleMatchesDeclared(title, declared)) return [];
      return [
        `${document}:${index + 1}: names "${title}" in ${file}, which does not declare that test. Point at the file that holds it, or update the title.`,
      ];
    }),
  );
}
