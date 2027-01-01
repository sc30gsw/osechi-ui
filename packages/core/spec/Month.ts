import { expect } from "vite-plus/test";
import { computed, fixture, pixelsInRem, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "month",
    "static",
    "size",
    "locale",
    "firstDayOfWeek",
    "weekendDays",
    "weekdayFormat",
    "getDayProps",
    "excludeDate",
    "minDate",
    "maxDate",
    "renderDay",
    "hideOutsideDates",
    "hideWeekdays",
    "getDayAriaLabel",
    "withCellSpacing",
    "highlightToday",
    "withWeekNumbers",
    "fullWidth",
  ],
  parts: [
    "root",
    "weekdaysRow",
    "weekday",
    "monthThead",
    "monthTbody",
    "monthRow",
    "monthCell",
    "weekNumber",
    "weekControl",
    "day",
  ],
  variables: ["--wn-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type MonthEntry = FunctionEntry<typeof reference>;
type MonthProps = PropsOf<"Month">;
type Read = Pick<Rendered, "all">;

const month = "2022-04-02";

const april = (props: Partial<MonthProps> = {}) => fixture("Month", { month, ...props });

const untypedMonth = (props: Props) => unbuilt("Month", { month, withWeekNumbers: true, ...props });

const monthThatTakesAWidth = (props: Props) => ({
  ...untypedMonth(props),
  withProps: { display: "block" },
});

const provided = (
  settings: PropsOf<"DatesProvider">["settings"],
  props?: Partial<MonthProps>,
): Node<"DatesProvider"> => fixture("DatesProvider", { settings }, [april(props)]);

const partsOf = ({ all }: Read, part: string) => all({ of: "Month", part });
const daysOf = (rendered: Read) => partsOf(rendered, "day");
const namesIn = (rendered: Read) =>
  partsOf(rendered, "weekday").map(({ textContent }) => textContent);
const numbersIn = (rendered: Read) => daysOf(rendered).map(({ textContent }) => textContent);
const weekNumbersIn = (rendered: Read) =>
  partsOf(rendered, "weekNumber").map(({ textContent }) => textContent);
const withAttribute = (rendered: Read, attribute: string) =>
  daysOf(rendered).flatMap((day, index) => (day.hasAttribute(attribute) ? [index] : []));
const labelsOf = (rendered: Read) => daysOf(rendered).map((day) => day.getAttribute("aria-label"));
const tabStopsOf = (rendered: Read) =>
  daysOf(rendered)
    .filter(({ tabIndex }) => tabIndex === 0)
    .map((day) => day.getAttribute("aria-label"));

const counting = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);
const written = (...runs: readonly (readonly [number, number])[]) =>
  runs.flatMap(([first, last]) => counting(first, last).map(String));

const fromMonday = written([28, 31], [1, 30], [1, 8]);
const fromSaturday = written([26, 31], [1, 30], [1, 6]);

const outsideApril = [0, 1, 2, 3, ...counting(34, 41)];

const english = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const russian = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

const sizes = {
  xs: ["30px", "10px"],
  sm: ["36px", "12px"],
  md: ["42px", "14px"],
  lg: ["48px", "16px"],
  xl: ["54px", "18px"],
} as const;

const drawnSize = (rendered: Rendered) => [
  computed(rendered.at({ of: "Month", part: "day" }), "width"),
  computed(rendered.at({ of: "Month", part: "weekday" }), "font-size"),
];

const isSunday = (date: string) => Temporal.PlainDate.from(date).dayOfWeek === 7;
const only =
  (chosen: string, props: NonNullable<ReturnType<NonNullable<MonthProps["getDayProps"]>>>) =>
  (date: string) =>
    date === chosen ? props : {};

const today = () => Temporal.Now.plainDateISO();
const heard: string[] = [];

