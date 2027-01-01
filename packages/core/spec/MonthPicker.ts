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
  props: [...pickerProps, "maxLevel", "getYearControlProps"],
  parts: [...headerParts, "monthPickerRoot", ...monthsListParts, ...yearsListParts],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const node = pickerOf("MonthPicker");

const entries: readonly Entry[] = [
  {
    id: "MonthPicker.max-level.year",
    says: "maxLevel of the months makes their label plain text",
    about: "prop maxLevel",
    fixture: node({ maxLevel: "year" }),
    assert: ({ at }) => {
      expect(at({ part: "calendarHeaderLevel" }).localName).toBe("div");
    },
    status: "holds",
  },
  {
    id: "MonthPicker.year-of-one-month.marked",
    says: "one month marks its year among the years, and getYearControlProps wins over that",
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
];

export const monthPickerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "MonthPicker",
      reference,
      fixture: node,
      partsElsewhere: [
        "calendarHeaderSelect",
        "presetsList",
        "presetButton",
        "monthPickerRoot",
        ...yearsListParts,
      ],
      statuses: pickerStatuses,
    }),
    ...rootPromises<typeof reference>("MonthPicker", (props) => node({ size: 8, ...props })),
    ...(pickerEntries("MonthPicker", {
      names: ["Mar", "Apr", "May", "Jun"],
      dates: ["2022-03-01", "2022-04-01", "2022-05-01", "2022-06-01"],
    }) as readonly Entry[]),
    ...entries,
  ],
};
