import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gitRun } from "#/scripts/git.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export const agentsFile = "AGENTS.md";
export const rulesFolder = ".agents/rules";
export const pageFile = "_page.md";
export const writeCommand = "node scripts/agents-md.ts";
export const tableMarker = `<!-- ${writeCommand} puts the rules table here: one row for each file in ${rulesFolder}, sorted by id. -->`;
const generatedNote = `<!-- ${writeCommand} writes this file. Edit a rule in ${rulesFolder}/<id>.md and the text around the table in ${rulesFolder}/${pageFile}, then run it. -->`;
const tableHead = ["| Id | Rule | Level | Enforced by |", "| --- | --- | --- | --- |"];
const ruleFileName = /^(.+)\.md$/;
const leadingId = /^\| *([^|]*?) *\|/;
const conflictMarker = /^(<{7}|>{7})( |$)/;

export type AgentsSources = {
  readonly page: string;
  readonly rules: ReadonlyMap<string, string>;
  readonly folders?: readonly string[];
};

function ruleFileProblems(file: string, text: string): string[] {
  const path = `${rulesFolder}/${file}`;
  const id = ruleFileName.exec(file)?.[1];
  if (id === undefined) {
    return [`${path}: not a rule file. Name each rule's file <id>.md.`];
  }
  const lines = text.replace(/\n$/, "").split("\n");
  if (text.includes("\r") || (text.trim() !== "" && !text.endsWith("\n"))) {
    return [
      `${path}: not in the form the script writes. A rule file ends its one line with a single LF and holds no CR.`,
    ];
  }
  if (text.trim() === "") {
    return [
      `${path}: empty. A rule file holds its rule's row, \`| ${id} | Rule | Level | Enforced by |\`, as one line.`,
    ];
  }
  if (lines.length !== 1) {
    return [`${path}: holds ${lines.length} lines. A rule file holds its rule's row as one line.`];
  }
  const rowId = leadingId.exec(lines[0] ?? "")?.[1];
  return rowId === id
    ? []
    : [
        `${path}: its row's id is \`${rowId ?? ""}\`, not \`${id}\`. The file is named for its rule's id: rename it or fix the id.`,
      ];
}

function pageProblems(page: string): string[] {
  const path = `${rulesFolder}/${pageFile}`;
  const lines = page.split("\n");
  const markers = lines.filter((line) => line === tableMarker).length;
  return [
    ...(markers === 1
      ? []
      : [
          `${path}: holds the table marker ${markers} times, not once. Keep the line \`${tableMarker}\` where the table goes.`,
        ]),
    ...(lines.some((line) => line.startsWith("|"))
      ? [`${path}: holds a table row. Put each rule in ${rulesFolder}/<id>.md.`]
      : []),
    ...(lines.some((line) => conflictMarker.test(line))
      ? [
          `${path}: holds conflict markers. Keep the text of both sides that belongs, and delete the marker lines.`,
        ]
      : []),
  ];
}

export function agentsMarkdownOf({ page, rules, folders = [] }: AgentsSources): {
  readonly markdown: string;
  readonly problems: readonly string[];
} {
  const idOf = (file: string): string => ruleFileName.exec(file)?.[1] ?? file;
  const files = [...rules.keys()].toSorted((a, b) => (idOf(a) < idOf(b) ? -1 : 1));
  const problems = [
    ...folders.map(
      (folder) =>
        `${rulesFolder}/${folder}: a folder. ${rulesFolder} holds only rule files and ${pageFile}.`,
    ),
    ...pageProblems(page),
    ...files.flatMap((file) => ruleFileProblems(file, rules.get(file) ?? "")),
  ];
  const rows = files.map((file) => (rules.get(file) ?? "").replace(/\n$/, ""));
  const table = [generatedNote, "", ...tableHead, ...rows].join("\n");
  return { markdown: page.replace(tableMarker, () => table), problems };
}

export function readAgentsSources(): AgentsSources {
  const folder = join(repositoryRoot, rulesFolder);
  const entries = readdirSync(folder, { withFileTypes: true }).filter(
    (entry) => entry.name !== pageFile,
  );
  return {
    page: readFileSync(join(folder, pageFile), "utf8"),
    rules: new Map(
      entries
        .filter((entry) => entry.isFile())
        .map((entry) => [entry.name, readFileSync(join(folder, entry.name), "utf8")]),
    ),
    folders: entries.filter((entry) => !entry.isFile()).map((entry) => entry.name),
  };
}

export function handEditedRowsOf(
  existing: string,
  rules: ReadonlyMap<string, string>,
  history: {
    readonly staged: (file: string) => string | undefined;
    readonly stored: (text: string) => boolean;
  },
): string[] {
  const rows = existing
    .split(/\r?\n/)
    .filter((line) => line.startsWith("|") && !tableHead.includes(line) && leadingId.test(line));
  return rows.flatMap((row) => {
    const file = `${leadingId.exec(row)?.[1] ?? ""}.md`;
    const own = rules.get(file);
    const unchanged =
      row === own?.replace(/\n$/, "") || history.staged(file) !== own || history.stored(`${row}\n`);
    return unchanged
      ? []
      : [
          `${agentsFile}: the row \`${file.replace(/\.md$/, "")}\` was edited here and not in ${rulesFolder}/${file}, so writing the file would drop the edit. Put the row's text in that file, or delete the row's line from ${agentsFile} to take the file's text, and run ${writeCommand} again.`,
        ];
  });
}

const usage = `usage: ${writeCommand}`;
const fileInPlace = join(repositoryRoot, agentsFile);

function fail(problems: readonly string[]): never {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exit(1);
}

function stagedRule(file: string): string | undefined {
  const run = gitRun(["show", `:${rulesFolder}/${file}`], { cwd: repositoryRoot });
  return run.status === 0 ? run.stdout : undefined;
}

function storedText(text: string): boolean {
  const hashed = gitRun(["hash-object", "--stdin"], {
    cwd: repositoryRoot,
    input: Buffer.from(text),
  });
  return (
    hashed.status === 0 &&
    gitRun(["cat-file", "-e", hashed.stdout.trim()], { cwd: repositoryRoot }).status === 0
  );
}

if (import.meta.main) {
  if (process.argv.length > 2) fail([usage]);
  const existing = existsSync(fileInPlace) ? readFileSync(fileInPlace, "utf8") : "";
  if (existing.split(/\r?\n/).some((line) => conflictMarker.test(line))) {
    fail([
      `${agentsFile} holds conflict markers. Put each row you changed in it into ${rulesFolder}/<id>.md, which \`git diff MERGE_HEAD...HEAD -- ${agentsFile}\` lists while a merge is open, restore the generated file with \`git checkout MERGE_HEAD -- ${agentsFile}\`, and run ${writeCommand} again.`,
    ]);
  }
  const sources = readAgentsSources();
  const { markdown, problems } = agentsMarkdownOf(sources);
  const edited = handEditedRowsOf(existing, sources.rules, {
    staged: stagedRule,
    stored: storedText,
  });
  if (problems.length + edited.length > 0) fail([...problems, ...edited]);
  writeFileSync(fileInPlace, markdown);
}
