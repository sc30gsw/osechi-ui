import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionEntry, Rendered } from "#/spec/format.ts";
import { levelPage, levelSpec } from "#/spec/level-members.ts";

const partsOf = ({ all }: Pick<Rendered, "all">, part: string) => all({ of: "MonthLevel", part });

type MonthSetting = {
  readonly prop: string;
  readonly says: string;
  readonly value: unknown;
  readonly month?: () => string;
  readonly read: (rendered: Rendered) => unknown;
  readonly unset: unknown;
  readonly given: unknown;
};

const textsOf = (rendered: Rendered, part: string) =>
  partsOf(rendered, part).map(({ textContent }) => textContent);
const daysThat = (rendered: Rendered, selector: string) =>
  partsOf(rendered, "day").flatMap((day, index) => (day.matches(selector) ? [index] : []));

const monthSettings = [
  {
    prop: "firstDayOfWeek",
    says: "firstDayOfWeek begins each week of the month",
    value: 0,
    read: (rendered) => textsOf(rendered, "weekday")[0],
    unset: "Mo",
    given: "Su",
  },
  {
    prop: "weekendDays",
    says: "weekendDays marks the weekend of the month",
    value: [1],
    read: (rendered) => daysThat(rendered, "[data-weekend]").slice(0, 2),
    unset: [5, 6],
    given: [7, 14],
  },
  {
    prop: "excludeDate",
    says: "excludeDate disables the days it gives true for",
    value: (date: string) => date === "2022-04-01",
    read: (rendered) => daysThat(rendered, ":disabled"),
    unset: [],
    given: [4],
  },
  {
    prop: "renderDay",
    says: "renderDay writes each day",
    value: (date: string) => date.slice(5),
    read: (rendered) => textsOf(rendered, "day")[4],
    unset: "1",
    given: "04-01",
  },
  {
    prop: "hideOutsideDates",
    says: "hideOutsideDates hides the days of the months beside",
    value: true,
    read: (rendered) => daysThat(rendered, "[data-hidden]"),
    unset: [],
    given: [0, 1, 2, 3, 34],
  },
  {
    prop: "hideWeekdays",
    says: "hideWeekdays leaves out the names of the weekdays",
    value: true,
    read: (rendered) => textsOf(rendered, "weekday").length,
    unset: 7,
    given: 0,
  },
  {
    prop: "getDayAriaLabel",
    says: "getDayAriaLabel names each day",
    value: (date: string) => `on ${date}`,
    read: (rendered) => partsOf(rendered, "day")[4]?.ariaLabel,
    unset: "1 April 2022",
    given: "on 2022-04-01",
  },
  {
    prop: "highlightToday",
    says: "highlightToday paints today",
    value: true,
    month: () => Temporal.Now.plainDateISO().toString(),
    read: (rendered) => daysThat(rendered, "[data-today][data-highlight-today]").length,
    unset: 0,
    given: 1,
  },
  {
    prop: "withWeekNumbers",
    says: "withWeekNumbers puts the number of each week before it",
    value: true,
    read: (rendered) => textsOf(rendered, "weekNumber"),
    unset: [],
    given: ["13", "14", "15", "16", "17"],
  },
  {
    prop: "static",
    says: "static renders each day as a div",
    value: true,
    read: (rendered) => partsOf(rendered, "day")[0]?.localName,
    unset: "button",
    given: "div",
  },
] satisfies readonly MonthSetting[];

const settingEntry = (setting: MonthSetting): FunctionEntry => ({
  id: `MonthLevel.${setting.prop.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}.reaches`,
  says: setting.says,
  about: `prop ${setting.prop}`,
  fixture: fixture("MonthLevel", {
    get month() {
      return setting.month?.() ?? levelPage;
    },
  }),
  assert: (rendered) => {
    expect(setting.read(rendered), "unset").toEqual(setting.unset);
    rendered.update({ [setting.prop]: setting.value });
    expect(setting.read(rendered), "given").toEqual(setting.given);
  },
  status: "holds",
});

export const monthLevelSpec = levelSpec({
  component: "MonthLevel",
  mark: "month-level",
  page: "month",
  format: "monthLabelFormat",
  labels: {
    plain: "April 2022",
    tokens: "22/04",
    called: "#2022-04-11",
    japanese: "4月",
    unreadable: "Invalid Date",
  },
  dates: { inside: "2022-04-20", before: "2022-03-31", after: "2022-05-01" },
  table: {
    component: "Month",
    part: "month",
    cell: "monthCell",
    control: "day",
    parts: [
      "monthThead",
      "weekdaysRow",
      "weekday",
      "monthTbody",
      "monthRow",
      "monthCell",
      "weekNumber",
      "day",
    ],
    props: [
      "firstDayOfWeek",
      "weekendDays",
      "weekdayFormat",
      "getDayProps",
      "excludeDate",
      "renderDay",
      "hideOutsideDates",
      "hideWeekdays",
      "getDayAriaLabel",
      "highlightToday",
      "withWeekNumbers",
      "static",
    ],
    controls: 35,
    name: "weekdayFormat",
    controlProps: "getDayProps",
    last: "2022-05-01",
  },
  entries: monthSettings.map(settingEntry),
});
