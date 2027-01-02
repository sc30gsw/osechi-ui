import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, Props, Rendered } from "#/spec/format.ts";
import { still } from "#/spec/shared.ts";

type PickerName = "DatePicker" | "MonthPicker" | "QuarterPicker" | "WeekPicker" | "YearPicker";

export const pickerProps = [
  "type",
  "value",
  "defaultValue",
  "onChange",
  "allowDeselect",
  "allowSingleDateInRange",
  "presets",
  "size",
] as const;

export const headerParts = [
  "root",
  "levelsGroup",
  "calendarHeader",
  "calendarHeaderControl",
  "calendarHeaderControlIcon",
  "calendarHeaderLevel",
  "calendarHeaderSelect",
  "presetsList",
  "presetButton",
] as const;

export const yearsListParts = [
  "yearsList",
  "yearsListRow",
  "yearsListCell",
  "yearsListControl",
] as const;

export const monthsListParts = [
  "monthsList",
  "monthsListRow",
  "monthsListCell",
  "monthsListControl",
] as const;

export const datePickerParts = [
  ...headerParts.filter((part) => part !== "root"),
  ...yearsListParts,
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
  ...monthsListParts,
] as const;

export const quartersListParts = [
  "quartersList",
  "quartersListRow",
  "quartersListCell",
  "quartersListControl",
] as const;

type Shown = Pick<Rendered, "root">;

type NameOf = (control: HTMLElement) => string;

const ownText: NameOf = ({ textContent }) => textContent;

export const textOfTheWeek: NameOf = (control) =>
  control.closest("tr")?.cells.item(0)?.textContent ?? "";

const namesOf = ({ root }: Shown, selector: string, nameOf: NameOf) => [
  ...new Set([...root.querySelectorAll<HTMLElement>(selector)].map(nameOf)),
];

const asked: unknown[] = [];
const onChange = (value: unknown) => {
  asked.push(value);
};

const askedBy = ({ root, update }: Pick<Rendered, "root" | "update">, name: string) => {
  asked.length = 0;
  const control = [...root.querySelectorAll<HTMLElement>("button")].find(
    ({ textContent }) => textContent === name,
  );
  if (control === undefined) throw new Error(`No control is named ${name}.`);
  control.click();
  update({});
  return [...asked];
};

export const pickerOf =
  (component: PickerName) =>
  (props: Props = {}) =>
    unbuilt(component, { defaultDate: "2022-04-11", ...props });

export const pickerStatuses = {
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
} as const;

type FourInARow = readonly [string, string, string, string];

