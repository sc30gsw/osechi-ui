import { expect } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, Props, Rendered } from "#/spec/format.ts";

export const shownDate = "2022-04-11";

type Reached = readonly [key: string, date: string, column?: number];

type Walk = { readonly from: string; readonly steps: readonly Reached[] };

type Page = {
  readonly level: "month" | "year" | "decade";
  readonly format: "monthLabelFormat" | "yearLabelFormat" | "decadeLabelFormat";
  readonly labels: {
    readonly tokens: string;
    readonly called: string;
    readonly unreadable: string;
  };
  readonly pages: readonly [string, string, string];
  readonly dates: {
    readonly inside: string;
    readonly before: string;
    readonly after: string;
  };
  readonly control: "day" | "monthsListControl" | "yearsListControl";
  readonly controls: number;
  readonly controlProps: "getDayProps" | "getMonthControlProps" | "getYearControlProps";
  readonly keys: {
    readonly inside: Walk;
    readonly mirrored: Walk;
    readonly columns: Walk;
    readonly edge: { readonly from: string; readonly first: string };
    readonly past: Walk & { readonly disabled: readonly string[] };
  };
};

type Shown = Pick<Rendered, "root" | "at" | "all">;

const kebabCase = (name: string) =>
  name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const calendarPages = [
  {
    level: "month",
    format: "monthLabelFormat",
    labels: { tokens: "22/04", called: "#2022-04-11", unreadable: "Invalid Date" },
    pages: ["April 2022", "May 2022", "June 2022"],
    dates: { inside: "2022-04-20", before: "2022-03-31", after: "2022-05-01" },
    control: "day",
    controls: 42,
    controlProps: "getDayProps",
    keys: {
      inside: {
        from: "2022-04-15",
        steps: [
          ["ArrowRight", "2022-04-16"],
          ["ArrowDown", "2022-04-23"],
          ["ArrowLeft", "2022-04-22"],
          ["ArrowUp", "2022-04-15"],
        ],
      },
      mirrored: {
        from: "2022-04-15",
        steps: [
          ["ArrowRight", "2022-04-14"],
          ["ArrowLeft", "2022-04-15"],
          ["ArrowLeft", "2022-04-16"],
        ],
      },
      columns: {
        from: "2022-04-30",
        steps: [
          ["ArrowRight", "2022-05-01", 1],
          ["ArrowLeft", "2022-04-30", 0],
          ["ArrowDown", "2022-05-07", 1],
          ["ArrowUp", "2022-04-30", 0],
        ],
      },
      edge: { from: "2022-03-28", first: "2022-04-01" },
      past: {
        disabled: ["2022-04-16", "2022-04-17"],
        from: "2022-04-15",
        steps: [
          ["ArrowRight", "2022-04-18"],
          ["ArrowLeft", "2022-04-15"],
        ],
      },
    },
  },
  {
    level: "year",
    format: "yearLabelFormat",
    labels: { tokens: "22/04", called: "#2022-04-11", unreadable: "Invalid Date" },
    pages: ["2022", "2023", "2024"],
    dates: { inside: "2022-08-20", before: "2021-12-31", after: "2023-01-01" },
    control: "monthsListControl",
    controls: 12,
    controlProps: "getMonthControlProps",
    keys: {
      inside: {
        from: "2022-05-01",
        steps: [
          ["ArrowRight", "2022-06-01"],
          ["ArrowDown", "2022-09-01"],
          ["ArrowLeft", "2022-08-01"],
          ["ArrowUp", "2022-05-01"],
        ],
      },
      mirrored: {
        from: "2022-05-01",
        steps: [
          ["ArrowRight", "2022-04-01"],
          ["ArrowLeft", "2022-05-01"],
          ["ArrowLeft", "2022-06-01"],
        ],
      },
      columns: {
        from: "2022-12-01",
        steps: [
          ["ArrowRight", "2023-01-01", 1],
          ["ArrowUp", "2022-10-01", 0],
          ["ArrowDown", "2023-01-01", 1],
          ["ArrowLeft", "2022-12-01", 0],
        ],
      },
      edge: { from: "2022-01-01", first: "2022-01-01" },
      past: {
        disabled: ["2022-06-01", "2022-07-01"],
        from: "2022-05-01",
        steps: [
          ["ArrowRight", "2022-08-01"],
          ["ArrowLeft", "2022-05-01"],
        ],
      },
    },
  },
  {
    level: "decade",
    format: "decadeLabelFormat",
    labels: {
      tokens: "20/01 – 29/01",
      called: "#2020-01-01,2029-01-01",
      unreadable: "Invalid Date – Invalid Date",
    },
    pages: ["2020 – 2029", "2030 – 2039", "2040 – 2049"],
    dates: { inside: "2027-05-20", before: "2019-12-31", after: "2030-01-01" },
    control: "yearsListControl",
    controls: 10,
    controlProps: "getYearControlProps",
    keys: {
      inside: {
        from: "2024-01-01",
        steps: [
          ["ArrowRight", "2025-01-01"],
          ["ArrowDown", "2028-01-01"],
          ["ArrowLeft", "2027-01-01"],
          ["ArrowUp", "2024-01-01"],
        ],
      },
      mirrored: {
        from: "2024-01-01",
        steps: [
          ["ArrowRight", "2023-01-01"],
          ["ArrowLeft", "2024-01-01"],
          ["ArrowLeft", "2025-01-01"],
        ],
      },
      columns: {
        from: "2029-01-01",
        steps: [
          ["ArrowRight", "2030-01-01", 1],
          ["ArrowRight", "2031-01-01", 1],
          ["ArrowUp", "2027-01-01", 0],
          ["ArrowDown", "2031-01-01", 1],
        ],
      },
      edge: { from: "2020-01-01", first: "2020-01-01" },
      past: {
        disabled: ["2025-01-01", "2026-01-01"],
        from: "2024-01-01",
        steps: [
          ["ArrowRight", "2027-01-01"],
          ["ArrowLeft", "2024-01-01"],
        ],
      },
    },
  },
] as const satisfies readonly Page[];

