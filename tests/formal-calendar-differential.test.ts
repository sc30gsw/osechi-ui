import { expect, test } from "vite-plus/test";
import { calendarAfter } from "#/packages/dates/src/internal-calendar.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { calendarSuccessors } from "#/tests/support/formal-calendar-successors.ts";

const model = "formal/calendar/Calendar.tla.ts";

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "the Calendar model takes, from each state it reaches, the level, the date, the callback and the focus that the kernel in packages/dates/src/internal-calendar.ts gives for a label, a pick, a turn and a key",
  { tags: ["rule:restated-model-calendar-tied"], timeout: 180_000 },
  async () => {
    expect(disagreementsOf(await graph(), model, calendarSuccessors)).toEqual([]);
  },
);

test(
  "the Calendar model disagrees with a kernel that lets a key pass a bound and with one that sends every focus to the grid",
  { tags: ["rule:restated-model-calendar-tied"], timeout: 180_000 },
  async () => {
    const passesBounds = (vars: Parameters<typeof calendarSuccessors>[0]) =>
      calendarSuccessors(vars, (page, event, rules) =>
        calendarAfter(page, event, { ...rules, minDate: undefined, maxDate: undefined }),
      );
    const toTheGrid = (vars: Parameters<typeof calendarSuccessors>[0]) =>
      calendarSuccessors(vars, calendarAfter, () => ({ on: "grid" }));

    expect(disagreementsOf(await graph(), model, passesBounds)).not.toEqual([]);
    expect(disagreementsOf(await graph(), model, toTheGrid)).not.toEqual([]);
  },
);
