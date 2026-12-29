import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, Props, Rendered } from "#/spec/format.ts";
import { still } from "#/spec/shared.ts";

type List = {
  readonly level: "year" | "decade";
  readonly part: "monthsList" | "yearsList";
  readonly format: "monthsListFormat" | "yearsListFormat";
  readonly controlProps: "getMonthControlProps" | "getYearControlProps";
  readonly columns: readonly number[];
  readonly starts: readonly string[];
  readonly labels: readonly string[];
  readonly inside: { readonly date: string; readonly at: number };
};

const shown = "2022-04-11";
const later = "2031-08-20";

type Look = Pick<Rendered, "root">;

const controlsOf = ({ root }: Look) => [...root.querySelectorAll<HTMLButtonElement>("td button")];
const labelsOf = (list: Look) => controlsOf(list).map(({ textContent }) => textContent);
const indexesOf = (list: Look, holds: (control: HTMLButtonElement) => boolean) =>
  controlsOf(list).flatMap((control, at) => (holds(control) ? [at] : []));
const disabledIn = (list: Look) => indexesOf(list, ({ disabled }) => disabled);
const tabStopsIn = (list: Look) => indexesOf(list, ({ tabIndex }) => tabIndex === 0);

const indexes = (from: number, to: number) =>
  Array.from({ length: Math.max(to - from, 0) }, (_, index) => from + index);

const clicks = { count: 0 };

const kebab = { monthsList: "months-list", yearsList: "years-list" } as const;