const asked: string[] = [];

const press = (key: string, held: KeyboardEventInit = {}) =>
  !document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...held }),
  );

const labelsOf = ({ all }: Shown) =>
  all({ of: "Calendar", part: "calendarHeaderLevel" }).map(({ textContent }) => textContent);
const disabledTurns = ({ all }: Shown) =>
  all({ of: "Calendar", part: "calendarHeaderControl" })
    .filter((turn) => turn.matches(":disabled"))
    .map((turn) => turn.getAttribute("data-direction"));

const datedBy = (controlProps: Page["controlProps"], disabled: readonly string[] = []): Props => ({
  [controlProps]: (date: string) => ({
    "data-date": date,
    ...(disabled.includes(date) ? { disabled: true } : {}),
  }),
});

function walkedOn(part: Page["control"]) {
  const controlAt = ({ all }: Shown, date: string) => {
    const controls = all({ of: "Calendar", part }).filter(
      (control) => control.dataset.date === date,
    );
    return controls.findLast((control) => !control.hasAttribute("data-outside")) ?? controls[0];
  };
  const reachedIn = ({ all }: Shown) => {
    const { activeElement } = document;
    return {
      date: activeElement instanceof HTMLElement ? activeElement.dataset.date : undefined,
      column: all({ of: "Calendar", part: "calendarHeader" }).findIndex(
        (header) => header.parentElement?.contains(activeElement) === true,
      ),
    };
  };
  const start = (rendered: Shown, date: string) => {
    controlAt(rendered, date)?.focus();
    expect(reachedIn(rendered).date, "at first").toBe(date);
  };
  return {
    reachedIn,
    start,
    walk: (rendered: Rendered, { from, steps }: Walk) => {
      start(rendered, from);
      for (const [key, date, column = 0] of steps) {
        expect(press(key), `${key} is taken`).toBe(true);
        rendered.update({});
        expect(reachedIn(rendered), `${key} to ${date}`).toEqual({ date, column });
      }
    },
  };
}

