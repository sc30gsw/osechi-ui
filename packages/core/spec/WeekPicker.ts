import { expect } from "vite-plus/test";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import {
  headerParts,
  monthsListParts,
  pickerEntries,
  pickerOf,
  pickerProps,
  pickerStatuses,
  textOfTheWeek,
  yearsListParts,
} from "#/spec/picker-members.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [...pickerProps, "firstDayOfWeek", "getWeekControlProps", "level", "minDate"],
  parts: [
    ...headerParts,
    "weekPickerRoot",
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
    ...yearsListParts,
  ],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const node = pickerOf("WeekPicker");

const buttonsOf = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLButtonElement>("button[data-week-control]"),
];

const entries: readonly Entry[] = [
  {
    id: "WeekPicker.first-day-of-week.names",
    says: "a week is named by its number and its first and last day, and a value in the middle of a week marks the week, by firstDayOfWeek",
    about: "prop firstDayOfWeek",
    fixture: node({ value: "2022-04-13" }),
    assert: ({ root, update }) => {
      const selected = () =>
        buttonsOf(root)
          .filter((button) => button.matches("[data-selected]"))
          .map((button) => button.ariaLabel);
      expect(selected(), "from Monday").toEqual(["15, 11 April 2022 – 17 April 2022"]);
      update({ firstDayOfWeek: 0 });
      expect(selected(), "from Sunday").toEqual(["15, 10 April 2022 – 16 April 2022"]);
    },
    status: "holds",
  },
  {
    id: "WeekPicker.get-week-control-props.wins",
    says: "getWeekControlProps gives the button of a week its props, and a week it turns off has its days off too",
    about: "prop getWeekControlProps",
    fixture: node({
      getWeekControlProps: (first: string) => ({
        "aria-label": `Week of ${first}`,
        disabled: first === "2022-04-04",
        selected: first === "2022-04-18",
      }),
    }),
    assert: ({ root }) => {
      const buttons = buttonsOf(root);
      expect(buttons[1].ariaLabel, "the name").toBe("Week of 2022-04-04");
      expect(
        buttons.map(({ disabled }) => disabled),
        "off",
      ).toEqual([false, true, false, false, false, false]);
      const row = buttons[1].closest("tr");
      expect(row?.querySelectorAll("button:not(:disabled)").length, "its days").toBe(0);
      expect(buttons[3].dataset.selected, "selected").toBe("");
      expect(buttons[3].closest("td")?.dataset.week, "its look").toBe("selected");
    },
    status: "holds",
  },
  {
    id: "WeekPicker.weeks.tab-order",
    says: "one week is in the tab order, the selected one or else the first that is on, and no day is",
    about: "prop minDate",
    fixture: node({ minDate: "2022-04-06" }),
    assert: ({ root, update }) => {
      const stops = () =>
        [...root.querySelectorAll<HTMLElement>('table [tabindex="0"]')].map(
          ({ textContent }) => textContent,
        );
      expect(stops(), "the first that is on").toEqual(["14"]);
      update({ value: "2022-04-20" });
      expect(stops(), "the selected one").toEqual(["16"]);
    },
    status: "holds",
  },
  {
    id: "WeekPicker.month-of-one-week.marked",
    says: "one week marks the month and the year of its first day at the levels above",
    about: "prop level",
    fixture: node({ level: "year", value: "2022-04-02" }),
    assert: ({ root, update }) => {
      const selected = () =>
        [...root.querySelectorAll("[data-selected]")].map(({ textContent }) => textContent);
      expect(selected(), "the month").toEqual(["Mar"]);
      update({ level: "decade" });
      expect(selected(), "the year").toEqual(["2022"]);
    },
    status: "holds",
  },
];

export const weekPickerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "WeekPicker",
      reference,
      fixture: node,
      partsElsewhere: [
        "calendarHeaderSelect",
        "presetsList",
        "presetButton",
        "weekPickerRoot",
        ...monthsListParts,
        ...yearsListParts,
      ],
      statuses: pickerStatuses,
    }),
    ...rootPromises<typeof reference>("WeekPicker", (props) => node({ size: 8, ...props })),
    ...(pickerEntries("WeekPicker", {
      names: ["13", "14", "15", "16"],
      dates: ["2022-03-28", "2022-04-04", "2022-04-11", "2022-04-18"],
      nameOf: textOfTheWeek,
    }) as readonly Entry[]),
    ...entries,
  ],
};