const bounds: readonly MonthEntry[] = [
  {
    id: "Month.min-date.disabled",
    says: "minDate disables the days before it, and is read from a string, a Date or a plain date",
    about: "prop minDate",
    fixture: april({ minDate: "2022-04-10" }),
    assert: (rendered) => {
      const before = counting(0, 12);
      expect(withAttribute(rendered, "data-disabled"), "a string").toEqual(before);
      rendered.update({ minDate: new Date(2022, 3, 10) });
      expect(withAttribute(rendered, "data-disabled"), "a Date").toEqual(before);
      rendered.update({ minDate: Temporal.PlainDate.from("2022-04-10") });
      expect(withAttribute(rendered, "data-disabled"), "a plain date").toEqual(before);
      rendered.update({ minDate: undefined });
      expect(withAttribute(rendered, "data-disabled"), "none").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Month.max-date.disabled",
    says: "maxDate disables the days after it",
    about: "prop maxDate",
    fixture: april({ maxDate: "2022-04-22" }),
    assert: (rendered) => {
      expect(withAttribute(rendered, "data-disabled"), "disabled").toEqual(counting(26, 41));
    },
    status: "holds",
  },
  {
    id: "Month.exclude-date.disabled",
    says: "excludeDate disables each day it gives true for",
    about: "prop excludeDate",
    fixture: april({ excludeDate: isSunday }),
    assert: (rendered) => {
      expect(withAttribute(rendered, "disabled"), "the Sundays").toEqual([6, 13, 20, 27, 34, 41]);
    },
    status: "holds",
  },
  {
    id: "Month.get-day-props.disabled",
    says: "disabled of getDayProps wins over the bounds, for the look and for the day Tab reaches",
    about: "prop getDayProps",
    fixture: april({
      maxDate: "2022-01-01",
      getDayProps: only("2022-04-15", { disabled: false }),
    }),
    assert: (rendered) => {
      expect(withAttribute(rendered, "data-disabled"), "disabled").not.toContain(18);
      expect(tabStopsOf(rendered), "tab stop").toEqual(["15 April 2022"]);
      rendered.update({ maxDate: undefined, getDayProps: only("2022-03-28", { disabled: true }) });
      expect(withAttribute(rendered, "data-disabled"), "disabled by it alone").toEqual([0]);
      expect(tabStopsOf(rendered), "the next one").toEqual(["29 March 2022"]);
      rendered.update({
        maxDate: "2022-01-01",
        getDayProps: only("2022-04-15", { disabled: undefined }),
      });
      expect(withAttribute(rendered, "data-disabled"), "given as undefined").not.toContain(18);
    },
    status: "holds",
  },
];

const tabOrder: readonly MonthEntry[] = [
  {
    id: "Month.tab-stop.first",
    says: "one day is in the tab order: the first enabled one, of another month too unless hideOutsideDates hides it",
    about: "part day",
    fixture: april(),
    assert: (rendered) => {
      expect(tabStopsOf(rendered), "plain").toEqual(["28 March 2022"]);
      expect(daysOf(rendered).filter(({ tabIndex }) => tabIndex === -1).length, "the rest").toBe(
        41,
      );
      rendered.update({ hideOutsideDates: true });
      expect(tabStopsOf(rendered), "outside days hidden").toEqual(["1 April 2022"]);
      rendered.update({ minDate: "2022-04-10" });
      expect(tabStopsOf(rendered), "days before minDate").toEqual(["10 April 2022"]);
    },
    status: "holds",
  },
  {
    id: "Month.tab-stop.selected",
    says: "a selected day is the one in the tab order, unless it is disabled",
    about: "prop getDayProps",
    fixture: april({ getDayProps: only("2022-04-15", { selected: true }) }),
    assert: (rendered) => {
      expect(tabStopsOf(rendered), "selected").toEqual(["15 April 2022"]);
      rendered.update({ maxDate: "2022-04-14" });
      expect(tabStopsOf(rendered), "selected and disabled").toEqual(["28 March 2022"]);
    },
    status: "holds",
  },
  {
    id: "Month.tab-stop.hidden",
    says: "a day that getDayProps hides is not in the tab order, and one that it shows again can be",
    about: "prop getDayProps",
    fixture: april({ getDayProps: only("2022-03-28", { hidden: true }) }),
    assert: (rendered) => {
      expect(tabStopsOf(rendered), "the first day hidden").toEqual(["29 March 2022"]);
      rendered.update({ getDayProps: only("2022-04-15", { hidden: true, selected: true }) });
      expect(tabStopsOf(rendered), "selected and hidden").toEqual(["28 March 2022"]);
      rendered.update({
        hideOutsideDates: true,
        getDayProps: only("2022-03-30", { hidden: false }),
      });
      expect(tabStopsOf(rendered), "an outside day shown again").toEqual(["30 March 2022"]);
    },
    status: "holds",
  },
  {
    id: "Month.tab-stop.today",
    says: "with no selected day, today is the one in the tab order, and keeps its tabindex when every day is disabled",
    about: "prop month",
    fixture: april({ hideOutsideDates: true }),
    assert: (rendered) => {
      const now = today();
      rendered.update({ month: now.toString() });
      const current = daysOf(rendered).filter((day) => day.hasAttribute("data-today"));
      expect(current.length, "days that are today").toBe(1);
      expect(
        daysOf(rendered).filter(({ tabIndex }) => tabIndex === 0),
        "tab stop",
      ).toEqual(current);
      const other = now.with({ day: now.day === 1 ? 2 : 1 });
      rendered.update({ getDayProps: only(other.toString(), { selected: true }) });
      expect(current[0]?.tabIndex, "today beside a selected day").toBe(-1);
      rendered.update({ getDayProps: undefined, excludeDate: () => true });
      expect(
        daysOf(rendered).filter(({ tabIndex }) => tabIndex === 0),
        "with every day disabled",
      ).toEqual(current);
      rendered.update({ month });
      expect(tabStopsOf(rendered), "another month with every day disabled").toEqual([]);
    },
    status: "holds",
  },
];

const settings: readonly MonthEntry[] = [
  {
    id: "Month.first-day-of-week.days",
    says: "firstDayOfWeek starts each week and the names of the weekdays at that day",
    about: "prop firstDayOfWeek",
    fixture: april({ firstDayOfWeek: 6 }),
    assert: (rendered) => {
      expect(numbersIn(rendered), "days").toEqual(fromSaturday);
      expect(namesIn(rendered), "names").toEqual([...english.slice(5), ...english.slice(0, 5)]);
      for (const [firstDayOfWeek, first] of ["27", "28", "29", "30", "31", "1", "26"].entries()) {
        rendered.update({ firstDayOfWeek });
        expect(numbersIn(rendered).at(0), `first day from ${firstDayOfWeek}`).toBe(first);
        expect(namesIn(rendered).at(0), `first name from ${firstDayOfWeek}`).toBe(
          english[(firstDayOfWeek + 6) % 7],
        );
      }
    },
    status: "holds",
  },
  {
    id: "Month.first-day-of-week.provider",
    says: "the weeks start at the first day of DatesProvider, and the month's own wins",
    about: "prop firstDayOfWeek",
    fixture: provided({ firstDayOfWeek: 6 }),
    assert: (rendered) => {
      expect(numbersIn(rendered), "the provider's").toEqual(fromSaturday);
      rendered.update({ firstDayOfWeek: 1 }, 1);
      expect(numbersIn(rendered), "the month's own").toEqual(fromMonday);
    },
    status: "holds",
  },
  {
    id: "Month.consistent-weeks.provider",
    says: "every month has six weeks, and consistentWeeks={false} of DatesProvider leaves only those that hold a day of the month",
    about: "prop month",
    fixture: provided({}),
    assert: (rendered) => {
      expect(numbersIn(rendered), "six weeks").toEqual(fromMonday);
      rendered.update({ settings: { consistentWeeks: false } });
      expect(numbersIn(rendered), "five weeks").toEqual(written([28, 31], [1, 30], [1, 1]));
      rendered.update({ month: "2021-02-28" }, 1);
      expect(numbersIn(rendered), "four weeks").toEqual(written([1, 28]));
    },
    status: "holds",
  },
  {
    id: "Month.month.unreadable",
    says: "a month that is no date has no days, without consistentWeeks too",
    about: "prop month",
    fixture: provided({}),
    assert: (rendered) => {
      rendered.update({ month: "" }, 1);
      expect(daysOf(rendered), "six weeks").toEqual([]);
      rendered.update({ settings: { consistentWeeks: false } });
      expect(daysOf(rendered), "without").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Month.weekend-days.data",
    says: "Saturday and Sunday of the month have data-weekend, or the days of weekendDays",
    about: "prop weekendDays",
    fixture: april(),
    assert: (rendered) => {
      expect(withAttribute(rendered, "data-weekend"), "default").toEqual([
        5, 6, 12, 13, 19, 20, 26, 27, 33,
      ]);
      rendered.update({ weekendDays: [3, 4] });
      expect(withAttribute(rendered, "data-weekend"), "Wednesday and Thursday").toEqual([
        9, 10, 16, 17, 23, 24, 30, 31,
      ]);
    },
    status: "holds",
  },
  {
    id: "Month.weekend-days.provider",
    says: "the weekend is that of DatesProvider, and the month's own wins",
    about: "prop weekendDays",
    fixture: provided({ weekendDays: [3, 4] }),
    assert: (rendered) => {
      expect(withAttribute(rendered, "data-weekend").slice(0, 2), "the provider's").toEqual([
        9, 10,
      ]);
      rendered.update({ weekendDays: [0] }, 1);
      expect(withAttribute(rendered, "data-weekend").slice(0, 2), "its own").toEqual([6, 13]);
    },
    status: "holds",
  },
  {
    id: "Month.locale.names",
    says: "locale writes the names of the weekdays and the label of each day in its language",
    about: "prop locale",
    fixture: april({ locale: "ru" }),
    assert: (rendered) => {
      expect(namesIn(rendered), "names").toEqual(russian);
      expect([labelsOf(rendered)[0], labelsOf(rendered)[4]], "labels").toEqual([
        "28 марта 2022",
        "1 апреля 2022",
      ]);
    },
    status: "holds",
  },
  {
    id: "Month.locale.provider",
    says: "the language is that of DatesProvider, and the month's own wins",
    about: "prop locale",
    fixture: provided({ locale: "ru" }),
    assert: (rendered) => {
      expect(namesIn(rendered), "names").toEqual(russian);
      expect(labelsOf(rendered)[0], "label").toBe("28 марта 2022");
      rendered.update({ locale: "en" }, 1);
      expect(namesIn(rendered), "own names").toEqual(english);
      expect(labelsOf(rendered)[0], "own label").toBe("28 March 2022");
    },
    status: "holds",
  },
  {
    id: "Month.settings.live",
    says: "a change of the settings of DatesProvider reaches the days that stand",
    about: "part day",
    fixture: provided({}),
    assert: (rendered) => {
      const before = daysOf(rendered);
      rendered.update({
        settings: { locale: "ru", firstDayOfWeek: 6, weekendDays: [1] },
      });
      expect(numbersIn(rendered), "days").toEqual(fromSaturday);
      expect(labelsOf(rendered)[0], "label").toBe("26 марта 2022");
      expect(
        daysOf(rendered)
          .slice(0, before.length)
          .every((day, index) => day === before[index]),
        "the same elements",
      ).toBe(true);
    },
    status: "holds",
  },
  {
    id: "Month.weekday-format.names",
    says: "weekdayFormat writes the names of the weekdays, from tokens or a function",
    about: "prop weekdayFormat",
    fixture: april({ weekdayFormat: "dddd" }),
    assert: (rendered) => {
      expect(namesIn(rendered).at(0), "tokens").toBe("Monday");
      rendered.update({
        weekdayFormat: (date: string) => `day ${Temporal.PlainDate.from(date).dayOfWeek}`,
      });
      expect(namesIn(rendered), "function").toEqual(counting(1, 7).map((day) => `day ${day}`));
    },
    status: "holds",
  },
];

export const monthSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Month",
      reference,
      fixture: untypedMonth,
      partsElsewhere: ["weekControl"],
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        vars: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        "static classes": "holds",
        "static varsResolver": "foundations 20",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("Month", monthThatTakesAWidth),
    {
      id: "Month.month.table",
      says: "the root is a table with the English weekdays in its head and a row of seven buttons for each week of the month, from Monday, and its role is grid unless static",
      about: "prop month",
      fixture: april(),
      assert: (rendered) => {
        expect(rendered.root.localName, "root tag").toBe("table");
        expect(rendered.root.getAttribute("role"), "role").toBe("grid");
        expect(rendered.root.querySelector("thead")?.textContent, "head").toBe(english.join(""));
        expect(numbersIn(rendered), "days").toEqual(fromMonday);
        expect(
          partsOf(rendered, "monthRow").map((row) => row.querySelectorAll("td > button").length),
          "days of each week",
        ).toEqual([7, 7, 7, 7, 7, 7]);
        rendered.update({ static: true });
        expect(rendered.root.hasAttribute("role"), "static").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Month.month.change",
      says: "another month shows its own days, weeks and labels",
      about: "prop month",
      fixture: april(),
      assert: (rendered) => {
        rendered.update({ month: "2021-02-28" });
        expect(numbersIn(rendered), "days").toEqual(written([1, 28], [1, 14]));
        expect(labelsOf(rendered)[0], "label").toBe("1 February 2021");
        expect(withAttribute(rendered, "data-outside"), "outside").toEqual(counting(28, 41));
      },
      status: "holds",
    },
    {
      id: "Month.outside.data",
      says: "the days of the months before and after have data-outside",
      about: "part day",
      fixture: april(),
      assert: (rendered) => {
        expect(withAttribute(rendered, "data-outside")).toEqual(outsideApril);
      },
      status: "holds",
    },
    {
      id: "Month.hide-outside-dates.hidden",
      says: "hideOutsideDates hides the days of other months and keeps their cells",
      about: "prop hideOutsideDates",
      fixture: april({ hideOutsideDates: true }),
      assert: (rendered) => {
        expect(withAttribute(rendered, "data-hidden"), "hidden").toEqual(outsideApril);
        expect(partsOf(rendered, "monthCell").length, "cells").toBe(42);
        rendered.update({ hideOutsideDates: false });
        expect(withAttribute(rendered, "data-hidden"), "shown").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Month.hide-weekdays.head",
      says: "hideWeekdays leaves out the head with the names of the weekdays, and the 4 pixels between it and the first week",
      about: "prop hideWeekdays",
      fixture: april({ hideWeekdays: true }),
      assert: (rendered) => {
        const above = () => {
          const [from = rendered.root] = partsOf(rendered, "monthThead");
          const edge = from === rendered.root ? "top" : "bottom";
          const [week] = partsOf(rendered, "monthRow");
          return Number(week?.getBoundingClientRect().top) - from.getBoundingClientRect()[edge];
        };
        expect(partsOf(rendered, "monthThead").length, "head").toBe(0);
        expect(above(), "above the first week").toBe(0);
        rendered.update({ hideWeekdays: false });
        expect(namesIn(rendered), "names").toEqual(english);
        expect(above(), "between the head and the first week").toBe(4);
      },
      status: "holds",
    },
    ...settings,
    ...bounds,
    ...tabOrder,
    {
      id: "Month.get-day-props.given",
      says: "getDayProps is given each date, and what it gives joins the day over what the month gives",
      about: "prop getDayProps",
      fixture: april({
        getDayProps: only("2022-04-15", {
          selected: true,
          class: "mine",
          style: { color: "rgb(1, 2, 3)" },
          "aria-label": "tax day",
          "data-mine": "15",
        }),
      }),
      assert: (rendered) => {
        const day = daysOf(rendered)[18];
        expect(withAttribute(rendered, "data-selected"), "selected").toEqual([18]);
        expect(day?.classList.contains("mine"), "class").toBe(true);
        expect(day && computed(day, "color"), "style").toBe("rgb(1, 2, 3)");
        expect(day && computed(day, "width"), "the look stays").toBe("36px");
        expect(day?.getAttribute("aria-label"), "label").toBe("tax day");
        expect(day?.getAttribute("data-mine"), "data attribute").toBe("15");
      },
      status: "holds",
    },
    {
      id: "Month.get-day-props.events",
      says: "the handlers of getDayProps run on their day",
      about: "prop getDayProps",
      fixture: april({
        getDayProps: (date) => ({
          onClick: () => heard.push(`click ${date}`),
          onKeyDown: () => heard.push(`keydown ${date}`),
          onMouseDown: () => heard.push(`mousedown ${date}`),
          onMouseEnter: () => heard.push(`mouseenter ${date}`),
        }),
      }),
      assert: (rendered) => {
        heard.length = 0;
        const day = daysOf(rendered)[4];
        day?.dispatchEvent(new MouseEvent("mouseenter"));
        day?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        day?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "a" }));
        day?.click();
        expect(heard).toEqual(
          ["mouseenter", "mousedown", "keydown", "click"].map((event) => `${event} 2022-04-01`),
        );
      },
      status: "holds",
    },
    {
      id: "Month.get-day-props.live",
      says: "a new selection marks its day and moves the tab stop on the elements that stand",
      about: "prop getDayProps",
      fixture: april({ getDayProps: only("2022-04-15", { selected: true }) }),
      assert: (rendered) => {
        const before = daysOf(rendered);
        rendered.update({ getDayProps: only("2022-04-16", { selected: true }) });
        expect(withAttribute(rendered, "data-selected"), "selected").toEqual([19]);
        expect(tabStopsOf(rendered), "tab stop").toEqual(["16 April 2022"]);
        expect(
          daysOf(rendered).every((day, index) => day === before[index]),
          "the same elements",
        ).toBe(true);
      },
      status: "holds",
    },
    {
      id: "Month.render-day.kept",
      says: "a new selection keeps the elements renderDay gave, and calls excludeDate no more",
      about: "prop renderDay",
      fixture: april(),
      assert: (rendered) => {
        const excluded: string[] = [];
        rendered.update({
          excludeDate: (date: string) => excluded.push(date) === 0,
          getDayProps: only("2022-04-15", { selected: true }),
          renderDay: (date: string) =>
            Object.assign(document.createElement("b"), { textContent: date }),
        });
        const given = () => daysOf(rendered).map(({ firstElementChild }) => firstElementChild);
        const before = given();
        const calls = excluded.length;
        rendered.update({ getDayProps: only("2022-04-16", { selected: true }) });
        expect(withAttribute(rendered, "data-selected"), "selected").toEqual([19]);
        expect(before[0]?.localName, "given").toBe("b");
        expect(
          given().every((element, index) => element === before[index]),
          "the same elements",
        ).toBe(true);
        expect(excluded.length, "calls of excludeDate").toBe(calls);
      },
      status: "holds",
    },
    {
      id: "Month.render-day.content",
      says: "renderDay is given each date and replaces its number",
      about: "prop renderDay",
      fixture: april({ renderDay: (date) => date.slice(0, 4) }),
      assert: (rendered) => {
        expect(new Set(numbersIn(rendered))).toEqual(new Set(["2022"]));
      },
      status: "holds",
    },
    {
      id: "Month.get-day-aria-label.label",
      says: "each day is named by its date, or by getDayAriaLabel where that gives text",
      about: "prop getDayAriaLabel",
      fixture: april(),
      assert: (rendered) => {
        expect(labelsOf(rendered)[4], "date").toBe("1 April 2022");
        rendered.update({
          getDayAriaLabel: (date: string) => (date === "2022-04-01" ? "" : `on ${date}`),
        });
        expect([labelsOf(rendered)[0], labelsOf(rendered)[4]], "given").toEqual([
          "on 2022-03-28",
          "1 April 2022",
        ]);
      },
      status: "holds",
    },
    {
      id: "Month.highlight-today.data",
      says: "highlightToday reaches the days, and today has data-today and aria-current with it or without",
      about: "prop highlightToday",
      fixture: april(),
      assert: (rendered) => {
        const now = today();
        rendered.update({ month: now.toString() });
        const current = () =>
          daysOf(rendered).find((day) => day.getAttribute("aria-current") === "date");
        expect(current()?.textContent, "today").toBe(String(now.day));
        expect(current()?.hasAttribute("data-highlight-today"), "plain").toBe(false);
        rendered.update({ highlightToday: true });
        expect(current()?.hasAttribute("data-highlight-today"), "highlighted").toBe(true);
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "Month.static.element",
      says: "static renders each day as a div, with none in the tab order",
      about: "prop static",
      fixture: april({ static: true }),
      assert: (rendered) => {
        expect(new Set(daysOf(rendered).map(({ localName }) => localName)), "tags").toEqual(
          new Set(["div"]),
        );
        expect(withAttribute(rendered, "tabindex"), "tabindex").toEqual([]);
        rendered.update({ static: false });
        expect(rendered.root.querySelectorAll("td > button").length, "buttons").toBe(42);
        expect(tabStopsOf(rendered), "tab stop").toEqual(["28 March 2022"]);
      },
      status: "holds",
    },
    {
      id: "Month.with-week-numbers.weight",
      says: "a week number takes the regular font weight of the theme",
      about: "prop withWeekNumbers",
      fixture: {
        ...april({ withWeekNumbers: true }),
        provider: { props: { theme: { fontWeights: { regular: "300" } } } },
      },
      assert: (rendered) => {
        expect(computed(rendered.at({ part: "weekNumber" }), "font-weight")).toBe("300");
      },
      status: "holds",
    },
    {
      id: "Month.with-week-numbers.cells",
      says: "withWeekNumbers puts # before the weekdays and the ISO number of its Monday before each week",
      about: "prop withWeekNumbers",
      fixture: april({ withWeekNumbers: true }),
      assert: (rendered) => {
        const numbers = ["13", "14", "15", "16", "17", "18"];
        expect(namesIn(rendered), "names").toEqual(["#", ...english]);
        expect(weekNumbersIn(rendered), "from Monday").toEqual(numbers);
        rendered.update({ firstDayOfWeek: 0 });
        expect(weekNumbersIn(rendered), "from Sunday").toEqual(numbers);
        rendered.update({ withWeekNumbers: false });
        expect(weekNumbersIn(rendered), "without").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Month.size.scale",
      says: "each size from xs to xl sets the side of a day, the text of the weekdays and the width of a week number, and no size those of sm",
      about: "prop size",
      fixture: april({ withWeekNumbers: true }),
      assert: (rendered) => {
        const drawn = () => [...drawnSize(rendered), computed(rendered.root, "--wn-size")];
        const whole = ([day, weekday]: readonly [string, string]) => [
          day,
          weekday,
          pixelsInRem(Number.parseFloat(day)),
        ];
        expect(drawn(), "no size").toEqual(whole(sizes.sm));
        for (const [size, expected] of Object.entries(sizes)) {
          rendered.update({ size });
          expect(drawn(), size).toEqual(whole(expected));
        }
      },
      status: "holds",
    },
    {
      id: "Month.size.variable",
      says: "a size of a number of pixels or a CSS length reaches the days, the week numbers through --wn-size, and a third of it the weekdays",
      about: "variable --wn-size",
      fixture: april({ size: 45, withWeekNumbers: true }),
      assert: (rendered) => {
        const weekNumber = rendered.at({ part: "weekNumber" });
        expect(computed(rendered.root, "--wn-size"), "--wn-size").toBe(pixelsInRem(45));
        expect(drawnSize(rendered), "a number").toEqual(["45px", "15px"]);
        expect(computed(weekNumber, "width"), "week number").toBe("45px");
        rendered.update({ size: "3rem" });
        expect(drawnSize(rendered), "a length").toEqual(["48px", "16px"]);
      },
      status: "holds",
    },
    {
      id: "Month.with-cell-spacing.padding",
      says: "each cell has half a pixel around its day, and none with withCellSpacing false",
      about: "prop withCellSpacing",
      fixture: april(),
      assert: (rendered) => {
        const cell = rendered.at({ part: "monthCell" });
        expect(cell.hasAttribute("data-with-spacing"), "data-with-spacing").toBe(true);
        expect(cell.getBoundingClientRect().width, "with").toBe(37);
        rendered.update({ withCellSpacing: false });
        expect(cell.hasAttribute("data-with-spacing"), "taken back").toBe(false);
        expect(cell.getBoundingClientRect().width, "without").toBe(36);
      },
      status: "holds",
    },
    {
      id: "Month.full-width.box",
      says: "fullWidth fills the parent with seven equal days, and writes data-full-width",
      about: "prop fullWidth",
      fixture: april({ fullWidth: true, withCellSpacing: false }),
      assert: (rendered) => {
        rendered.container.style.width = "700px";
        expect(rendered.root.hasAttribute("data-full-width"), "data-full-width").toBe(true);
        expect(rendered.root.getBoundingClientRect().width, "table").toBe(700);
        const { width, height } = rendered.at({ part: "day" }).getBoundingClientRect();
        expect([width, height], "day").toEqual([100, 100]);
        rendered.update({ fullWidth: false });
        expect(rendered.root.getBoundingClientRect().width, "without").toBe(252);
      },
      status: "holds",
    },
    {
      id: "Month.unstyled.keeps",
      says: "unstyled drops the look of the month, its weekdays and its days, and keeps the days and the stable classes",
      about: "every part",
      fixture: april({ unstyled: true, withWeekNumbers: true }),
      assert: (rendered) => {
        expect(computed(rendered.root, "border-collapse"), "month").toBe("separate");
        expect(computed(rendered.at({ part: "weekday" }), "text-transform"), "weekday").toBe(
          "none",
        );
        expect(computed(rendered.at({ part: "day" }), "width"), "day").not.toBe("36px");
        expect(numbersIn(rendered), "days").toEqual(fromMonday);
      },
      status: "holds",
    },
    {
      id: "Month.accessibility.axe",
      says: "a month has no accessibility violation, with week numbers, with its outside days hidden and with a day selected",
      about: "every part",
      fixture: april({
        withWeekNumbers: true,
        hideOutsideDates: true,
        getDayProps: only("2022-04-15", { selected: true }),
      }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Month.accessibility.static-axe",
      says: "a static month has no accessibility violation",
      about: "prop static",
      fixture: april({ static: true, hideOutsideDates: true }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
  ],
};
