import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  agentsFile,
  agentsMarkdownOf,
  agentsSourcesOf,
  replacedRowsOf,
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

test(`splitting ${agentsFile} gives back the files it was written from, so ${writeCommand} --split reruns the migration`, () => {
  const committed = readAgentsSources();
  const split = agentsSourcesOf(agentsMarkdownOf(committed).markdown);
  expect(split.page).toBe(committed.page);
  expect(split.rules).toEqual(committed.rules);
});

test("splitting a hand-written table keeps every row and the text after the table", () => {
  const handWritten = [
    "# AGENTS.md",
    "",
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    row("b-rule").trimEnd(),
    row("a-rule").trimEnd(),
    "",
    "After.",
    "",
  ].join("\n");
  const split = agentsSourcesOf(handWritten);
  expect(split.page).toBe(["# AGENTS.md", "", tableMarker, "", "After.", ""].join("\n"));
  expect([...split.rules.keys()]).toEqual(["b-rule.md", "a-rule.md"]);
  const { markdown } = agentsMarkdownOf(split);
  expect(rulesOf(markdown).rules.map(({ id }) => id)).toEqual(["a-rule", "b-rule"]);
  expect(markdown.endsWith("\n\nAfter.\n")).toBe(true);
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

test("a row of the table on disk that the written file drops or replaces is named", () => {
  const rules = new Map([["a-rule.md", row("a-rule")]]);
  const reworded = row("a-rule").replace("A rule.", "A reworded rule.").trimEnd();
  const hand = [
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    reworded,
    row("b-rule").trimEnd(),
  ].join("\n");
  expect(replacedRowsOf(hand, rules)).toEqual([
    expect.stringContaining("the row `a-rule` differs from .agents/rules/a-rule.md"),
    expect.stringContaining("the row `b-rule` has no .agents/rules/b-rule.md"),
  ]);
  expect(replacedRowsOf(`| a-rule | A rule. | test | \`tests/a.test.ts\`. |\n`, rules)).toEqual([]);
});

test("splitting a table with an id that is not kebab case or is repeated throws", () => {
  const head = ["| Id | Rule | Level | Enforced by |", "| --- | --- | --- | --- |"];
  expect(() => agentsSourcesOf([...head, row("../x").trimEnd()].join("\n"))).toThrow("kebab case");
  expect(() =>
    agentsSourcesOf([...head, row("a-rule").trimEnd(), row("a-rule").trimEnd()].join("\n")),
  ).toThrow("two rows have the id `a-rule`");
});
