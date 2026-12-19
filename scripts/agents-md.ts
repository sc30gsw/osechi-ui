import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
const conflictMarker = /^(<{7}|={7}|>{7})( |$)/;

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
  const entries = readdirSync(folder, { withFileTypes: true }).filter(
    (entry) => entry.name !== pageFile,
  );
  return {
    page: readFileSync(join(folder, pageFile), "utf8"),
    rules: new Map(
      entries.map((entry) => [
        entry.name,
        entry.isFile() ? readFileSync(join(folder, entry.name), "utf8") : "",
      ]),
    ),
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
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
      throw new Error(`${agentsFile}:${start + 3 + index}: the id \`${id}\` is not kebab case.`);
    }
    return [`${id}.md`, `${row}\n`];
  });
  const ids = rules.map(([file]) => file);
  const repeated = ids.find((file, index) => ids.indexOf(file) !== index);
  if (repeated !== undefined) {
    throw new Error(`${agentsFile}: two rows have the id \`${repeated.replace(/\.md$/, "")}\`.`);
  }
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

export function replacedRowsOf(existing: string, rules: ReadonlyMap<string, string>): string[] {
  const lines = existing.split("\n");
  const rows = lines.filter(
    (line) => line.startsWith("|") && !tableHead.includes(line) && leadingId.test(line),
  );
  return rows.flatMap((row) => {
    const id = leadingId.exec(row)?.[1] ?? "";
    const own = rules.get(`${id}.md`);
    if (own === undefined) {
      return [
        `${agentsFile}: the row \`${id}\` has no ${rulesFolder}/${id}.md, so the written file drops it. Put it in that file to keep it.`,
      ];
    }
    return own.replace(/\n$/, "") === row
      ? []
      : [
          `${agentsFile}: the row \`${id}\` differs from ${rulesFolder}/${id}.md, so the written file takes the file's text. Put the row's text in that file to keep it.`,
        ];
  });
}

const usage = `usage: ${writeCommand} [--split]`;
const fileInPlace = join(repositoryRoot, agentsFile);

function fail(problems: readonly string[]): never {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exit(1);
}

if (import.meta.main) {
  const flags = process.argv.slice(2);
  if (flags.some((flag) => flag !== "--split") || flags.length > 1) fail([usage]);
  const existing = existsSync(fileInPlace) ? readFileSync(fileInPlace, "utf8") : "";
  if (existing.split("\n").some((line) => conflictMarker.test(line))) {
    fail([
      `${agentsFile} holds conflict markers. Put each row you changed in it into ${rulesFolder}/<id>.md, which \`git diff $(git merge-base HEAD origin/main) HEAD -- ${agentsFile}\` lists, restore the generated file with \`git checkout origin/main -- ${agentsFile}\`, and run ${writeCommand} again.`,
    ]);
  }
  if (flags.includes("--split")) {
    if (existing.includes(generatedNote)) {
      fail([
        `${agentsFile} is already written by ${writeCommand}, so --split has nothing to split: it reads a hand-written table.`,
      ]);
    }
    writeAgentsSources(agentsSourcesOf(existing));
  }
  const sources = readAgentsSources();
  const { markdown, problems } = agentsMarkdownOf(sources);
  if (problems.length > 0) fail(problems);
  if (!flags.includes("--split")) {
    const replaced = replacedRowsOf(existing, sources.rules);
    if (replaced.length > 0) process.stderr.write(`${replaced.join("\n")}\n`);
  }
  writeFileSync(fileInPlace, markdown);
}
