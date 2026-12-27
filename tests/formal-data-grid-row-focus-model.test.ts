import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const model = formalModels.dataGridRowFocus;

test("TLC passes DataGridRowFocus and reaches 112 states: up to four rows that come and go, the row that had focus last, the one with focus and the tab stop", async () => {
  expect((await checkedGraph(model)).states.size).toBe(112);
});

test("TLC refuses the row focus model when the tab stop goes with its row", async () => {
  const settles = "IF last \\in rows THEN last ELSE SmallestOr(rows, None)";
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(settles);
  const broken = await runTlc(model, {
    source: source.replace(settles, "IF last # None THEN last ELSE SmallestOr(rows, None)"),
  });

  expect(broken.rule).toBe("aGridWithRowsHasATabStop");
});