function entriesOf(shown: Page): readonly FunctionEntry[] {
  const { level, format, labels, pages, dates, control, controls, controlProps, keys } = shown;
  const id = `Calendar.${level}` as const;
  const node = (props: Props = {}) => unbuilt("Calendar", { level, date: shownDate, ...props });
  const { reachedIn, start, walk } = walkedOn(control);
  const dated = (disabled?: readonly string[]) => datedBy(controlProps, disabled);
  const disabledControls = ({ all }: Shown) =>
    all({ of: "Calendar", part: control }).filter((each) => each.matches(":disabled"));
  return [
    {
      id: `${id}.date.kept`,
      says: `another date at the ${level} level keeps the elements of its page`,
      about: "prop date",
      fixture: node(),
      assert: (rendered) => {
        const { all, at, update } = rendered;
        expect(all({ of: "Calendar", part: control }).length, "controls").toBe(controls);
        update({ date: dates.after });
        expect(labelsOf(rendered), "label of another").not.toEqual([pages[0]]);
        const elements = [
          at({ of: "Calendar", part: "calendarHeaderLevel" }),
          ...all({ of: "Calendar", part: control }),
        ];
        update({ date: shownDate });
        expect(labelsOf(rendered), "label again").toEqual([pages[0]]);
        expect(
          [
            at({ of: "Calendar", part: "calendarHeaderLevel" }),
            ...all({ of: "Calendar", part: control }),
          ].every((each) => elements.includes(each)),
          "the same elements",
        ).toBe(true);
      },
      status: "holds",
    },
    {
      id: `${id}.date.unreadable`,
      says: `a date that is none is labelled Invalid Date at the ${level} level, and calls no ${format}`,
      about: "prop date",
      fixture: node({ date: "no date" }),
      assert: (rendered) => {
        expect(labelsOf(rendered), "tokens").toEqual([labels.unreadable]);
        rendered.update({ [format]: (...given: readonly string[]) => `#${given.join()}` });
        expect(labelsOf(rendered), "a function").toEqual([labels.unreadable]);
      },
      status: "holds",
    },
    {
      id: `${id}.format.function`,
      says: `${format} writes the label from its tokens, or is a function that gives it`,
      about: `prop ${format}`,
      fixture: node({ [format]: "YY/MM" }),
      assert: (rendered) => {
        expect(labelsOf(rendered), "tokens").toEqual([labels.tokens]);
        rendered.update({ [format]: (...given: readonly string[]) => `#${given.join()}` });
        expect(labelsOf(rendered), "a function").toEqual([labels.called]);
      },
      status: "holds",
    },
    {
      id: `${id}.min-date.reaches`,
      says: `minDate disables the previous button when the ${level} page shown holds it or comes before it, and the controls before it`,
      about: "prop minDate",
      fixture: node(),
      assert: (rendered) => {
        expect(disabledTurns(rendered), "no minDate").toEqual([]);
        rendered.update({ minDate: dates.inside });
        expect(disabledTurns(rendered), "inside").toEqual(["previous"]);
        rendered.update({ minDate: dates.before });
        expect(disabledTurns(rendered), "before").toEqual([]);
        rendered.update({ minDate: new Date(`${dates.after}T00:00`) });
        expect(disabledTurns(rendered), "after").toEqual(["previous"]);
        expect(disabledControls(rendered)[0], "the first control").toBe(
          rendered.all({ of: "Calendar", part: control })[0],
        );
        rendered.update({ minDate: null });
        expect(disabledControls(rendered), "none").toEqual([]);
      },
      status: "holds",
    },
    {
      id: `${id}.max-date.reaches`,
      says: `maxDate disables the next button when the last ${level} page shown holds it or comes after it, and the controls after it`,
      about: "prop maxDate",
      fixture: node(),
      assert: (rendered) => {
        rendered.update({ maxDate: dates.inside });
        expect(disabledTurns(rendered), "inside").toEqual(["next"]);
        rendered.update({ maxDate: new Date(`${dates.before}T00:00`) });
        expect(disabledTurns(rendered), "before").toEqual(["next"]);
        expect(disabledControls(rendered).at(-1), "the last control").toBe(
          rendered.all({ of: "Calendar", part: control }).at(-1),
        );
        rendered.update({ maxDate: dates.after });
        expect(disabledTurns(rendered), "after, one page").toEqual([]);
        rendered.update({ numberOfColumns: 2 });
        expect(disabledTurns(rendered), "after, two pages").toEqual(["next"]);
      },
      status: "holds",
    },
    {
      id: `${id}.number-of-columns.pages`,
      says: `numberOfColumns shows that many pages from date on at the ${level} level, with the previous button on the first and the next button on the last alone`,
      about: "prop numberOfColumns",
      fixture: node({ previousLabel: "Back", nextLabel: "On" }),
      assert: (rendered) => {
        const headers = () =>
          rendered
            .all({ of: "Calendar", part: "calendarHeader" })
            .map((header) =>
              [...header.children].flatMap(({ ariaLabel }) => ariaLabel ?? []).join(),
            );
        expect(labelsOf(rendered), "unset").toEqual(pages.slice(0, 1));
        expect(headers(), "unset").toEqual(["Back,On"]);
        rendered.update({ numberOfColumns: 3 });
        expect(labelsOf(rendered), "3").toEqual(pages);
        expect(headers(), "3").toEqual(["Back", "", "On"]);
        rendered.update({ numberOfColumns: 2 });
        expect(headers(), "2").toEqual(["Back", "On"]);
      },
      status: "holds",
    },
    {
      id: `${id}.keys.inside`,
      says: `the arrow keys move focus on the page shown at the ${level} level`,
      about: "prop date",
      fixture: node(dated()),
      assert: (rendered) => {
        walk(rendered, keys.inside);
      },
      status: "holds",
    },
    {
      id: `${id}.keys.mirrored`,
      says: `from right to left, ArrowRight and ArrowLeft change places at the ${level} level`,
      about: "prop date",
      fixture: fixture("DirectionProvider", { initialDirection: "rtl", detectDirection: false }, [
        node(dated()),
      ]),
      assert: (rendered) => {
        walk(rendered, keys.mirrored);
      },
      status: "holds",
      decision: "Q113",
    },
    {
      id: `${id}.keys.columns`,
      says: `an arrow key goes on from one page to the page beside it at the ${level} level, and back`,
      about: "prop numberOfColumns",
      fixture: node({ numberOfColumns: 2, ...dated() }),
      assert: (rendered) => {
        walk(rendered, keys.columns);
      },
      status: "holds",
    },
    {
      id: `${id}.keys.edge`,
      says: `an arrow key at the edge of the ${level} page asks for the page before, and the focus stays while the app shows the same page`,
      about: "prop onDateChange",
      fixture: node({ ...dated(), onDateChange: (date: string) => asked.push(date) }),
      assert: (rendered) => {
        const { from } = keys.edge;
        start(rendered, from);
        for (const key of ["ArrowLeft", "ArrowUp"]) {
          asked.length = 0;
          expect(press(key), `${key} is taken`).toBe(true);
          rendered.update({});
          expect(asked.length, key).toBe(1);
          expect(reachedIn(rendered).date, key).toBe(from);
        }
      },
      status: "holds",
    },
    {
      id: `${id}.keys.bounded`,
      says: `an arrow key at the edge of the ${level} page that minDate ends at is taken, moves nothing and asks for nothing`,
      about: "prop minDate",
      fixture: node({
        ...dated(),
        minDate: keys.edge.first,
        onDateChange: (date: string) => asked.push(date),
      }),
      assert: (rendered) => {
        const { first } = keys.edge;
        start(rendered, first);
        asked.length = 0;
        for (const key of ["ArrowLeft", "ArrowUp"]) {
          expect(press(key), `${key} is taken`).toBe(true);
          rendered.update({});
          expect(reachedIn(rendered).date, key).toBe(first);
        }
        expect(asked).toEqual([]);
      },
      status: "holds",
    },
    {
      id: `${id}.keys.disabled`,
      says: `an arrow key passes over what is disabled at the ${level} level`,
      about: `prop ${controlProps}`,
      fixture: node(dated(keys.past.disabled)),
      assert: (rendered) => {
        walk(rendered, keys.past);
      },
      status: "holds",
    },
    {
      id: `${id}.keys.left-to-the-browser`,
      says: `ArrowRight held with Ctrl, Alt or Meta, and any other key, are left to the browser at the ${level} level`,
      about: "prop date",
      fixture: node(dated()),
      assert: (rendered) => {
        const { from } = keys.inside;
        start(rendered, from);
        for (const held of ["ctrlKey", "altKey", "metaKey"]) {
          expect(press("ArrowRight", { [held]: true }), held).toBe(false);
        }
        expect(press("Tab"), "Tab").toBe(false);
        expect(reachedIn(rendered).date).toBe(from);
      },
      status: "holds",
    },
  ];
}

