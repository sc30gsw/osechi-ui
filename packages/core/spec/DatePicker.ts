import { expect } from "vite-plus/test";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import {
  headerParts,
  monthsListParts,
  pickerEntries,
  pickerOf,
  pickerProps,
  pickerStatuses,
  yearsListParts,
} from "#/spec/picker-members.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    ...pickerProps,
    "hideOutsideDates",
    "numberOfColumns",
    "minLevel",
    "getMonthControlProps",
    "getYearControlProps",
  ],
  parts: [
    ...headerParts,
    "datePickerRoot",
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

const node = pickerOf("DatePicker");

const entries: readonly Entry[] = [
  {
    id: "DatePicker.hide-outside-dates.columns",
    says: "two columns hide the days of the months beside, and hideOutsideDates wins over that both ways",
    about: "prop hideOutsideDates",
    fixture: node(),
    assert: ({ root, update }) => {
      const hidden = () => root.querySelectorAll("[data-hidden]").length;
      expect(hidden(), "one column").toBe(0);
      update({ hideOutsideDates: true });
      expect(hidden(), "one column that hides them").toBeGreaterThan(0);
      update({ hideOutsideDates: undefined, numberOfColumns: 2 });
      expect(hidden(), "two columns").toBeGreaterThan(0);
      update({ hideOutsideDates: false });
      expect(hidden(), "two columns that show them").toBe(0);
    },
    status: "holds",
  },
  {
    id: "DatePicker.min-level.lowest",
    says: "minLevel is the lowest level it shows",
    about: "prop minLevel",
    fixture: node({ minLevel: "year" }),
    assert: ({ at }) => {
      expect(at({ part: "monthsList" }).localName).toBe("table");
    },
    status: "holds",
  },
  {
    id: "DatePicker.month-of-one-date.marked",
    says: "one date marks its month and its year at the levels above, and several dates or a range mark none",
    about: "prop value",
    fixture: node({ level: "year", value: "2022-03-20" }),
    assert: ({ root, update }) => {
      const selected = () =>
        [...root.querySelectorAll("[data-selected]")].map(({ textContent }) => textContent);
      expect(selected(), "the month").toEqual(["Mar"]);
      update({ level: "decade" });
      expect(selected(), "the year").toEqual(["2022"]);
      update({ type: "multiple", value: ["2022-03-20"] });
      expect(selected(), "several dates").toEqual([]);
      update({ level: "year", type: "range", value: ["2022-03-20", null] });
      expect(selected(), "a range").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "DatePicker.number-of-columns.months",
    says: "numberOfColumns shows that many months side by side",
    about: "prop numberOfColumns",
    fixture: node({ numberOfColumns: 2 }),
    assert: ({ all, update }) => {
      expect(all({ part: "month" }), "two columns").toHaveLength(2);
      update({ numberOfColumns: 3 });
      expect(all({ part: "month" }), "three columns").toHaveLength(3);
    },
    status: "holds",
  },
  ...(["getMonthControlProps", "getYearControlProps"] as const).map((prop): Entry => {
    const [level, own] = prop === "getMonthControlProps" ? ["year", "Mar"] : ["decade", "2022"];
    return {
      id: `DatePicker.control-props.${level}`,
      says: `one date marks its control at the ${level} level, and ${prop} wins over that`,
      about: `prop ${prop}`,
      fixture: node({ level, value: "2022-03-20" }),
      assert: ({ root, update }) => {
        const selected = () =>
          [...root.querySelectorAll("[data-selected]")].map(({ textContent }) => textContent);
        expect(selected(), "its control").toEqual([own]);
        update({ [prop]: () => ({ selected: false }) });
        expect(selected(), "with the app's").toEqual([]);
      },
      status: "holds",
    };
  }),
];

export const datePickerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "DatePicker",
      reference,
      fixture: (props) => node({ withWeekNumbers: true, ...props }),
      partsElsewhere: [
        "calendarHeaderSelect",
        "presetsList",
        "presetButton",
        "datePickerRoot",
        "weekControl",
        ...monthsListParts,
        ...yearsListParts,
      ],
      statuses: pickerStatuses,
    }),
    ...rootPromises<typeof reference>("DatePicker", (props) => node({ size: 8, ...props })),
    ...(pickerEntries("DatePicker", {
      names: ["12", "13", "14", "15"],
      dates: ["2022-04-12", "2022-04-13", "2022-04-14", "2022-04-15"],
    }) as readonly Entry[]),
    ...entries,
  ],
};
