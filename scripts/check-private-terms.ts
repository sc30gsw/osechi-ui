#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { gitFailure, gitRun, gitRunBytes } from "#/scripts/git.ts";
import { privateTermsIn, privateTermsVariable } from "#/scripts/private-text.ts";

const filesWhoseHashesLookLikeWords = ["pnpm-lock.yaml"];
const verboseCommitScissors = / -{24} >8 -{24}/;
const nulByte = "\0";
const mask = "***";
const usage = "usage: check-private-terms.ts [--commit <commit message file> | --text <file>]";

type Terms = readonly string[];
type StagedEntry = { readonly oid: string; readonly path: string };

function git(args: readonly string[]): string {
  const run = gitRun(args);
  if (run.status !== 0) throw gitFailure(args, run);
  return run.stdout;
}

function gitAllowingNoMatch(args: readonly string[]): string {
  const run = gitRun(args);
  if (run.status === 1) return "";
  if (run.status !== 0) throw gitFailure(args, run);
  return run.stdout;
}

function lineNumbersNamingATerm(text: string, terms: Terms): number[] {
  return text
    .split("\n")
    .map((line, index) => ({ line: line.toLowerCase(), number: index + 1 }))
    .filter(({ line }) => terms.some((term) => line.includes(term)))
    .map(({ number }) => number);
}

function masked(path: string, terms: Terms): string {
  return terms.reduce(
    (current, term) =>
      current.replace(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), mask),
    path,
  );
}

function messageBeforeScissors(text: string): string {
  const lines = text.split("\n");
  const scissorsAt = lines.findIndex((line) => verboseCommitScissors.test(line));
  return (scissorsAt === -1 ? lines : lines.slice(0, scissorsAt)).join("\n");
}

function stagedEntries(): StagedEntry[] {
  return git(["ls-files", "-s", "-z", "--cached"])
    .split(nulByte)
    .filter((record) => record.length > 0)
    .map((record) => {
      const tab = record.indexOf("\t");
      const [, oid = ""] = record.slice(0, tab).split(" ");
      return { oid, path: record.slice(tab + 1) };
    })
    .filter(({ path }) => !filesWhoseHashesLookLikeWords.includes(path));
}

function contentsOfBatch(output: Buffer, paths: readonly string[]): string[] {
  const contents: string[] = [];
  let offset = 0;
  for (let index = 0; index < paths.length; index += 1) {
    const lineEnd = output.indexOf(0x0a, offset);
    if (lineEnd === -1) throw new Error("git cat-file --batch ended before every staged path");
    const header = output.subarray(offset, lineEnd).toString("utf8");
    if (header.endsWith(" missing")) {
      throw new Error("git cat-file --batch missed a staged path");
    }
    const size = Number(header.slice(header.lastIndexOf(" ") + 1));
    const start = lineEnd + 1;
    const end = start + size;
    contents.push(output.subarray(start, end).toString("utf8"));
    offset = end + 1;
  }
  return contents;
}

function stagedContents(oids: readonly string[]): string[] {
  if (oids.length === 0) return [];
  const args = ["cat-file", "--batch"];
  const run = gitRunBytes(args, {
    input: Buffer.from(`${oids.join("\n")}\n`),
  });
  if (run.status !== 0) {
    throw gitFailure(args, { ...run, stdout: run.stdout.toString("utf8") });
  }
  return contentsOfBatch(run.stdout, oids);
}

function findingsInStagedFiles(terms: Terms): string[] {
  const entries = stagedEntries();
  return stagedContents(entries.map(({ oid }) => oid)).flatMap((content, index) => {
    const path = entries[index]?.path ?? "";
    if (content.includes(nulByte)) return [];
    return lineNumbersNamingATerm(content, terms).map((line) => `${masked(path, terms)}:${line}`);
  });
}

function findingsInFileNames(terms: Terms): string[] {
  return git(["ls-files", "-z"])
    .split(nulByte)
    .filter((path) => lineNumbersNamingATerm(path, terms).length > 0)
    .map((path) => `${masked(path, terms)}: its name`);
}

function findingsInCommitMessages(terms: Terms): string[] {
  const hasCommits = gitAllowingNoMatch(["rev-parse", "--verify", "-q", "HEAD"]).length > 0;
  if (!hasCommits) return [];
  return git(["log", "-z", "--format=%h%n%B"])
    .split(nulByte)
    .filter((record) => record.trim().length > 0)
    .filter(
      (record) => lineNumbersNamingATerm(record.slice(record.indexOf("\n") + 1), terms).length > 0,
    )
    .map((record) => `commit ${record.trim().split("\n")[0]}: its message`);
}

type TextMode = (path: string, terms: Terms) => string[];

const textModes: Readonly<Record<string, TextMode>> = {
  "--commit": (path, terms) => [
    ...(lineNumbersNamingATerm(messageBeforeScissors(readFileSync(path, "utf8")), terms).length > 0
      ? [`${path}: the commit message`]
      : []),
    ...findingsInFileNames(terms),
    ...findingsInStagedFiles(terms),
  ],
  "--text": (path, terms) =>
    lineNumbersNamingATerm(readFileSync(path, "utf8"), terms).map((line) => `${path}:${line}`),
};

const [mode, path, ...extra] = process.argv.slice(2);
if (
  mode !== undefined &&
  (!Object.hasOwn(textModes, mode) || path === undefined || extra.length > 0)
) {
  console.error(usage);
  process.exit(2);
}

const terms = privateTermsIn(process.env[privateTermsVariable]);
if (terms.length === 0) {
  console.error(`private-term check skipped: ${privateTermsVariable} is not set.`);
  process.exit(0);
}

const findings =
  mode === undefined
    ? [
        ...findingsInFileNames(terms),
        ...findingsInStagedFiles(terms),
        ...findingsInCommitMessages(terms),
      ]
    : textModes[mode](path, terms);
for (const finding of findings) console.error(`${finding}: names a private term. Remove it.`);
process.exit(findings.length === 0 ? 0 : 1);
