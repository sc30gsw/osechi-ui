import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { listEntries } from "#/spec/calendar-lists.ts";
import { pageEntries, shownDate } from "#/spec/calendar-pages.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const listParts = [
  "monthsList",
  "monthsListRow",
  "monthsListCell",
  "monthsListControl",
  "yearsList",
  "yearsListRow",
  "yearsListCell",
  "yearsListControl",
] as const;

const eachListPart = (given: (part: (typeof listParts)[number]) => unknown): Props =>
  Object.fromEntries(listParts.map((part) => [part, given(part)]));

const reference = {
  props: [
    "level",
    "defaultLevel",
    "onLevelChange",
    "minLevel",
    "maxLevel",
    "date",
    "defaultDate",
    "onDateChange",
    "minDate",
    "maxDate",
    "numberOfColumns",
    "columnsToScroll",
    "onNextMonth",
    "onPreviousMonth",
    "onNextYear",
    "onPreviousYear",
    "onNextDecade",
    "onPreviousDecade",
    "onMonthSelect",
    "onYearSelect",
    "onMonthMouseEnter",
    "onYearMouseEnter",
    "enableKeyboardNavigation",
    "ariaLabels",
    "previousLabel",
    "nextLabel",
    "previousIcon",
    "nextIcon",
    "headerControlsOrder",
    "withNativeLevelSelect",
    "yearsSelectRange",
    "monthLabelFormat",
    "yearLabelFormat",
    "decadeLabelFormat",
    "monthsListFormat",
    "yearsListFormat",
    "getMonthControlProps",
    "getYearControlProps",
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
    "withCellSpacing",
    "locale",
    "size",
    "fullWidth",
  ],
  parts: [
    "root",
    "levelsGroup",
    "calendarHeader",
    "calendarHeaderControl",
    "calendarHeaderControlIcon",
    "calendarHeaderLevel",
    "calendarHeaderSelect",
    "month",
    "monthThead",
    "weekdaysRow",
    "weekday",
    "monthTbody",
    "monthRow",
    "monthCell",
    "weekNumber",
    "weekControl",
    "day",
    ...listParts,
  ],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type CalendarEntry = FunctionEntry<typeof reference>;

type Level = "month" | "year" | "decade";

type Shown = Pick<Rendered, "root" | "all" | "at">;

const node = (props: Props = {}) => unbuilt("Calendar", { defaultDate: shownDate, ...props });

const calls: string[] = [];
const told =
  (name: string) =>
  (...given: readonly unknown[]) => {
    calls.push(
      [name, ...given.map((each) => (each instanceof Event ? each.type : each))].join(" "),
    );
  };
const toldOf = (...names: readonly string[]): Props =>
  Object.fromEntries(names.map((name) => [name, told(name)]));

const labelsOf = ({ all }: Shown) => all({ part: "calendarHeaderLevel" });
const shownIn = (shown: Shown) => labelsOf(shown).map(({ textContent }) => textContent);
const turnOf = ({ root }: Shown, direction: "previous" | "next") => {
  const found = root.querySelector<HTMLElement>(`[data-direction="${direction}"]`);
  if (found === null) throw new Error(`There is no ${direction} button.`);
  return found;
};
const controlOf = ({ root }: Shown, name: string) => {
  const found = [...root.querySelectorAll<HTMLElement>("td button")].find(
    (control) => (control.ariaLabel ?? control.textContent) === name,
  );
  if (found === undefined) throw new Error(`No control is named ${name}.`);
  return found;
};
const selectOf = ({ root }: Shown, field: "month" | "year") => {
  const found = root.querySelector<HTMLSelectElement>(`select[data-select="${field}"]`);
  if (found === null) throw new Error(`There is no select of the ${field}.`);
  return found;
};

const callsOf = (rendered: Rendered, act: () => void) => {
  calls.length = 0;
  act();
  rendered.update({});
  return [...calls];
};
const press = (rendered: Rendered, control: HTMLElement) =>
  callsOf(rendered, () => {
    control.focus();
    control.click();
  });
const pressKey = (rendered: Rendered, key: string, held: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...held });
  const heard = callsOf(rendered, () => {
    document.activeElement?.dispatchEvent(event);
  });
  return { heard, isTaken: event.defaultPrevented };
};
const chooseIn = (rendered: Rendered, field: "month" | "year", value: number) =>
  callsOf(rendered, () => {
    const select = selectOf(rendered, field);
    select.value = String(value);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
const focused = () => {
  const { activeElement } = document;
  return activeElement?.ariaLabel ?? activeElement?.textContent;
};
const isAtTheTabStop = () => document.activeElement?.matches('td [tabindex="0"]') === true;

const tableOf = { month: "month", year: "monthsList", decade: "yearsList" } as const;

const levelOf = ({ all }: Shown): Level | undefined =>
  (["month", "year", "decade"] as const).find((level) => all({ part: tableOf[level] }).length > 0);

const turns = [
  {
    level: "month",
    previous: { prop: "onPreviousMonth", date: "2022-03-11" },
    next: { prop: "onNextMonth", date: "2022-05-11" },
  },
  {
    level: "year",
    previous: { prop: "onPreviousYear", date: "2021-04-11" },
    next: { prop: "onNextYear", date: "2023-04-11" },
  },
  {
    level: "decade",
    previous: { prop: "onPreviousDecade", date: "2012-04-11" },
    next: { prop: "onNextDecade", date: "2032-04-11" },
  },
] as const;

const turnHandlers = turns.flatMap(({ previous, next }) => [previous.prop, next.prop]);

const kebab = (name: string) => name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const turnEntries = turns.flatMap(({ level, ...directions }) =>
  (["previous", "next"] as const).map((direction): CalendarEntry => {
    const { prop, date } = directions[direction];
    return {
      id: `Calendar.${kebab(prop)}.calls`,
      says: `the ${direction} button at the ${level} level calls ${prop} with the new date, then onDateChange, and no other turn handler`,
      about: `prop ${prop}`,
      fixture: node({ defaultLevel: level, ...toldOf(...turnHandlers, "onDateChange") }),
      assert: (rendered) => {
        expect(press(rendered, turnOf(rendered, direction))).toEqual([
          `${prop} ${date}`,
          `onDateChange ${date}`,
        ]);
      },
      status: "holds",
    };
  }),
);

const ariaNames = {
  month: { label: "monthLevelControl", previous: "previousMonth", next: "nextMonth" },
  year: { label: "yearLevelControl", previous: "previousYear", next: "nextYear" },
  decade: { label: undefined, previous: "previousDecade", next: "nextDecade" },
} as const;

const formats = [
  { prop: "monthLabelFormat", level: "month", value: "YY/MM", part: "calendarHeaderLevel" },
  { prop: "yearLabelFormat", level: "year", value: "YY/MM", part: "calendarHeaderLevel" },
  { prop: "decadeLabelFormat", level: "decade", value: "YY", part: "calendarHeaderLevel" },
  { prop: "weekdayFormat", level: "month", value: "dddd", part: "weekday" },
  { prop: "monthsListFormat", level: "year", value: "MMMM", part: "monthsListControl" },
  { prop: "yearsListFormat", level: "decade", value: "YY", part: "yearsListControl" },
] as const;

const formatted = {
  monthLabelFormat: ["April 2022", "22/04"],
  yearLabelFormat: ["2022", "22/04"],
  decadeLabelFormat: ["2020 – 2029", "20 – 29"],
  weekdayFormat: ["Mo", "Monday"],
  monthsListFormat: ["Jan", "January"],
  yearsListFormat: ["2020", "20"],
} as const;

const controlProps = [
  { prop: "getDayProps", level: "month", part: "day" },
  { prop: "getMonthControlProps", level: "year", part: "monthsListControl" },
  { prop: "getYearControlProps", level: "decade", part: "yearsListControl" },
] as const;

const levelEntries: readonly CalendarEntry[] = [
  {
    id: "Calendar.default-level.first",
    says: "without a level it shows the days of a month, and defaultLevel is what it shows at first and not a level that the app holds",
    about: "prop defaultLevel",
    fixture: node(),
    assert: (rendered) => {
      expect(levelOf(rendered), "unset").toBe("month");
      press(rendered, labelsOf(rendered)[0]);
      expect(levelOf(rendered), "after a press of the label").toBe("year");
      rendered.update({ defaultLevel: "decade" });
      expect(levelOf(rendered), "after another defaultLevel").toBe("year");
      const beside = rendered.beside(node({ defaultLevel: "decade", id: "decades" }));
      expect(document.querySelectorAll("#decades td button").length, "years").toBe(10);
      beside.unmount();
    },
    status: "holds",
  },
  {
    id: "Calendar.level.controlled",
    says: "level is what it shows: a press calls onLevelChange and shows the other level only once the app gives it",
    about: "prop level",
    fixture: node({ level: "month", ...toldOf("onLevelChange") }),
    assert: (rendered) => {
      expect(press(rendered, labelsOf(rendered)[0]), "asked").toEqual(["onLevelChange year"]);
      expect(levelOf(rendered), "before the app").toBe("month");
      rendered.update({ level: "year" });
      expect(levelOf(rendered), "after it").toBe("year");
    },
    status: "holds",
  },
  {
    id: "Calendar.on-level-change.calls",
    says: "a label goes one level up, a year shows its months and a month its days, and each calls onLevelChange with the level",
    about: "prop onLevelChange",
    fixture: node(toldOf("onLevelChange")),
    assert: (rendered) => {
      expect(press(rendered, labelsOf(rendered)[0]), "up").toEqual(["onLevelChange year"]);
      expect(press(rendered, labelsOf(rendered)[0]), "up again").toEqual(["onLevelChange decade"]);
      expect(labelsOf(rendered)[0].localName, "the label of the years").toBe("div");
      expect(press(rendered, controlOf(rendered, "2024")), "a year").toEqual([
        "onLevelChange year",
      ]);
      expect(shownIn(rendered), "the year").toEqual(["2024"]);
      expect(press(rendered, controlOf(rendered, "Mar")), "a month").toEqual([
        "onLevelChange month",
      ]);
      expect(shownIn(rendered), "the month").toEqual(["March 2024"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.min-level.lowest",
    says: "minLevel is the lowest level: it is shown in place of a lower one, and a press of its control stays there",
    about: "prop minLevel",
    fixture: node({ minLevel: "year", ...toldOf("onLevelChange", "onMonthSelect") }),
    assert: (rendered) => {
      expect(levelOf(rendered), "at first").toBe("year");
      expect(press(rendered, controlOf(rendered, "Jun")), "a month").toEqual([
        "onMonthSelect 2022-06-01",
      ]);
      expect(levelOf(rendered), "after a press").toBe("year");
      rendered.update({ minLevel: "decade" });
      expect(levelOf(rendered), "a higher minLevel").toBe("decade");
    },
    status: "holds",
  },
  {
    id: "Calendar.min-level.keeps-pages",
    says: "a press of a control at the lowest level keeps the pages, in a later column too",
    about: "prop minLevel",
    fixture: node({
      minLevel: "year",
      numberOfColumns: 2,
      ...toldOf("onDateChange", "onMonthSelect"),
    }),
    assert: (rendered) => {
      const { all, update } = rendered;
      const inSecond = (part: string) => {
        const controls = all({ part });
        return controls[controls.length / 2 + 2];
      };
      expect(press(rendered, inSecond("monthsListControl")), "March of 2023").toEqual([
        "onMonthSelect 2023-03-01",
      ]);
      expect(shownIn(rendered), "the years stay").toEqual(["2022", "2023"]);
      update({ minLevel: "decade", ...toldOf("onDateChange", "onYearSelect") });
      expect(press(rendered, inSecond("yearsListControl")), "the year 2032").toEqual([
        "onYearSelect 2032-01-01",
      ]);
      expect(shownIn(rendered), "the decades stay").toEqual(["2020 – 2029", "2030 – 2039"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.max-level.highest",
    says: "maxLevel is the highest level: it is shown in place of a higher one, and its label is no button",
    about: "prop maxLevel",
    fixture: node({ defaultLevel: "decade", maxLevel: "year" }),
    assert: (rendered) => {
      expect(levelOf(rendered), "at first").toBe("year");
      expect(labelsOf(rendered)[0].localName, "the label").toBe("div");
      rendered.update({ maxLevel: "decade" });
      expect(levelOf(rendered), "a higher maxLevel").toBe("decade");
    },
    status: "holds",
  },
];

const dateEntries: readonly CalendarEntry[] = [
  {
    id: "Calendar.default-date.first",
    says: "defaultDate is the page shown at first, and not a date that the app holds",
    about: "prop defaultDate",
    fixture: node(),
    assert: (rendered) => {
      expect(shownIn(rendered), "at first").toEqual(["April 2022"]);
      press(rendered, turnOf(rendered, "next"));
      expect(shownIn(rendered), "after a turn").toEqual(["May 2022"]);
      rendered.update({ defaultDate: "2001-01-01" });
      expect(shownIn(rendered), "after another defaultDate").toEqual(["May 2022"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.min-date.first-page",
    says: "without a date it shows the month of today, or of minDate when today comes before it",
    about: "prop minDate",
    fixture: unbuilt("Calendar", { monthLabelFormat: "YYYY-MM", minDate: "2999-05-20" }),
    assert: (rendered) => {
      expect(shownIn(rendered), "today before minDate").toEqual(["2999-05"]);
      expect(turnOf(rendered, "previous").matches(":disabled"), "the previous button").toBe(true);
      expect(turnOf(rendered, "next").matches(":disabled"), "the next button").toBe(false);
      const beside = rendered.beside(
        unbuilt("Calendar", { monthLabelFormat: "YYYY-MM", id: "today" }),
      );
      const label = document.querySelector("#today [data-level-control]");
      expect(label?.textContent, "today").toBe(
        Temporal.Now.plainDateISO().toPlainYearMonth().toString(),
      );
      beside.unmount();
    },
    status: "holds",
  },
  {
    id: "Calendar.max-date.first-page",
    says: "without a date it shows the month of maxDate when today comes after it",
    about: "prop maxDate",
    fixture: unbuilt("Calendar", { maxDate: "2001-02-03" }),
    assert: (rendered) => {
      expect(shownIn(rendered), "the page").toEqual(["February 2001"]);
      expect(turnOf(rendered, "next").matches(":disabled"), "the next button").toBe(true);
      expect(turnOf(rendered, "previous").matches(":disabled"), "the previous button").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Calendar.date.controlled",
    says: "date is the page shown: a turn calls onDateChange and shows the other page only once the app gives it",
    about: "prop date",
    fixture: node({ date: shownDate, ...toldOf("onDateChange") }),
    assert: (rendered) => {
      expect(press(rendered, turnOf(rendered, "next")), "asked").toEqual([
        "onDateChange 2022-05-11",
      ]);
      expect(shownIn(rendered), "before the app").toEqual(["April 2022"]);
      rendered.update({ date: new Date("2022-05-11T00:00") });
      expect(shownIn(rendered), "after it").toEqual(["May 2022"]);
    },
    status: "holds",
    decision: "Q114",
  },
  {
    id: "Calendar.on-date-change.calls",
    says: "onDateChange gets a day of the page to show from an arrow, a year and a month, and is not called for the date that is shown",
    about: "prop onDateChange",
    fixture: node({ defaultLevel: "decade", ...toldOf("onDateChange") }),
    assert: (rendered) => {
      expect(press(rendered, controlOf(rendered, "2024")), "a year").toEqual([
        "onDateChange 2024-01-01",
      ]);
      expect(press(rendered, turnOf(rendered, "next")), "an arrow").toEqual([
        "onDateChange 2025-01-01",
      ]);
      expect(press(rendered, controlOf(rendered, "Jan")), "the date shown").toEqual([]);
    },
    status: "holds",
  },
  ...turnEntries,
  {
    id: "Calendar.on-month-select.calls",
    says: "a press of a month calls onMonthSelect with its first day",
    about: "prop onMonthSelect",
    fixture: node({ defaultLevel: "year", ...toldOf("onMonthSelect", "onYearSelect") }),
    assert: (rendered) => {
      expect(press(rendered, controlOf(rendered, "Jun"))).toEqual(["onMonthSelect 2022-06-01"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.on-year-select.calls",
    says: "a press of a year calls onYearSelect with its first day",
    about: "prop onYearSelect",
    fixture: node({ defaultLevel: "decade", ...toldOf("onMonthSelect", "onYearSelect") }),
    assert: (rendered) => {
      expect(press(rendered, controlOf(rendered, "2027"))).toEqual(["onYearSelect 2027-01-01"]);
    },
    status: "holds",
  },
  ...(
    [
      { prop: "onMonthMouseEnter", level: "year", name: "Jun", date: "2022-06-01" },
      { prop: "onYearMouseEnter", level: "decade", name: "2027", date: "2027-01-01" },
    ] as const
  ).map(({ prop, level, name, date }): CalendarEntry => ({
    id: `Calendar.${kebab(prop)}.calls`,
    says: `the pointer entering a control of the ${level} level calls ${prop} with the event and its date`,
    about: `prop ${prop}`,
    fixture: node({
      defaultLevel: level,
      ...toldOf("onMonthMouseEnter", "onYearMouseEnter"),
    }),
    assert: (rendered) => {
      const heard = callsOf(rendered, () => {
        controlOf(rendered, name).dispatchEvent(new MouseEvent("mouseenter"));
      });
      expect(heard).toEqual([`${prop} mouseenter ${date}`]);
    },
    status: "holds",
  })),
  {
    id: "Calendar.number-of-columns.pages",
    says: "numberOfColumns shows that many pages at every level, and an arrow turns all of them",
    about: "prop numberOfColumns",
    fixture: node({ numberOfColumns: 2 }),
    assert: (rendered) => {
      expect(shownIn(rendered), "months").toEqual(["April 2022", "May 2022"]);
      press(rendered, turnOf(rendered, "next"));
      expect(shownIn(rendered), "after a turn").toEqual(["June 2022", "July 2022"]);
      press(rendered, labelsOf(rendered)[0]);
      expect(shownIn(rendered), "years").toEqual(["2022", "2023"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.columns-to-scroll.turn",
    says: "columnsToScroll is how many pages an arrow turns",
    about: "prop columnsToScroll",
    fixture: node({ numberOfColumns: 2, columnsToScroll: 1 }),
    assert: (rendered) => {
      press(rendered, turnOf(rendered, "next"));
      expect(shownIn(rendered), "1").toEqual(["May 2022", "June 2022"]);
      rendered.update({ columnsToScroll: 3 });
      press(rendered, turnOf(rendered, "previous"));
      expect(shownIn(rendered), "3").toEqual(["February 2022", "March 2022"]);
    },
    status: "holds",
  },
];

const headerEntries: readonly CalendarEntry[] = [
  {
    id: "Calendar.aria-labels.reach",
    says: "ariaLabels names the label and the arrows of each level, over previousLabel and nextLabel",
    about: "prop ariaLabels",
    fixture: node({
      previousLabel: "Back",
      nextLabel: "On",
      ariaLabels: Object.fromEntries(
        Object.values(ariaNames).flatMap((names) =>
          Object.values(names).flatMap((name) => (name === undefined ? [] : [[name, `#${name}`]])),
        ),
      ),
    }),
    assert: (rendered) => {
      for (const level of ["month", "year", "decade"] as const) {
        rendered.update({ level });
        const { label, previous, next } = ariaNames[level];
        expect(
          [turnOf(rendered, "previous"), ...labelsOf(rendered), turnOf(rendered, "next")].map(
            ({ ariaLabel }) => ariaLabel,
          ),
          level,
        ).toEqual([`#${previous}`, label === undefined ? null : `#${label}`, `#${next}`]);
      }
    },
    status: "holds",
  },
  ...(["previous", "next"] as const).flatMap((direction): readonly CalendarEntry[] => [
    {
      id: `Calendar.${direction}-label.reaches`,
      says: `${direction}Label names the ${direction} button at every level`,
      about: `prop ${direction}Label`,
      fixture: node({ [`${direction}Label`]: "Turn" }),
      assert: (rendered) => {
        for (const level of ["month", "year", "decade"]) {
          rendered.update({ level });
          expect(turnOf(rendered, direction).ariaLabel, level).toBe("Turn");
        }
      },
      status: "holds",
    },
    {
      id: `Calendar.${direction}-icon.reaches`,
      says: `${direction}Icon takes the place of the arrow of the ${direction} button at every level`,
      about: `prop ${direction}Icon`,
      fixture: node({ [`${direction}Icon`]: "»" }),
      assert: (rendered) => {
        for (const level of ["month", "year", "decade"]) {
          rendered.update({ level });
          expect(turnOf(rendered, direction).textContent, level).toBe("»");
        }
      },
      status: "holds",
    },
  ]),
  {
    id: "Calendar.header-controls-order.reaches",
    says: "headerControlsOrder is the order of the controls of the header",
    about: "prop headerControlsOrder",
    fixture: node({ headerControlsOrder: ["next", "previous", "level"] }),
    assert: ({ at }) => {
      expect(
        [...at({ part: "calendarHeader" }).children].map((control) =>
          control.getAttribute("data-direction"),
        ),
      ).toEqual(["next", "previous", null]);
    },
    status: "holds",
  },
  ...formats.map(({ prop, level, value, part }): CalendarEntry => ({
    id: `Calendar.${kebab(prop)}.reaches`,
    says: `${prop} writes the text of the ${level} level`,
    about: `prop ${prop}`,
    fixture: node({ defaultLevel: level }),
    assert: ({ all, update }) => {
      const [unset, given] = formatted[prop];
      expect(all({ part })[0].textContent, "unset").toBe(unset);
      update({ [prop]: value });
      expect(all({ part })[0].textContent, "given").toBe(given);
    },
    status: "holds",
  })),
  ...controlProps.map(({ prop, level, part }): CalendarEntry => ({
    id: `Calendar.${kebab(prop)}.reaches`,
    says: `${prop} gives the controls of the ${level} level their props, and an onClick there runs too`,
    about: `prop ${prop}`,
    fixture: node({
      defaultLevel: level,
      [prop]: (date: string) => ({ "data-date": date, onClick: () => told("own")(date) }),
    }),
    assert: (rendered) => {
      const control = rendered.all({ part }).at(-1);
      if (control === undefined) throw new Error(`There is no ${part}.`);
      const { date } = control.dataset;
      expect(date, "the prop").toMatch(/^20\d\d-/u);
      expect(press(rendered, control), "its onClick").toEqual([`own ${date}`]);
    },
    status: "holds",
  })),
  {
    id: "Calendar.locale.reaches",
    says: "the texts of every level are in the locale of the DatesProvider, over which locale wins",
    about: "prop locale",
    fixture: fixture("DatesProvider", { settings: { locale: "ru" } }, [
      node({ monthsListFormat: "MMMM" }),
    ]),
    assert: (rendered) => {
      const text = (part: string) => rendered.at({ of: "Calendar", part }).textContent;
      expect(text("calendarHeaderLevel"), "of the provider").toMatch(/^апрель/u);
      rendered.update({ locale: "ja", level: "year" }, 1);
      expect(text("monthsListControl"), "its own").toBe("1月");
    },
    status: "holds",
  },
];

const jumps = [
  { key: "ArrowUp", shiftKey: false, prop: "onPreviousYear", date: "2021-04-11" },
  { key: "ArrowDown", shiftKey: false, prop: "onNextYear", date: "2023-04-11" },
  { key: "ArrowUp", shiftKey: true, prop: "onPreviousDecade", date: "2012-04-11" },
  { key: "ArrowDown", shiftKey: true, prop: "onNextDecade", date: "2032-04-11" },
] as const;

const leftToTheBrowser = { heard: [], isTaken: false } as const;

const keyEntries: readonly CalendarEntry[] = [
  {
    id: "Calendar.enable-keyboard-navigation.years",
    says: "with Ctrl or Cmd, ArrowUp and ArrowDown go a year back and on, and ten years with Shift, at every level",
    about: "prop enableKeyboardNavigation",
    fixture: node({ date: shownDate, ...toldOf(...turnHandlers, "onDateChange") }),
    assert: (rendered) => {
      for (const level of ["month", "year", "decade"]) {
        rendered.update({ level });
        turnOf(rendered, "next").focus();
        for (const { key, shiftKey, prop, date } of jumps) {
          for (const held of ["ctrlKey", "metaKey"]) {
            expect(
              pressKey(rendered, key, { shiftKey, [held]: true }),
              `${held} ${key} ${level}`,
            ).toEqual({ heard: [`${prop} ${date}`, `onDateChange ${date}`], isTaken: true });
          }
        }
      }
    },
    status: "holds",
  },
  {
    id: "Calendar.enable-keyboard-navigation.months",
    says: "y shows the months in place of the days, and is left to the browser with Ctrl, Alt or Cmd, at another level and where maxLevel is month",
    about: "prop enableKeyboardNavigation",
    fixture: node(toldOf("onLevelChange")),
    assert: (rendered) => {
      controlOf(rendered, "15 April 2022").focus();
      for (const held of ["ctrlKey", "altKey", "metaKey"]) {
        expect(pressKey(rendered, "y", { [held]: true }), held).toEqual(leftToTheBrowser);
      }
      rendered.update({ maxLevel: "month" });
      expect(pressKey(rendered, "y"), "maxLevel month").toEqual(leftToTheBrowser);
      rendered.update({ maxLevel: "decade" });
      expect(pressKey(rendered, "y"), "y").toEqual({
        heard: ["onLevelChange year"],
        isTaken: true,
      });
      expect(isAtTheTabStop(), "the focus").toBe(true);
      expect(pressKey(rendered, "y"), "at the months").toEqual(leftToTheBrowser);
    },
    status: "holds",
  },
  {
    id: "Calendar.enable-keyboard-navigation.off",
    says: "enableKeyboardNavigation={false} leaves the year keys and y to the browser, and keeps the arrow keys among the days",
    about: "prop enableKeyboardNavigation",
    fixture: node({ enableKeyboardNavigation: false, ...toldOf("onDateChange", "onLevelChange") }),
    assert: (rendered) => {
      controlOf(rendered, "15 April 2022").focus();
      expect(pressKey(rendered, "y"), "y").toEqual(leftToTheBrowser);
      expect(pressKey(rendered, "ArrowDown", { ctrlKey: true }), "Ctrl ArrowDown").toEqual(
        leftToTheBrowser,
      );
      pressKey(rendered, "PageDown", { shiftKey: true });
      expect(focused(), "Shift PageDown goes a month on").toBe("15 May 2022");
      pressKey(rendered, "ArrowRight");
      expect(focused(), "ArrowRight").toBe("16 May 2022");
    },
    status: "holds",
  },
  {
    id: "Calendar.enable-keyboard-navigation.year-from-a-day",
    says: "Shift with PageUp and PageDown goes to the same day a year away",
    about: "prop enableKeyboardNavigation",
    fixture: node(toldOf("onNextYear", "onPreviousYear", "onNextMonth")),
    assert: (rendered) => {
      controlOf(rendered, "15 April 2022").focus();
      expect(pressKey(rendered, "PageDown", { shiftKey: true }).heard.length, "on").toBe(1);
      expect(focused(), "the day a year on").toBe("15 April 2023");
      expect(calls[0], "its handler").toMatch(/^onNextYear 2023-04-/u);
      pressKey(rendered, "PageUp", { shiftKey: true });
      expect(calls[0], "the handler of a year back").toMatch(/^onPreviousYear 2022-04-/u);
      expect(focused(), "the day again").toBe("15 April 2022");
    },
    status: "holds",
    decision: "Q117",
  },
  {
    id: "Calendar.enable-keyboard-navigation.jump-from-a-day",
    says: "with Ctrl or Cmd, ArrowDown and ArrowUp take the focus from a day to the same day a year away, and with Shift ten years, or to the nearest day that is enabled",
    about: "prop enableKeyboardNavigation",
    fixture: node(toldOf("onNextYear", "onNextDecade", "onPreviousYear")),
    assert: (rendered) => {
      const { update } = rendered;
      const jump = (key: string, shiftKey = false) => {
        const { heard, isTaken } = pressKey(rendered, key, { ctrlKey: true, shiftKey });
        expect(isTaken, key).toBe(true);
        return [heard.join(), focused()];
      };
      controlOf(rendered, "15 April 2022").focus();
      expect(jump("ArrowDown")).toEqual(["onNextYear 2023-04-11", "15 April 2023"]);
      expect(jump("ArrowDown", true)).toEqual(["onNextDecade 2033-04-11", "15 April 2033"]);
      expect(jump("ArrowUp")).toEqual(["onPreviousYear 2032-04-11", "15 April 2032"]);
      update({ excludeDate: (date: string) => date >= "2033-04-10" });
      expect(jump("ArrowDown"), "to an enabled day").toEqual([
        "onNextYear 2033-04-11",
        "9 April 2033",
      ]);
      update({ excludeDate: undefined, maxDate: "2033-04-20" });
      expect(jump("ArrowDown"), "at the bound").toEqual(["", "9 April 2033"]);
      update({ maxDate: undefined, numberOfColumns: 2 });
      expect(jump("ArrowDown"), "two pages").toEqual(["onNextYear 2035-04-11", "9 April 2035"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.enable-keyboard-navigation.typed",
    says: "a y typed in a field or a select inside the calendar is left to it",
    about: "prop enableKeyboardNavigation",
    fixture: node({ withNativeLevelSelect: true, ...toldOf("onLevelChange") }),
    assert: (rendered) => {
      selectOf(rendered, "month").focus();
      expect(pressKey(rendered, "y"), "in the select of the months").toEqual(leftToTheBrowser);
      const field = document.createElement("input");
      rendered.root.append(field);
      field.focus();
      expect(pressKey(rendered, "y"), "in a field").toEqual(leftToTheBrowser);
      field.remove();
    },
    status: "holds",
  },
  {
    id: "Calendar.enable-keyboard-navigation.disabled-turn",
    says: "a year key that disables the arrow in focus hands the focus to the grid, or to the other arrow where the grid has nothing enabled",
    about: "prop enableKeyboardNavigation",
    fixture: node({ maxDate: "2023-04-20" }),
    assert: (rendered) => {
      rendered.root.querySelector<HTMLElement>('button[data-direction="next"]')?.focus();
      pressKey(rendered, "ArrowDown", { ctrlKey: true });
      expect(focused(), "the tab stop of the grid").toBe("27 March 2023");
      rendered.update({ columnsToScroll: 3 });
      rendered.root.querySelector<HTMLElement>('button[data-direction="previous"]')?.click();
      rendered.update({ columnsToScroll: 6 });
      const next = rendered.root.querySelector<HTMLElement>('button[data-direction="next"]');
      next?.focus();
      next?.click();
      rendered.update({});
      expect(shownIn(rendered), "a page past the last date").toEqual(["July 2023"]);
      expect(focused(), "where no day is enabled").toBe("Previous");
    },
    status: "holds",
  },
  {
    id: "Calendar.enable-keyboard-navigation.only-label",
    says: "a month picked where no day and no arrow is enabled hands the focus to the label",
    about: "prop enableKeyboardNavigation",
    fixture: node({
      defaultLevel: "year",
      defaultDate: "2026-01-01",
      minDate: "2026-01-01",
      maxDate: "2026-01-31",
      excludeDate: () => true,
    }),
    assert: (rendered) => {
      const [january] = rendered.all({ part: "monthsListControl" });
      january.focus();
      january.click();
      rendered.update({});
      expect(shownIn(rendered), "the days").toEqual(["January 2026"]);
      expect(document.activeElement).toBe(labelsOf(rendered)[0]);
    },
    status: "holds",
  },
  {
    id: "Calendar.enable-keyboard-navigation.prevented",
    says: "a key whose default the app prevents asks for nothing",
    about: "prop enableKeyboardNavigation",
    fixture: node({
      onKeyDown: (event: KeyboardEvent) => event.preventDefault(),
      ...toldOf("onLevelChange", "onDateChange"),
    }),
    assert: (rendered) => {
      labelsOf(rendered)[0].focus();
      expect(pressKey(rendered, "y").heard, "y").toEqual([]);
      expect(pressKey(rendered, "ArrowDown", { ctrlKey: true }).heard, "a year").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Calendar.max-date.year-keys",
    says: "a year key stops at maxDate, and at its month is taken and asks for nothing",
    about: "prop maxDate",
    fixture: node({ maxDate: "2022-06-20", ...toldOf("onDateChange") }),
    assert: (rendered) => {
      labelsOf(rendered)[0].focus();
      expect(pressKey(rendered, "ArrowDown", { ctrlKey: true }).heard, "to the bound").toEqual([
        "onDateChange 2022-06-20",
      ]);
      expect(pressKey(rendered, "ArrowDown", { ctrlKey: true }), "at the bound").toEqual({
        heard: [],
        isTaken: true,
      });
    },
    status: "holds",
    decision: "Q113",
  },
  {
    id: "Calendar.level.focus",
    says: "a label pressed leaves the focus on the label of its column, or in the grid where that is no button, and a year or a month pressed takes it to the grid",
    about: "prop level",
    fixture: node({ numberOfColumns: 2 }),
    assert: (rendered) => {
      press(rendered, labelsOf(rendered)[1]);
      expect(document.activeElement, "the label").toBe(labelsOf(rendered)[1]);
      press(rendered, labelsOf(rendered)[0]);
      expect(isAtTheTabStop(), "no level above").toBe(true);
      press(rendered, controlOf(rendered, "2024"));
      expect(isAtTheTabStop(), "after a year").toBe(true);
      press(rendered, controlOf(rendered, "Mar"));
      expect(isAtTheTabStop(), "after a month").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Calendar.static.keys",
    says: "static takes no key and moves no focus when the level changes",
    about: "prop static",
    fixture: node({ static: true, ...toldOf("onLevelChange", "onDateChange") }),
    assert: (rendered) => {
      const [label] = labelsOf(rendered);
      label.focus();
      expect(pressKey(rendered, "y"), "y").toEqual(leftToTheBrowser);
      expect(pressKey(rendered, "ArrowDown", { ctrlKey: true }), "Ctrl ArrowDown").toEqual(
        leftToTheBrowser,
      );
      expect(press(rendered, label), "the label").toEqual(["onLevelChange year"]);
      expect(isAtTheTabStop(), "the grid").toBe(false);
    },
    status: "holds",
  },
];

const selectEntries: readonly CalendarEntry[] = [
  {
    id: "Calendar.with-native-level-select.shown",
    says: "withNativeLevelSelect shows a select of the months and one of the years in place of the label at the month level, one of the years at the year level, and the label at the decade level",
    about: "prop withNativeLevelSelect",
    fixture: node({ withNativeLevelSelect: true }),
    assert: (rendered) => {
      const fields = () =>
        rendered
          .all({ part: "calendarHeaderSelect" })
          .map((select) => [select.dataset.select, select.ariaLabel]);
      const chosen = (field: "month" | "year") =>
        selectOf(rendered, field).selectedOptions[0].textContent;
      expect(fields(), "month").toEqual([
        ["month", "Month"],
        ["year", "Year"],
      ]);
      expect([chosen("month"), chosen("year")], "chosen").toEqual(["April", "2022"]);
      expect(labelsOf(rendered)[0].localName, "the label").toBe("div");
      rendered.update({ level: "year" });
      expect(fields(), "year").toEqual([["year", "Year"]]);
      rendered.update({ level: "decade" });
      expect(fields(), "decade").toEqual([]);
      expect(shownIn(rendered), "the label").toEqual(["2020 – 2029"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.with-native-level-select.chooses",
    says: "a month or a year chosen is shown, within minDate and maxDate, and onDateChange gets its date",
    about: "prop withNativeLevelSelect",
    fixture: node({
      withNativeLevelSelect: true,
      maxDate: "2024-03-10",
      ...toldOf("onDateChange", "onLevelChange", "onNextYear"),
    }),
    assert: (rendered) => {
      const values = () =>
        (["month", "year"] as const).map((field) => selectOf(rendered, field).value);
      expect(chooseIn(rendered, "month", 8), "September").toEqual(["onDateChange 2022-09-11"]);
      expect(values(), "September").toEqual(["8", "2022"]);
      expect(chooseIn(rendered, "year", 2024), "past maxDate").toEqual(["onDateChange 2024-03-10"]);
      expect(values(), "the month of maxDate").toEqual(["2", "2024"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.with-native-level-select.controlled",
    says: "a date that the app holds keeps the selects at it until the app gives another, and without onDateChange they are disabled",
    about: "prop withNativeLevelSelect",
    fixture: node({ withNativeLevelSelect: true, date: shownDate, ...toldOf("onDateChange") }),
    assert: (rendered) => {
      expect(chooseIn(rendered, "month", 0), "asked").toEqual(["onDateChange 2022-01-11"]);
      expect(selectOf(rendered, "month").value, "still shown").toBe("3");
      rendered.update({ onDateChange: undefined });
      expect(selectOf(rendered, "month").disabled, "no handler").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Calendar.years-select-range.options",
    says: "the years to choose from go from the first to the last of yearsSelectRange, or else from minDate to maxDate, or from 100 years ago to 50 years from now, and hold the year shown",
    about: "prop yearsSelectRange",
    fixture: node({ withNativeLevelSelect: true }),
    assert: (rendered) => {
      const ends = () => {
        const { options } = selectOf(rendered, "year");
        return [options[0], options[options.length - 1]].map(({ value }) => Number(value));
      };
      const { year } = Temporal.Now.plainDateISO();
      expect(ends(), "around today").toEqual([year - 100, year + 50]);
      rendered.update({ minDate: "2020-05-05", maxDate: "2024-05-05" });
      expect(ends(), "in the bounds").toEqual([2020, 2024]);
      rendered.update({ yearsSelectRange: [2021, 2023] });
      expect(ends(), "in the range").toEqual([2021, 2023]);
      rendered.update({ yearsSelectRange: [2030, 2031] });
      expect(ends(), "with the year shown").toEqual([2022, 2031]);
    },
    status: "holds",
  },
];

const lookEntries: readonly CalendarEntry[] = [
  {
    id: "Calendar.root.levels-group",
    says: "the root is a div with data-calendar that holds the pages of its level side by side, 16 pixels apart",
    about: "part root",
    fixture: node(),
    assert: ({ root, at }) => {
      expect(root.localName, "root tag").toBe("div");
      expect(root.hasAttribute("data-calendar"), "data-calendar").toBe(true);
      expect([...root.children], "the group").toEqual([at({ part: "levelsGroup" })]);
    },
    status: "holds",
  },
  {
    id: "Calendar.parts.each-level",
    says: "each level names its own parts, and classes, styles and attributes reach them",
    about: "every part",
    fixture: node({
      classes: eachListPart((part) => `mine-${part}`),
      styles: eachListPart(() => ({ "outline-color": "rgb(1, 2, 3)" })),
      attributes: eachListPart((part) => ({ "data-mine": part })),
      ...still,
    }),
    assert: ({ all, update }) => {
      for (const [level, table] of [
        ["year", "monthsList"],
        ["decade", "yearsList"],
      ] as const) {
        update({ level });
        for (const part of listParts.filter((name) => name.startsWith(table))) {
          const drawn = all({ part });
          expect(drawn.length, part).toBeGreaterThan(0);
          for (const element of drawn) {
            expect(element.classList.contains(`mine-${part}`), `${part}, a class`).toBe(true);
            expect(computed(element, "outline-color"), `${part}, a style`).toBe("rgb(1, 2, 3)");
            expect(element.dataset.mine, `${part}, an attribute`).toBe(part);
          }
        }
      }
    },
    status: "holds",
  },
  {
    id: "Calendar.parts.select",
    says: "classes, styles and attributes reach the native selects",
    about: "part calendarHeaderSelect",
    fixture: node({
      withNativeLevelSelect: true,
      classes: { calendarHeaderSelect: "mine-select" },
      styles: { calendarHeaderSelect: { "outline-color": "rgb(1, 2, 3)" } },
      attributes: { calendarHeaderSelect: { "data-mine": "select" } },
      ...still,
    }),
    assert: ({ root, at }) => {
      expect(root.querySelectorAll("select.mine-select[data-mine=select]").length).toBe(2);
      expect(computed(at({ part: "calendarHeaderSelect" }), "outline-color")).toBe("rgb(1, 2, 3)");
    },
    status: "holds",
  },
  {
    id: "Calendar.theme.parts",
    says: "a theme gives classes to the parts of every level through this component",
    about: "every part",
    fixture: {
      ...node(),
      provider: {
        unbuilt: {
          theme: {
            components: { Calendar: { classes: { day: "themed", yearsListControl: "themed" } } },
          },
        },
      },
    },
    assert: ({ root, update }) => {
      expect(root.querySelectorAll(".themed").length, "days").toBe(42);
      update({ level: "decade" });
      expect(root.querySelectorAll(".themed").length, "years").toBe(10);
    },
    status: "holds",
  },
  {
    id: "Calendar.unstyled.reaches",
    says: "unstyled drops the look of the header and of the table",
    about: "every part",
    fixture: node({ unstyled: true }),
    assert: (rendered) => {
      const heights = () =>
        ["calendarHeaderControl", "day"].map((part) => computed(rendered.at({ part }), "height"));
      expect(heights(), "true").not.toContain("36px");
      rendered.update({ unstyled: false });
      expect(heights(), "false").toEqual(["36px", "36px"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.size.reaches",
    says: "size is that of the header and of every control, by name or as a length",
    about: "prop size",
    fixture: node(),
    assert: (rendered) => {
      const heights = () => [
        ...new Set(
          [...rendered.root.querySelectorAll("button")].map((each) => computed(each, "height")),
        ),
      ];
      expect(heights(), "no size").toEqual(["36px"]);
      rendered.update({ size: "lg" });
      expect(heights(), "lg").toEqual(["48px"]);
      rendered.update({ size: 40, level: "decade" });
      expect(heights(), "a number").toEqual(["40px"]);
    },
    status: "holds",
  },
  {
    id: "Calendar.full-width.reaches",
    says: "fullWidth makes the calendar as wide as its parent and shares the width among the pages",
    about: "prop fullWidth",
    fixture: node({ fullWidth: true, numberOfColumns: 2 }),
    assert: (rendered) => {
      rendered.container.style.width = "1016px";
      const widths = () =>
        rendered.all({ part: "month" }).map((page) => page.getBoundingClientRect().width);
      expect(widths(), "true").toEqual([500, 500]);
      rendered.update({ fullWidth: false });
      expect(Math.max(...widths()), "false").toBeLessThan(400);
    },
    status: "holds",
  },
  {
    id: "Calendar.with-cell-spacing.reaches",
    says: "the cells keep half a pixel around each control, and withCellSpacing={false} takes it off",
    about: "prop withCellSpacing",
    fixture: node(),
    assert: (rendered) => {
      const spacing = (part: string) => computed(rendered.at({ part }), "padding-top");
      expect(spacing("monthCell"), "unset").toBe("0.5px");
      rendered.update({ withCellSpacing: false });
      expect(spacing("monthCell"), "false").toBe("0px");
      rendered.update({ level: "year" });
      expect(spacing("monthsListCell"), "at the year level").toBe("0px");
    },
    status: "holds",
  },
  ...(["month", "year", "decade"] as const).map((level): CalendarEntry => ({
    id: `Calendar.accessibility.axe-${level}`,
    says: `it has no accessibility violation at the ${level} level, with the native selects too`,
    about: "every part",
    fixture: node({ level, numberOfColumns: 2, ...still }),
    assert: async ({ axe, update }) => {
      expect(await axe(), "the label").toEqual([]);
      update({ withNativeLevelSelect: true });
      expect(await axe(), "the selects").toEqual([]);
    },
    status: "holds",
  })),
];

export const calendarSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Calendar",
      reference,
      fixture: (props) => node({ withWeekNumbers: true, ...props }),
      partsElsewhere: ["calendarHeaderSelect", "weekControl", ...listParts],
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        "static classes": "holds",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("Calendar", (props) => node({ size: 8, ...props })),
    ...levelEntries,
    ...dateEntries,
    ...headerEntries,
    ...keyEntries,
    ...selectEntries,
    ...(pageEntries as readonly CalendarEntry[]),
    ...(listEntries as readonly CalendarEntry[]),
    ...lookEntries,
  ],
};
