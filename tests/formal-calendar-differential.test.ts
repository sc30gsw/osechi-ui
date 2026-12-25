import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { calendarAfter } from "#/packages/dates/src/internal-calendar.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { calendarSuccessors } from "#/tests/support/formal-calendar-successors.ts";

const model = formalModels.calendar;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Calendar and reaches 9406 states: two pages between two bounds, for every lowest and highest level, with the level and the date held by the calendar or by the app",
  { tags: ["rule:restated-model-calendar-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(9406);
  },
);

test(
  "the Calendar model takes, from each state it reaches, the level, the date, the callback and the focus that the kernel in packages/dates/src/internal-calendar.ts gives for a label, a pick, a turn and a key",
  { tags: ["rule:restated-model-calendar-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, calendarSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the Calendar model when Y passes the highest level, and the model disagrees with a kernel that lets a key pass a bound and with one that sends every focus to the grid",
  { tags: ["rule:restated-model-calendar-tied"] },
  async () => {
    const guarded = '  /\\ IF HasLabel(level)\n       THEN Ask("year"';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(guarded);
    const broken = await runTlc(model, {
      source: source.replace(guarded, '  /\\ IF TRUE\n       THEN Ask("year"'),
    });
    const passesBounds = (vars: Parameters<typeof calendarSuccessors>[0]) =>
      calendarSuccessors(vars, (page, event, rules) =>
        calendarAfter(page, event, { ...rules, minDate: undefined, maxDate: undefined }),
      );
    const toTheGrid = (vars: Parameters<typeof calendarSuccessors>[0]) =>
      calendarSuccessors(vars, calendarAfter, () => ({ on: "grid" }));

    expect(broken.rule).toBe("theLevelIsBetweenTheLowestAndTheHighest");
    expect(disagreementsOf(await graph(), model, passesBounds)).not.toEqual([]);
    expect(disagreementsOf(await graph(), model, toTheGrid)).not.toEqual([]);
  },
);
