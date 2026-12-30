import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const model = formalModels.dataGridRowSelection;

test("TLC passes DataGridRowSelection and reaches 309 states: four rows in three orders, one of them without a row, what may be selected, what is, and the start of a range", async () => {
  expect((await checkedGraph(model)).states.size).toBe(309);
});

test("TLC refuses the row selection model when a range takes a row that may not be selected", async () => {
  const range = "With(Between(start, row) \\cap selectable, row \\notin selected)";
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(range);
  const broken = await runTlc(model, {
    source: source.replace(range, "With(Between(start, row), row \\notin selected)"),
  });

  expect(broken.rule).toBe("aRowThatCannotBeSelectedNeverIs");
});
