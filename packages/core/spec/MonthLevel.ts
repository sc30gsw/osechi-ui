import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionEntry, Rendered } from "#/spec/format.ts";
import { levelPage, levelSpec } from "#/spec/level-members.ts";

const partsOf = ({ all }: Pick<Rendered, "all">, part: string) => all({ of: "MonthLevel", part });

const monthSettings: FunctionEntry = {
  id: "MonthLevel.month.settings",
  says: "the props of the month reach it",
  about: "part month",
  fixture: fixture("MonthLevel", { month: levelPage }),
  assert: (rendered) => {
    const texts = (part: string) => partsOf(rendered, part).map(({ textContent }) => textContent);
    const daysThat = (selector: string) =>
      partsOf(rendered, "day").flatMap((day, index) => (day.matches(selector) ? [index] : []));
    expect(texts("weekday")[0], "first weekday").toBe("Mo");
    rendered.update({ firstDayOfWeek: 0, weekdayFormat: "ddd", weekendDays: [1] });
    expect(texts("weekday")[0], "firstDayOfWeek and weekdayFormat").toBe("Sun");
    expect(daysThat("[data-weekend]"), "weekendDays").toEqual([8, 15, 22, 29]);
    rendered.update({ firstDayOfWeek: 1, hideOutsideDates: true });
    expect(daysThat("[data-hidden]"), "hideOutsideDates").toEqual([0, 1, 2, 3, 34]);
    rendered.update({ withWeekNumbers: true });
    expect(texts("weekNumber"), "withWeekNumbers").toEqual(["13", "14", "15", "16", "17"]);
    rendered.update({ hideWeekdays: true });
    expect(texts("weekday"), "hideWeekdays").toEqual([]);
    rendered.update({
      excludeDate: (date: string) => date === "2022-04-01",
      getDayProps: (date: string) => ({ selected: date === "2022-04-02" }),
      getDayAriaLabel: (date: string) => `on ${date}`,
      renderDay: (date: string) => date.slice(5),
    });
    expect(daysThat(":disabled"), "excludeDate").toEqual([4]);
    expect(daysThat("[data-selected]"), "getDayProps").toEqual([5]);
    expect(partsOf(rendered, "day")[4]?.ariaLabel, "getDayAriaLabel").toBe("on 2022-04-01");
    expect(texts("day")[4], "renderDay").toBe("04-01");
    rendered.update({ month: Temporal.Now.plainDateISO().toString(), highlightToday: true });
    expect(daysThat("[data-today][data-highlight-today]").length, "highlightToday").toBe(1);
    rendered.update({ static: true });
    expect(partsOf(rendered, "day")[0]?.localName, "static").toBe("div");
  },
  status: "holds",
};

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
  entries: [monthSettings],
});
