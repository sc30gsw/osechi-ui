import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  agentsFile,
  agentsMarkdownOf,
  handEditedRowsOf,
  pageFile,
  readAgentsSources,
  rulesFolder,
  tableMarker,
  writeCommand,
  type AgentsSources,
} from "#/scripts/agents-md.ts";
import { rulesOf } from "#/scripts/rules-table.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const page = ["# AGENTS.md", "", "Intro.", "", tableMarker, ""].join("\n");
const row = (id: string): string => `| ${id} | A rule. | test | \`tests/a.test.ts\`. |\n`;

function sources(rules: Record<string, string>, ownPage = page): AgentsSources {
  return { page: ownPage, rules: new Map(Object.entries(rules)) };
}

test(
  `${agentsFile} is what ${writeCommand} writes from ${rulesFolder}, one file per rule`,
  { tags: ["rule:agents-md-generated"] },
  () => {
    const { markdown, problems } = agentsMarkdownOf(readAgentsSources());
    expect(problems).toEqual([]);
    expect(
      readFileSync(join(repositoryRoot, agentsFile), "utf8"),
      `${agentsFile} differs from what ${writeCommand} writes. Edit the rule's file in ${rulesFolder}, or ${rulesFolder}/${pageFile} for the text around the table, then run ${writeCommand}.`,
    ).toBe(markdown);
  },
);

test("the rows come out sorted by id, as the table rulesOf parses", () => {
  const { markdown, problems } = agentsMarkdownOf(
    sources({
      "b-rule.md": row("b-rule"),
      "a-rule-2.md": row("a-rule-2"),
      "a-rule.md": row("a-rule"),
    }),
  );
  expect(problems).toEqual([]);
  expect(rulesOf(markdown).rules.map(({ id }) => id)).toEqual(["a-rule", "a-rule-2", "b-rule"]);
  expect(markdown.startsWith("# AGENTS.md\n\nIntro.\n\n<!-- ")).toBe(true);
});

test.each([
  ["an empty rule file", { "a-rule.md": "" }, `${rulesFolder}/a-rule.md: empty.`],
  [
    "a rule file of two lines",
    { "a-rule.md": row("a-rule") + row("b-rule") },
    `${rulesFolder}/a-rule.md: holds 2 lines.`,
  ],
  [
    "a row whose id is not its file name",
    { "a-rule.md": row("b-rule") },
    `${rulesFolder}/a-rule.md: its row's id is \`b-rule\`, not \`a-rule\`.`,
  ],
  [
    "a file that is not markdown",
    { "a-rule.txt": row("a-rule") },
    `${rulesFolder}/a-rule.txt: not a rule file.`,
  ],
])("%s fails, naming the file", (_, rules, problem) => {
  expect(agentsMarkdownOf(sources(rules)).problems).toEqual([expect.stringContaining(problem)]);
});

test("a page with no table marker, or with a table row, fails, naming the page", () => {
  expect(agentsMarkdownOf(sources({}, "# AGENTS.md\n")).problems).toEqual([
    expect.stringContaining(`${rulesFolder}/${pageFile}: holds the table marker 0 times`),
  ]);
  expect(agentsMarkdownOf(sources({}, `${page}${row("a-rule")}`)).problems).toEqual([
    expect.stringContaining(`${rulesFolder}/${pageFile}: holds a table row.`),
  ]);
});

test("a rule file with CRLF or no final line break fails, naming the file", () => {
  expect(
    agentsMarkdownOf(sources({ "a-rule.md": row("a-rule").replace("\n", "\r\n") })).problems,
  ).toEqual([
    expect.stringContaining(`${rulesFolder}/a-rule.md: not in the form the script writes.`),
  ]);
  expect(agentsMarkdownOf(sources({ "a-rule.md": row("a-rule").trimEnd() })).problems).toEqual([
    expect.stringContaining(`${rulesFolder}/a-rule.md: not in the form the script writes.`),
  ]);
});

test("a page with conflict markers fails, naming the page", () => {
  expect(
    agentsMarkdownOf(sources({}, `${page}<<<<<<< HEAD\nA\n=======\nB\n>>>>>>> main\n`)).problems,
  ).toEqual([expect.stringContaining(`${rulesFolder}/${pageFile}: holds conflict markers.`)]);
});

test("a row edited in AGENTS.md and not in its rule file is named, a row that lags behind its rule file is not", () => {
  const rules = new Map([["a-rule.md", row("a-rule")]]);
  const reworded = row("a-rule").replace("A rule.", "A reworded rule.").trimEnd();
  const table = (...rows: string[]): string =>
    ["| Id | Rule | Level | Enforced by |", "| --- | --- | --- | --- |", ...rows].join("\r\n");
  const unedited = (file: string): string | undefined => rules.get(file);
  expect(
    handEditedRowsOf(table(reworded, row("b-rule").trimEnd()), rules, {
      staged: unedited,
      stored: () => false,
    }),
  ).toEqual([
    expect.stringContaining("the row `a-rule` was edited here and not in .agents/rules/a-rule.md"),
    expect.stringContaining("the row `b-rule` was edited here and not in .agents/rules/b-rule.md"),
  ]);
  expect(
    handEditedRowsOf(table(row("a-rule").trimEnd()), rules, {
      staged: unedited,
      stored: () => false,
    }),
  ).toEqual([]);
  const editedRuleFile = (file: string): string | undefined =>
    file === "a-rule.md" ? row("a-rule").replace("A rule.", "An older rule.") : undefined;
  expect(
    handEditedRowsOf(table(reworded), rules, { staged: editedRuleFile, stored: () => false }),
  ).toEqual([]);
  const newer = new Map([["a-rule.md", row("a-rule").replace("A rule.", "B rule.")]]);
  const lagging = (stored: boolean) => ({
    staged: (file: string) => newer.get(file),
    stored: () => stored,
  });
  expect(handEditedRowsOf(table(row("a-rule").trimEnd()), newer, lagging(true))).toEqual([]);
  expect(handEditedRowsOf(table(row("a-rule").trimEnd()), newer, lagging(false))).toEqual([
    expect.stringContaining("the row `a-rule` was edited here"),
  ]);
  expect(
    handEditedRowsOf(table(row("b-rule").trimEnd()), rules, {
      staged: () => row("b-rule"),
      stored: () => false,
    }),
  ).toEqual([]);
});

test("a folder in the rules folder fails, naming it", () => {
  expect(agentsMarkdownOf({ ...sources({}), folders: ["a-rule.md"] }).problems).toEqual([
    expect.stringContaining(`${rulesFolder}/a-rule.md: a folder.`),
  ]);
});

test("a page that underlines a heading with seven equals signs holds no conflict marker", () => {
  expect(agentsMarkdownOf(sources({}, `${page}Title\n=======\n`)).problems).toEqual([]);
});
