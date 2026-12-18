import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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

export type AgentsSources = {
  readonly page: string;
  readonly rules: ReadonlyMap<string, string>;
};

function ruleFileProblems(file: string, text: string): string[] {
  const path = `${rulesFolder}/${file}`;
  const id = ruleFileName.exec(file)?.[1];
  if (id === undefined) {
    return [`${path}: not a rule file. Name each rule's file <id>.md.`];
  }
  const lines = text.replace(/\n$/, "").split("\n");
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
  ];
}

export function agentsMarkdownOf({ page, rules }: AgentsSources): {
  readonly markdown: string;
  readonly problems: readonly string[];
} {
  const idOf = (file: string): string => ruleFileName.exec(file)?.[1] ?? file;
  const files = [...rules.keys()].toSorted((a, b) => (idOf(a) < idOf(b) ? -1 : 1));
  const problems = [
    ...pageProblems(page),
    ...files.flatMap((file) => ruleFileProblems(file, rules.get(file) ?? "")),
  ];
  const rows = files.map((file) => (rules.get(file) ?? "").replace(/\n$/, ""));
  const table = [generatedNote, "", ...tableHead, ...rows].join("\n");
  return { markdown: page.replace(tableMarker, () => table), problems };
}

export function readAgentsSources(): AgentsSources {
  const folder = join(repositoryRoot, rulesFolder);
  const files = readdirSync(folder).filter((file) => file !== pageFile);
  return {
    page: readFileSync(join(folder, pageFile), "utf8"),
    rules: new Map(files.map((file) => [file, readFileSync(join(folder, file), "utf8")])),
  };
}

export function agentsSourcesOf(markdown: string): AgentsSources {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.startsWith("|"));
  if (start === -1) throw new Error(`${agentsFile} has no rules table to split.`);
  let end = start;
  while (lines[end]?.startsWith("|") === true) end += 1;
  const [header, separator, ...rows] = lines.slice(start, end);
  if (header !== tableHead[0] || separator !== tableHead[1]) {
    throw new Error(
      `${agentsFile}:${start + 1}: the table must start with \`${tableHead.join("` and `")}\`.`,
    );
  }
  const before = lines.slice(0, start);
  const intro =
    before.at(-2) === generatedNote && before.at(-1) === "" ? before.slice(0, -2) : before;
  const rules = rows.map((row, index): [string, string] => {
    const id = leadingId.exec(row)?.[1] ?? "";
    if (id === "") throw new Error(`${agentsFile}:${start + 3 + index}: a row with no id.`);
    return [`${id}.md`, `${row}\n`];
  });
  return {
    page: [...intro, tableMarker, ...lines.slice(end)].join("\n"),
    rules: new Map(rules),
  };
}

function writeAgentsSources({ page, rules }: AgentsSources): void {
  const folder = join(repositoryRoot, rulesFolder);
  for (const file of readdirSync(folder)) {
    if (file !== pageFile && !rules.has(file)) rmSync(join(folder, file));
  }
  writeFileSync(join(folder, pageFile), page);
  for (const [file, text] of rules) writeFileSync(join(folder, file), text);
}

if (import.meta.main) {
  if (process.argv.includes("--split")) {
    writeAgentsSources(agentsSourcesOf(readFileSync(join(repositoryRoot, agentsFile), "utf8")));
  }
  const { markdown, problems } = agentsMarkdownOf(readAgentsSources());
  if (problems.length > 0) {
    process.stderr.write(`${problems.join("\n")}\n`);
    process.exit(1);
  }
  writeFileSync(join(repositoryRoot, agentsFile), markdown);
}
