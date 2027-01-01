import { expect } from "vite-plus/test";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import {
  headerParts,
  pickerEntries,
  pickerOf,
  pickerProps,
  pickerStatuses,
  yearsListParts,
} from "#/spec/picker-members.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [...pickerProps, "getYearControlProps"],
  parts: [...headerParts, "yearPickerRoot", ...yearsListParts],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const node = pickerOf("YearPicker");

const entries: readonly Entry[] = [
  {
    id: "YearPicker.level.years-only",
    says: "it shows years whatever level it is given, and their label is plain text",
    about: "every part",
    fixture: node({ level: "month" }),
    assert: ({ at }) => {
      expect(at({ part: "yearsList" }).localName).toBe("table");
      expect(at({ part: "calendarHeaderLevel" }).localName).toBe("div");
    },
    status: "holds",
  },
  {
    id: "YearPicker.year-control-props.win",
    says: "getYearControlProps wins over the mark of the selection",
    about: "prop getYearControlProps",
    fixture: node({
      value: "2022-01-01",
      getYearControlProps: (date: string) => ({ selected: date === "2024-01-01" }),
    }),
    assert: ({ root }) => {
      expect(root.querySelector("[data-selected]")?.textContent).toBe("2024");
      expect(root.querySelectorAll("[data-selected]").length).toBe(1);
    },
    status: "holds",
  },
];

export const yearPickerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "YearPicker",
      reference,
      fixture: node,
      partsElsewhere: ["calendarHeaderSelect", "presetsList", "presetButton", "yearPickerRoot"],
      statuses: pickerStatuses,
    }),
    ...rootPromises<typeof reference>("YearPicker", (props) => node({ size: 8, ...props })),
    ...(pickerEntries("YearPicker", {
      names: ["2022", "2023", "2024", "2025"],
      dates: ["2022-01-01", "2023-01-01", "2024-01-01", "2025-01-01"],
    }) as readonly Entry[]),
    ...entries,
  ],
};
