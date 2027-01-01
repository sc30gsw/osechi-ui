import { expect } from "vite-plus/test";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import {
  headerParts,
  quartersListParts,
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
    "maxLevel",
    "getYearControlProps",
    "getQuarterControlProps",
    "quartersListFormat",
  ],
  parts: [...headerParts, "quarterPickerRoot", ...quartersListParts, ...yearsListParts],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const node = pickerOf("QuarterPicker");

const entries: readonly Entry[] = [
  {
    id: "QuarterPicker.max-level.year",
    says: "maxLevel of the quarters makes their label plain text",
    about: "prop maxLevel",
    fixture: node({ maxLevel: "year" }),
    assert: ({ at }) => {
      expect(at({ part: "calendarHeaderLevel" }).localName).toBe("div");
    },
    status: "holds",
  },
  {
    id: "QuarterPicker.year-of-one-quarter.marked",
    says: "one quarter marks its year among the years, and getYearControlProps wins over that",
    about: "prop getYearControlProps",
    fixture: node({ level: "decade", value: "2022-03-01" }),
    assert: ({ root, update }) => {
      const selected = () =>
        [...root.querySelectorAll("[data-selected]")].map(({ textContent }) => textContent);
      expect(selected(), "its year").toEqual(["2022"]);
      update({ getYearControlProps: () => ({ selected: false }) });
      expect(selected(), "with the app's").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "QuarterPicker.quarters-list-format.writes",
    says: "a year has four quarters in one row, written Q1 to Q4 unless quartersListFormat says otherwise",
    about: "prop quartersListFormat",
    fixture: node(),
    assert: ({ root, update }) => {
      const written = () =>
        [...root.querySelectorAll("tr")].map((row) =>
          [...row.cells].map(({ textContent }) => textContent),
        );
      expect(written(), "by default").toEqual([["Q1", "Q2", "Q3", "Q4"]]);
      update({ quartersListFormat: "Q/YY" });
      expect(written(), "by tokens").toEqual([["1/22", "2/22", "3/22", "4/22"]]);
      update({ quartersListFormat: (date: string) => date.slice(5, 7) });
      expect(written(), "by a function").toEqual([["01", "04", "07", "10"]]);
    },
    status: "holds",
  },
  {
    id: "QuarterPicker.get-quarter-control-props.wins",
    says: "getQuarterControlProps gives the control of a quarter its props, over those of the selection",
    about: "prop getQuarterControlProps",
    fixture: node({ value: "2022-05-17" }),
    assert: ({ root, update }) => {
      const selected = () =>
        [...root.querySelectorAll("[data-selected]")].map(({ textContent }) => textContent);
      expect(selected(), "the quarter of the value").toEqual(["Q2"]);
      update({
        getQuarterControlProps: (date: string) => ({ selected: date === "2022-07-01" }),
      });
      expect(selected(), "with the app's").toEqual(["Q3"]);
    },
    status: "holds",
  },
];

export const quarterPickerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "QuarterPicker",
      reference,
      fixture: node,
      partsElsewhere: [
        "calendarHeaderSelect",
        "presetsList",
        "presetButton",
        "quarterPickerRoot",
        ...yearsListParts,
      ],
      statuses: pickerStatuses,
    }),
    ...rootPromises<typeof reference>("QuarterPicker", (props) => node({ size: 8, ...props })),
    ...(pickerEntries("QuarterPicker", {
      names: ["Q1", "Q2", "Q3", "Q4"],
      dates: ["2022-01-01", "2022-04-01", "2022-07-01", "2022-10-01"],
    }) as readonly Entry[]),
    ...entries,
  ],
};