export function pickerEntries(
  component: PickerName,
  {
    names,
    dates,
    nameOf = ownText,
  }: { readonly names: FourInARow; readonly dates: FourInARow; readonly nameOf?: NameOf },
): readonly FunctionEntry[] {
  const node = pickerOf(component);
  const markedIn = (shown: Shown, mark: string) => namesOf(shown, `[data-${mark}]`, nameOf);
  const presets = [
    { label: "First", value: dates[0] },
    { label: "Last", value: dates[3] },
  ];
  return [
    {
      id: `${component}.value.default`,
      says: "one date marks its control, a Date and a date with a time too, and null, an empty text and a list mark none",
      about: "prop value",
      fixture: node({ value: dates[1] }),
      assert: (rendered) => {
        expect(markedIn(rendered, "selected"), "text").toEqual([names[1]]);
        rendered.update({ value: new Date(`${dates[2]}T00:00:00`) });
        expect(markedIn(rendered, "selected"), "a Date").toEqual([names[2]]);
        rendered.update({ value: `${dates[0]} 23:59:59` });
        expect(markedIn(rendered, "selected"), "a time").toEqual([names[0]]);
        for (const value of [null, "", [dates[1]]]) {
          rendered.update({ value });
          expect(markedIn(rendered, "selected"), `none for ${JSON.stringify(value)}`).toEqual([]);
        }
      },
      status: "holds",
    },
    {
      id: `${component}.type.multiple`,
      says: 'type="multiple" marks the control of each date in the list, and the pressed ones for assistive technology',
      about: "prop type",
      fixture: node({ type: "multiple", value: [dates[2], dates[0]] }),
      assert: (rendered) => {
        expect(markedIn(rendered, "selected"), "selected").toEqual([names[0], names[2]]);
        expect(markedIn(rendered, "in-range"), "in a range").toEqual([]);
        expect(namesOf(rendered, '[aria-pressed="true"]', nameOf), "pressed").toEqual([
          names[0],
          names[2],
        ]);
        rendered.update({ value: [] });
        expect(markedIn(rendered, "selected"), "an empty list").toEqual([]);
      },
      status: "holds",
    },
    {
      id: `${component}.type.range`,
      says: 'type="range" marks the start, the end and what lies between, and with only a start that alone',
      about: "prop type",
      fixture: node({ type: "range", value: [dates[0], dates[2]] }),
      assert: (rendered) => {
        expect(markedIn(rendered, "selected"), "selected").toEqual([names[0], names[2]]);
        expect(markedIn(rendered, "first-in-range"), "the start").toEqual([names[0]]);
        expect(markedIn(rendered, "last-in-range"), "the end").toEqual([names[2]]);
        expect(markedIn(rendered, "in-range"), "between").toContain(names[1]);
        rendered.update({ value: [dates[1], null] });
        expect(markedIn(rendered, "selected"), "a start alone").toEqual([names[1]]);
        expect(markedIn(rendered, "in-range"), "nothing between").toEqual([]);
      },
      status: "holds",
    },
    {
      id: `${component}.default-value.first`,
      says: "defaultValue is selected at first, and another one changes nothing",
      about: "prop defaultValue",
      fixture: node({ defaultValue: dates[1] }),
      assert: (rendered) => {
        expect(markedIn(rendered, "selected"), "at first").toEqual([names[1]]);
        rendered.update({ defaultValue: dates[2] });
        expect(markedIn(rendered, "selected"), "after another").toEqual([names[1]]);
      },
      status: "holds",
    },
    {
      id: `${component}.on-change.asks`,
      says: "a press calls onChange with the first day of the control, in a list or as the start of a range by type",
      about: "prop onChange",
      fixture: node({ value: null, onChange }),
      assert: (rendered) => {
        expect(askedBy(rendered, names[1]), "one").toEqual([dates[1]]);
        rendered.update({ type: "multiple", value: [dates[0]] });
        expect(askedBy(rendered, names[1]), "several").toEqual([[dates[0], dates[1]]]);
        rendered.update({ type: "range", value: [null, null] });
        expect(askedBy(rendered, names[1]), "a start").toEqual([[dates[1], null]]);
        rendered.update({ type: "range", value: [dates[2], null] });
        expect(askedBy(rendered, names[1]), "an end before the start").toEqual([
          [dates[1], dates[2]],
        ]);
      },
      status: "holds",
    },
    {
      id: `${component}.allow-deselect.asks-for-none`,
      says: "a press on the selected control asks for it again, and for null with allowDeselect",
      about: "prop allowDeselect",
      fixture: node({ value: dates[1], onChange }),
      assert: (rendered) => {
        expect(askedBy(rendered, names[1]), "without").toEqual([dates[1]]);
        rendered.update({ allowDeselect: true });
        expect(askedBy(rendered, names[1]), "with").toEqual([null]);
      },
      status: "holds",
    },
    {
      id: `${component}.allow-single-date-in-range.asks`,
      says: "a press on the start of a range asks for none, and for a range of that one with allowSingleDateInRange",
      about: "prop allowSingleDateInRange",
      fixture: node({ type: "range", value: [dates[1], null], onChange }),
      assert: (rendered) => {
        expect(askedBy(rendered, names[1]), "without").toEqual([[null, null]]);
        rendered.update({ allowSingleDateInRange: true });
        expect(askedBy(rendered, names[1]), "with").toEqual([[dates[1], dates[1]]]);
      },
      status: "holds",
    },
    {
      id: `${component}.presets.list`,
      says: "presets are buttons beside the calendar, the first alone in the tab order, and an empty list keeps the box",
      about: "prop presets",
      fixture: node({ presets, id: "outer" }),
      assert: ({ container, update }) => {
        const buttons = () => [
          ...container.querySelectorAll<HTMLButtonElement>("button[data-preset]"),
        ];
        const calendar = () => container.querySelector("[data-calendar]");
        expect(
          buttons().map(({ textContent, tabIndex, type }) => [textContent, tabIndex, type]),
          "the buttons",
        ).toEqual([
          ["First", 0, "button"],
          ["Last", -1, "button"],
        ]);
        expect(calendar()?.parentElement?.id, "the calendar is in the box").toBe("outer");
        update({ presets: [] });
        expect(buttons(), "no button").toEqual([]);
        expect(calendar()?.parentElement?.id, "still in the box").toBe("outer");
      },
      status: "holds",
    },
    {
      id: `${component}.size.presets`,
      says: "the text of the presets is two pixels smaller than that of the calendar at each size, a length too",
      about: "prop size",
      fixture: node({ presets }),
      assert: ({ at, update }) => {
        const size = () => computed(at({ part: "presetButton" }), "font-size");
        expect(size(), "no size").toBe("12px");
        update({ size: "lg" });
        expect(size(), "lg").toBe("16px");
        update({ size: 54 });
        expect(size(), "a number").toBe("19px");
      },
      status: "holds",
    },
    {
      id: `${component}.accessibility.axe`,
      says: "a range with presets has no accessibility violation",
      about: "every part",
      fixture: node({
        type: "range",
        value: [dates[0], dates[2]],
        presets: [{ label: "All", value: [dates[0], dates[3]] }],
        ...still,
      }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
  ];
}
