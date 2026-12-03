import { expect, test } from "vite-plus/test";
import {
  levels,
  ruleTag,
  rulesOf,
  uncompactRowsOf,
  type Level,
  type Rule,
  type RuleId,
} from "#/scripts/rules-table.ts";

const validTable = [
  "# AGENTS.md",
  "",
  "| Id | Rule | Level | Enforced by |",
  "| --- | --- | --- | --- |",
  "| one-rule | A rule. | test | `tests/a.test.ts`. |",
  "| two-rule | Another rule. | prose | Prose, because it happens outside the repository. |",
].join("\n");

test("rulesOf parses a valid 4-column rules table and builds rule:<id> tags", () => {
  expect(levels).toEqual(["type", "lint", "test", "verification", "prose"]);
  const { rules, problems } = rulesOf(validTable);
  expect(problems).toEqual([]);
  expect(rules).toHaveLength(2);
  const first: Rule | undefined = rules[0];
  const level: Level | undefined = first?.level;
  const id: RuleId | undefined = first?.id;
  expect(level).toBe("test");
  expect(id).toBe("one-rule");
  expect(first).toEqual({
    id: "one-rule",
    line: 5,
    rule: "A rule.",
    level: "test",
    enforcedBy: "`tests/a.test.ts`.",
  });
  expect(rules.map((rule) => ruleTag(rule.id))).toEqual(["rule:one-rule", "rule:two-rule"]);
});

test("rulesOf refuses missing table, bad header, bad separator, missing cells, extra pipes, invalid ids, duplicate ids, empty cells, and unknown levels", () => {
  expect(rulesOf("# No table here\n").problems).toEqual(["AGENTS.md has no rules table."]);
  expect(rulesOf("| Rule | Enforced by |\n| --- | --- |\n").problems).toEqual([
    "AGENTS.md:1: header must be `| Id | Rule | Level | Enforced by |`.",
  ]);
  expect(rulesOf("| Id | Rule | Level | Enforced by |\n| a | b | c | d |\n").problems).toEqual([
    "AGENTS.md:2: separator row must have 4 `---` cells.",
  ]);

  const broken = [
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    "| good-id | First rule. | test | `tests/a.test.ts`. |",
    "| good-id | Duplicate id. | test | `tests/b.test.ts`. |",
    "| Bad_Id | Invalid id. | test | `tests/c.test.ts`. |",
    "| bad-level | Bad level. | magic | `tests/d.test.ts`. |",
    "| missing-cell | Only three cells. | test |",
    "| extra-pipe | Has | extra pipe. | test | `tests/e.test.ts`. |",
    "| empty-rule |  | test | `tests/f.test.ts`. |",
    "| empty-enforced | Has rule. | test |  |",
  ].join("\n");

  const { rules, problems } = rulesOf(broken);
  expect(rules.map((r) => r.id)).toEqual(["good-id"]);
  expect(problems).toEqual([
    expect.stringContaining("AGENTS.md:4: duplicate rule id `good-id` (already used on line 3)"),
    expect.stringContaining('AGENTS.md:5: invalid rule id "Bad_Id"'),
    expect.stringContaining('AGENTS.md:6 (`bad-level`): invalid level "magic"'),
    expect.stringContaining("AGENTS.md:7: expected 4 cells"),
    expect.stringContaining("AGENTS.md:8: expected 4 cells"),
    expect.stringContaining("AGENTS.md:9 (`empty-rule`): empty Rule cell."),
    expect.stringContaining("AGENTS.md:10 (`empty-enforced`): empty Enforced by cell."),
  ]);
});

test("uncompactRowsOf flags padded, tight, or tabbed cell borders", () => {
  const mixed = [
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    "| ok | Good. | test | `tests/a.test.ts`. |",
    "|  padded | Too many spaces. | test | `tests/a.test.ts`. |",
    "|tight| No spaces. | test | `tests/a.test.ts`. |",
    "|\ttabbed | Tab border. | test | `tests/a.test.ts`. |",
  ].join("\n");

  expect(uncompactRowsOf(mixed, "AGENTS.md")).toEqual([
    "AGENTS.md:4",
    "AGENTS.md:5",
    "AGENTS.md:6",
  ]);
});