const days = walkedOn("day");

const dayKeyEntries: readonly FunctionEntry[] = [
  {
    id: "Calendar.month.keys.week-and-month",
    says: "Home and End go to the ends of the week, and PageDown and PageUp to the same day of the month beside",
    about: "prop numberOfColumns",
    fixture: unbuilt("Calendar", {
      date: shownDate,
      numberOfColumns: 2,
      ...datedBy("getDayProps"),
    }),
    assert: (rendered) => {
      days.walk(rendered, {
        from: "2022-04-15",
        steps: [
          ["Home", "2022-04-11"],
          ["End", "2022-04-17"],
          ["PageDown", "2022-05-17", 1],
          ["PageUp", "2022-04-17", 0],
        ],
      });
    },
    status: "holds",
    decision: "Q117",
  },
  {
    id: "Calendar.month.keys.hidden-days",
    says: "an arrow key passes over a day that getDayProps hides",
    about: "prop getDayProps",
    fixture: unbuilt("Calendar", {
      date: shownDate,
      getDayProps: (date: string) => ({ "data-date": date, hidden: date === "2022-04-16" }),
    }),
    assert: (rendered) => {
      days.walk(rendered, { from: "2022-04-15", steps: [["ArrowRight", "2022-04-17"]] });
    },
    status: "holds",
  },
];