const listEntriesOf = (list: List): readonly FunctionEntry[] => {
  const { level, part, format, controlProps, columns, starts, labels, inside } = list;
  const id = `Calendar.${kebab[part]}` as const;
  const last = starts.length;
  const node = (props: Props = {}) =>
    unbuilt(
      "Calendar",
      Object.defineProperties({ level, date: shown }, Object.getOwnPropertyDescriptors(props)),
    );
  const about = `prop ${controlProps}` as const;
  return [
    {
      id: `${id}.root.table`,
      says: `the ${level} level is a table of rows of ${columns.join(", ")} buttons, each in a cell, labelled ${labels.join(", ")}`,
      about: "prop date",
      fixture: node(),
      assert: ({ root }) => {
        const rows = [...root.querySelectorAll("tbody > tr")];
        expect(
          rows.map((row) => row.querySelectorAll("td > button").length),
          "buttons of each row",
        ).toEqual(columns);
        expect(labelsOf({ root }), "labels").toEqual(labels);
      },
      status: "holds",
    },
    {
      id: `${id}.date.turns`,
      says: `a date of another ${level} writes its labels on the same buttons, and a day of the same ${level} changes nothing`,
      about: "prop date",
      fixture: node({ [format]: "MMM YYYY" }),
      assert: ({ root, update }) => {
        const before = controlsOf({ root });
        const written = labelsOf({ root });
        expect(written[0], "the first label").toBe(level === "year" ? "Jan 2022" : "Jan 2020");
        update({ date: shown.replace("04-11", "12-31") });
        expect(labelsOf({ root }), "labels of the last day").toEqual(written);
        update({ date: later });
        expect(labelsOf({ root })[0], "the first label of the later one").toBe(
          level === "year" ? "Jan 2031" : "Jan 2030",
        );
        expect(controlsOf({ root }), "the buttons").toEqual(before);
      },
      status: "holds",
    },
    {
      id: `${id}.date.unreadable`,
      says: `a date that is none labels each button Invalid Date, calls no ${format} and puts none in the tab order`,
      about: "prop date",
      fixture: node({ date: "no date" }),
      assert: ({ root, update }) => {
        expect(labelsOf({ root }), "labels").toEqual(labels.map(() => "Invalid Date"));
        expect(tabStopsIn({ root }), "tab stops").toEqual([]);
        update({ [format]: (date: string) => `#${date}` });
        expect(labelsOf({ root }), "labels of a function").toEqual(
          labels.map(() => "Invalid Date"),
        );
      },
      status: "holds",
    },
    {
      id: `${id}.format.tokens`,
      says: `${format} writes each label from its tokens`,
      about: `prop ${format}`,
      fixture: node({ [format]: "YYYY/MM/DD" }),
      assert: ({ root }) => {
        expect(labelsOf({ root })).toEqual(starts.map((date) => date.replaceAll("-", "/")));
      },
      status: "holds",
    },
    {
      id: `${id}.format.function`,
      says: `${format} given a function calls it with the first day each button stands for, and shows what it gives`,
      about: `prop ${format}`,
      fixture: node({ [format]: (date: string) => `#${date}` }),
      assert: ({ root }) => {
        expect(labelsOf({ root })).toEqual(starts.map((date) => `#${date}`));
      },
      status: "holds",
    },
    {
      id: `${id}.locale.provider`,
      says: `at the ${level} level the names in the labels are in the locale of the DatesProvider, and follow it when it changes`,
      about: "prop locale",
      fixture: fixture("DatesProvider", { settings: { locale: "ja" } }, [
        node({ [format]: "MMMM" }),
      ]),
      assert: ({ root, update }) => {
        expect(labelsOf({ root })[0], "ja").toBe("1月");
        update({ settings: { locale: "ru" } }, 0);
        expect(labelsOf({ root })[0], "ru").toBe("январь");
      },
      status: "holds",
    },
    {
      id: `${id}.locale.unreadable`,
      says: `at the ${level} level a locale that is no language tag, as one half typed, writes English names`,
      about: "prop locale",
      fixture: node({ [format]: "MMMM", locale: "e" }),
      assert: ({ root }) => {
        expect(labelsOf({ root })[0]).toBe("January");
      },
      status: "holds",
    },
    {
      id: `${id}.bounds.min`,
      says: `at the ${level} level minDate disables each button that ends before it, given as text or as a Date`,
      about: "prop minDate",
      fixture: node(),
      assert: ({ root, update }) => {
        expect(disabledIn({ root }), "no minDate").toEqual([]);
        update({ minDate: inside.date });
        expect(disabledIn({ root }), "text").toEqual(indexes(0, inside.at));
        update({ minDate: new Date(`${starts[1]}T00:00`) });
        expect(disabledIn({ root }), "a Date").toEqual([0]);
        update({ minDate: null });
        expect(disabledIn({ root }), "taken back").toEqual([]);
      },
      status: "holds",
    },
    {
      id: `${id}.bounds.max`,
      says: `at the ${level} level maxDate disables each button that starts after it, given as text or as a Date`,
      about: "prop maxDate",
      fixture: node(),
      assert: ({ root, update }) => {
        update({ maxDate: inside.date });
        expect(disabledIn({ root }), "text").toEqual(indexes(inside.at + 1, last));
        update({ maxDate: new Date(`${starts[1]}T00:00`) });
        expect(disabledIn({ root }), "a Date").toEqual(indexes(2, last));
      },
      status: "holds",
    },
    {
      id: `${id}.control-props.given`,
      says: `${controlProps} gives each button its props from the first day it stands for: its mark, attributes, content and handler, and a class or a style in place of what the list gives that button`,
      about,
      fixture: node({
        classes: { [`${part}Control`]: "listed" },
        styles: { [`${part}Control`]: { "word-spacing": "2px" } },
        [controlProps]: (date: string) =>
          date === starts[1]
            ? {
                selected: true,
                "data-start": date,
                class: "given",
                style: { "letter-spacing": "3px" },
                children: "Chosen",
                onClick: () => {
                  clicks.count += 1;
                },
              }
            : {},
      }),
      assert: ({ root }) => {
        const marked = controlsOf({ root }).filter((control) => control.matches("[data-selected]"));
        expect(marked, "selected").toHaveLength(1);
        const [chosen] = marked;
        const [other] = controlsOf({ root });
        expect(chosen?.dataset.start, "the date").toBe(starts[1]);
        expect(chosen?.ariaPressed, "aria-pressed").toBe("true");
        const listed = `.listed.osechi-Calendar-${part}Control`;
        expect(other?.matches(listed), "class of the list").toBe(true);
        expect(other && computed(other, "word-spacing"), "style of the list").toBe("2px");
        expect(chosen?.matches(".given.osechi-PickerControl-root"), "class").toBe(true);
        expect(chosen?.matches(`.listed, .osechi-Calendar-${part}Control`), "class replaced").toBe(
          false,
        );
        expect(chosen && computed(chosen, "letter-spacing"), "style").toBe("3px");
        expect(chosen && computed(chosen, "word-spacing"), "style replaced").toBe("0px");
        expect(chosen?.textContent, "content").toBe("Chosen");
        clicks.count = 0;
        chosen?.click();
        expect(clicks.count, "clicks").toBe(1);
      },
      status: "holds",
    },
    {
      id: `${id}.control-props.disabled`,
      says: `disabled from ${controlProps} wins over the bounds both ways, undefined enables too, and the tab order follows it`,
      about,
      fixture: node({
        maxDate: starts[1],
        [controlProps]: (date: string) => {
          if (date === starts[0]) return { disabled: true };
          if (date === starts[2]) return { disabled: false, selected: true };
          return date === starts[3] ? { disabled: undefined } : {};
        },
      }),
      assert: ({ root }) => {
        expect(disabledIn({ root }), "disabled").toEqual([0, ...indexes(4, last)]);
        expect(tabStopsIn({ root }), "tab stops").toEqual([2]);
      },
      status: "holds",
    },
    {
      id: `${id}.tab-order.first`,
      says: `at the ${level} level with nothing selected and the current day elsewhere, the first enabled button alone is in the tab order`,
      about: "prop date",
      fixture: node({ date: "1990-01-01" }),
      assert: ({ root, update }) => {
        expect(tabStopsIn({ root }), "nothing disabled").toEqual([0]);
        update({ [controlProps]: (date: string) => ({ disabled: date === "1990-01-01" }) });
        expect(tabStopsIn({ root }), "the first is disabled").toEqual([1]);
      },
      status: "holds",
    },
    {
      id: `${id}.tab-order.current`,
      says: `at the ${level} level the button that holds the current day is in the tab order, a selected one takes its place, and when all are disabled none is`,
      about,
      fixture: node({
        get date() {
          return Temporal.Now.plainDateISO().toString();
        },
        [format]: "YYYY-MM-DD",
      }),
      assert: ({ root, update }) => {
        const { month, year } = Temporal.Now.plainDateISO();
        const current = {
          monthsList: month - 1,
          yearsList: year % 10,
        }[part];
        expect(tabStopsIn({ root }), "the current one").toEqual([current]);
        const other = (current + 1) % last;
        const chosen = labelsOf({ root })[other];
        update({ [controlProps]: (date: string) => ({ selected: date === chosen }) });
        expect(tabStopsIn({ root }), "the selected one").toEqual([other]);
        update({ [controlProps]: () => ({ disabled: true }) });
        expect(tabStopsIn({ root }), "all are disabled").toEqual([]);
      },
      status: "holds",
    },
    {
      id: `${id}.full-width.box`,
      says: `at the ${level} level fullWidth writes data-full-width and fills the parent, each button its cell, and false takes both back`,
      about: "prop fullWidth",
      fixture: node({ fullWidth: true }),
      assert: ({ root, at, container, update }) => {
        const table = at({ part });
        container.style.width = "700px";
        expect(table.hasAttribute("data-full-width"), "data-full-width").toBe(true);
        expect(computed(table, "width"), "width").toBe("700px");
        for (const control of controlsOf({ root })) {
          const cell = control.parentElement?.getBoundingClientRect().width ?? 0;
          expect(control.getBoundingClientRect().width, "a button").toBeCloseTo(cell - 1, 1);
        }
        update({ fullWidth: false });
        expect(table.hasAttribute("data-full-width"), "taken back").toBe(false);
        expect(table.getBoundingClientRect().width, "its own width").toBeLessThan(300);
      },
      status: "holds",
    },
    {
      id: `${id}.unstyled.controls`,
      says: `at the ${level} level unstyled drops the look of the buttons too, and keeps their type and marks`,
      about: "every part",
      fixture: node({ unstyled: true, [controlProps]: () => ({ selected: true }) }),
      assert: ({ root }) => {
        const [first] = controlsOf({ root });
        expect(first && computed(first, "height"), "height").not.toBe("36px");
        expect(first?.type, "type").toBe("button");
        expect(first?.hasAttribute("data-selected"), "data-selected").toBe(true);
      },
      status: "holds",
    },
    {
      id: `${id}.accessibility.axe`,
      says: `at the ${level} level a list with a selected and a disabled button has no accessibility violation`,
      about: "every part",
      fixture: node({
        maxDate: starts[2],
        [controlProps]: (date: string) => ({ ...still, selected: date === starts[1] }),
      }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
  ];
};

const lists = [
  {
    level: "year",
    part: "monthsList",
    format: "monthsListFormat",
    controlProps: "getMonthControlProps",
    columns: [3, 3, 3, 3],
    starts: [
      "2022-01-01",
      "2022-02-01",
      "2022-03-01",
      "2022-04-01",
      "2022-05-01",
      "2022-06-01",
      "2022-07-01",
      "2022-08-01",
      "2022-09-01",
      "2022-10-01",
      "2022-11-01",
      "2022-12-01",
    ],
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    inside: { date: "2022-05-11", at: 4 },
  },
  {
    level: "decade",
    part: "yearsList",
    format: "yearsListFormat",
    controlProps: "getYearControlProps",
    columns: [3, 3, 3, 1],
    starts: [
      "2020-01-01",
      "2021-01-01",
      "2022-01-01",
      "2023-01-01",
      "2024-01-01",
      "2025-01-01",
      "2026-01-01",
      "2027-01-01",
      "2028-01-01",
      "2029-01-01",
    ],
    labels: ["2020", "2021", "2022", "2023", "2024", "2025", "2026", "2027", "2028", "2029"],
    inside: { date: "2023-05-11", at: 3 },
  },
] as const satisfies readonly List[];

export const listEntries = lists.flatMap(listEntriesOf);
