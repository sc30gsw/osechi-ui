import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { dateInputAfter, textBeside } from "#/packages/dates/src/internal-date-input-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { dateInputSuccessors } from "#/tests/support/formal-date-input-successors.ts";

const model = formalModels.dateInput;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes DateInput and reaches 606 states: a typed date, with and without fixOnBlur and a way to empty it, holding its own value and dropdown or ones the app holds",
  { tags: ["rule:restated-model-date-input-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(606);
  },
);

test(
  "the date input model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-date-input-states.ts gives for an opening, a text, a choice, a clear, a blur, a dismissal and a value from elsewhere",
  { tags: ["rule:restated-model-date-input-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, dateInputSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the date input model when a text outlives a value from elsewhere, and the model disagrees with a kernel that keeps it",
  { tags: ["rule:restated-model-date-input-tied"] },
  async () => {
    const replaced = "typed' = IF beside = date THEN typed ELSE Nothing";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(replaced);
    const broken = await runTlc(model, { source: source.replace(replaced, "typed' = typed") });
    const keepsTheText = (vars: Parameters<typeof dateInputSuccessors>[0]) =>
      dateInputSuccessors(vars, { after: dateInputAfter, beside: (typed) => typed });

    expect(textBeside({ text: "a", beside: null }, "2026-01-01")).toBeNull();
    expect(broken.rule).not.toBeUndefined();
    expect(disagreementsOf(await graph(), model, keepsTheText)).not.toEqual([]);
  },
);
