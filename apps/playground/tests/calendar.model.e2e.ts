import type { Page } from "playwright";
import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { calendarNames, calendarSectionId } from "#/src/sections/calendar-setups.ts";
import { formalModels } from "../../../scripts/formal-verification.ts";
import { initialStateWhere, parseAction } from "../../../scripts/formal/state-graph.ts";
import { stepTable } from "../../../scripts/formal/step-table.ts";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import { numberIn, stringIn, type TlaValue, varsMatch } from "../../../scripts/formal/tla-value.ts";
import { setup } from "../../../formal/calendar/Calendar.chart.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { manuallyOpenedTest as base } from "#/tests/support/e2e-playground.ts";
import { type GraphReplay, projected, replayGraph } from "#/tests/support/graph-replay.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/CalendarSection.tsx"));

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const model = formalModels.calendar;
const where = "the playground's calendar of four months";
const component = "Calendar";
const noPause = 0;

type Seen = { level: string; date: number; focus: string };

const graph = await checkedGraph(model);

const calendarOf = (page: Page) =>
  inSection(page, calendarSectionId).getByRole("group", { name: calendarNames.modelled });

async function read(page: Page): Promise<Seen> {
  const seen = await calendarOf(page).evaluate((group) => {
    const labels = [...group.querySelectorAll("[data-level-control]")];
    const focused = group.querySelector(":focus:not(:disabled)");
    const column = focused === null ? -1 : labels.indexOf(focused);
    const place =
      column === -1 ? (focused?.getAttribute("data-direction") ?? "grid") : `label_${column + 1}`;
    const isMonth = group.querySelector("th") !== null;
    const isYear = group.querySelector('[data-date$="-02-01"]') !== null;
    return {
      level: isMonth ? "month" : isYear ? "year" : "decade",
      date: group.querySelector("output")?.textContent ?? "",
      focus: focused === null ? "outside" : place,
    };
  });
  const [year, month] = seen.date.split("-").map(Number);
  return { ...seen, date: (year - 2010) * 12 + month - 1 };
}

async function agrees(page: Page, shown: Partial<Seen>): Promise<void> {
  await expect
    .poll(async () => projected(await read(page), shown), { timeout: 2_000, intervals: [50] })
    .toEqual(shown);
}

const pressLabel = (column: number) => (page: Page) =>
  calendarOf(page).locator("button[data-level-control]").nth(column).press("Enter");
const pressTurn = (direction: "previous" | "next") => (page: Page) =>
  calendarOf(page).locator(`button[data-direction="${direction}"]`).press("Enter");
const pick = (date: string) => (page: Page) =>
  calendarOf(page).locator(`button[data-date="${date}"]`).press("Enter");
const pressKey = (key: string) => (page: Page) => page.keyboard.press(key);

const pickOf = (dates: readonly string[]) => (page: Page, parameters: readonly TlaValue[]) =>
  pick(dates[numberIn(parameters[0], where) - 1])(page);

type Act = readonly [
  told: (place: number) => string,
  act: (page: Page, parameters: readonly TlaValue[]) => Promise<void>,
];

const listedMonths = ["2019-12-01", "2020-01-01", "2020-02-01", "2020-03-01"] as const;
const listedYears = ["2019-01-01", "2020-01-01"] as const;

const acts: Readonly<Record<string, Act>> = {
  label: [
    (place) => `press label ${place}`,
    (page, [place]) => pressLabel(numberIn(place, where) - 1)(page),
  ],
  previous: [() => "press Previous", pressTurn("previous")],
  next: [() => "press Next", pressTurn("next")],
  month: [(place) => `press ${monthNames(118 + place)}`, pickOf(listedMonths)],
  year: [(place) => `press ${2018 + place}`, pickOf(listedYears)],
  yearBack: [() => "press Ctrl and the up arrow", pressKey("Control+ArrowUp")],
  yearOn: [() => "press Ctrl and the down arrow", pressKey("Control+ArrowDown")],
  decadeBack: [() => "press Ctrl, Shift and the up arrow", pressKey("Control+Shift+ArrowUp")],
  decadeOn: [() => "press Ctrl, Shift and the down arrow", pressKey("Control+Shift+ArrowDown")],
  yearsKey: [() => "press y", pressKey("y")],
  enter: [
    () => "go into the grid",
    (page) => calendarOf(page).locator('table [tabindex="0"]').first().focus(),
  ],
  leave: [
    () => "leave the calendar",
    (page) =>
      calendarOf(page)
        .locator(":focus")
        .evaluate((focused) => (focused as HTMLElement).blur()),
  ],
};

const monthNames = (date: number) =>
  Temporal.PlainYearMonth.from("2010-01")
    .add({ months: date })
    .toLocaleString("en", { month: "long", year: "numeric", calendar: "iso8601" });

const told = ({ level, date, focus }: Partial<Seen>): string =>
  `the calendar at the ${level} level of ${date === undefined ? "the same date" : monthNames(date)}, with the focus ${focus === "outside" ? "outside" : `on ${focus?.replace("_", " ")}`}`;

const replay: GraphReplay<Seen> = {
  recorded: {
    isolate: async (browser, page) => {
      if ((await inSection(page, "recording-caption").count()) === 0) {
        await focusOn(browser, calendarSectionId, component);
      }
    },
    before: async (browser, text) => {
      await caption(browser, component, `Step: before. ${text}`, noPause);
    },
    after: async (browser, text) => {
      await caption(browser, component, `Step: after. ${text}`, noPause);
    },
  },
  name: where,
  table: stepTable(
    graph,
    initialStateWhere(graph, model, (vars) => varsMatch(vars, setup)),
    (vars) => ({
      level: stringIn(vars.level, where),
      date: numberIn(vars.date, where),
      focus: stringIn(vars.focus, where),
    }),
  ),
  actions: Object.fromEntries(Object.entries(acts).map(([name, [, act]]) => [name, act])),
  alsoFrom: () => [],
  shown: (_label, to) => to,
  reset: (page, url) => opened(page, url, "hydrated"),
  read,
  agrees,
  count: () => Promise.resolve(0),
  countedPerInternalStep: 0,
  told,
  toldAct: (label) => {
    const { action, parameters } = parseAction(label);
    return acts[action][0](Number(parameters[0]));
  },
};

describe(
  "the model of the Calendar, replayed on the playground",
  { tags: ["rule:restated-model-calendar-tied"] },
  () => {
    test("reaches 55 states from the playground's start: each level, each page of the four months and each place of the focus", ({
      platform: _platform,
    }) => {
      expect(replay.table.states.size).toBe(55);
    });
    replayGraph(replay, test);
  },
);