type MonthSetting = {
  readonly prop: string;
  readonly says: string;
  readonly value: unknown;
  readonly month?: () => string;
  readonly read: (shown: MonthReads) => unknown;
  readonly unset: unknown;
  readonly given: unknown;
};

type MonthReads = {
  readonly parts: (part: string) => readonly HTMLElement[];
  readonly texts: (part: string) => readonly (string | null)[];
  readonly daysThat: (selector: string) => readonly number[];
};

function monthReadsOf({ all }: Shown): MonthReads {
  const parts = (part: string) => all({ of: "Calendar", part });
  return {
    parts,
    texts: (part) => parts(part).map(({ textContent }) => textContent),
    daysThat: (selector) =>
      parts("day").flatMap((day, index) => (day.matches(selector) ? [index] : [])),
  };
}

const monthSettings = [
  {
    prop: "firstDayOfWeek",
    says: "firstDayOfWeek begins each week of the month",
    value: 0,
    read: ({ texts }) => texts("weekday")[0],
    unset: "Mo",
    given: "Su",
  },
  {
    prop: "weekendDays",
    says: "weekendDays marks the weekend of the month",
    value: [1],
    read: ({ daysThat }) => daysThat("[data-weekend]"),
    unset: [5, 6, 12, 13, 19, 20, 26, 27, 33],
    given: [7, 14, 21, 28],
  },
  {
    prop: "excludeDate",
    says: "excludeDate disables the days it gives true for",
    value: (date: string) => date === "2022-04-01",
    read: ({ daysThat }) => daysThat(":disabled"),
    unset: [],
    given: [4],
  },
  {
    prop: "renderDay",
    says: "renderDay writes each day",
    value: (date: string) => date.slice(5),
    read: ({ texts }) => texts("day")[4],
    unset: "1",
    given: "04-01",
  },
  {
    prop: "hideOutsideDates",
    says: "hideOutsideDates hides the days of the months beside",
    value: true,
    read: ({ daysThat }) => daysThat("[data-hidden]"),
    unset: [],
    given: [0, 1, 2, 3, 34, 35, 36, 37, 38, 39, 40, 41],
  },
  {
    prop: "hideWeekdays",
    says: "hideWeekdays leaves out the names of the weekdays",
    value: true,
    read: ({ texts }) => texts("weekday").length,
    unset: 7,
    given: 0,
  },
  {
    prop: "getDayAriaLabel",
    says: "getDayAriaLabel names each day",
    value: (date: string) => `on ${date}`,
    read: ({ parts }) => parts("day")[4]?.ariaLabel,
    unset: "1 April 2022",
    given: "on 2022-04-01",
  },
  {
    prop: "highlightToday",
    says: "highlightToday paints today",
    value: true,
    month: () => Temporal.Now.plainDateISO().toString(),
    read: ({ daysThat }) => daysThat("[data-today][data-highlight-today]").length,
    unset: 0,
    given: 1,
  },
  {
    prop: "withWeekNumbers",
    says: "withWeekNumbers puts the number of each week before it",
    value: true,
    read: ({ texts }) => texts("weekNumber"),
    unset: [],
    given: ["13", "14", "15", "16", "17", "18"],
  },
  {
    prop: "static",
    says: "static renders each day as a div",
    value: true,
    read: ({ parts }) => parts("day")[0]?.localName,
    unset: "button",
    given: "div",
  },
] satisfies readonly MonthSetting[];

const monthSettingEntries = monthSettings.map((setting: MonthSetting): FunctionEntry => ({
  id: `Calendar.${kebabCase(setting.prop)}.reaches`,
  says: setting.says,
  about: `prop ${setting.prop}`,
  fixture: unbuilt("Calendar", { date: shownDate }),
  assert: (rendered) => {
    const read = () => setting.read(monthReadsOf(rendered));
    if (setting.month !== undefined) rendered.update({ date: setting.month() });
    expect(read(), "unset").toEqual(setting.unset);
    rendered.update({ [setting.prop]: setting.value });
    expect(read(), "given").toEqual(setting.given);
  },
  status: "holds",
}));

export const pageEntries: readonly FunctionEntry[] = [
  ...calendarPages.flatMap(entriesOf),
  ...dayKeyEntries,
  ...monthSettingEntries,
];
