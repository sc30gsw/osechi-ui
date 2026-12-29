import { expect } from "vite-plus/test";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";
import { datePickerParts } from "#/spec/picker-members.ts";

const reference = {
  props: [
    "value",
    "valueFormat",
    "name",
    "clearSectionMode",
    "readOnly",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const field = (props: PropsOf<"DateInput"> = {}) =>
  fixture("DateInput", { "aria-label": "When", ...props });

const inputIn = (root: Element) => root.querySelector("input") as HTMLInputElement;

const entries: readonly Entry[] = [
  {
    id: "DateInput.value.in-words",
    says: "the date is written in the default format, and no date shows the placeholder",
    about: "prop value",
    fixture: field({ value: "2026-03-14", placeholder: "None yet" }),
    assert: ({ root, update }) => {
      expect(inputIn(root).value, "a date").toBe("March 14, 2026");
      update({ value: null });
      expect(inputIn(root).value, "none").toBe("");
      expect(inputIn(root).placeholder, "the placeholder").toBe("None yet");
    },
    status: "holds",
  },
  {
    id: "DateInput.value-format.writes",
    says: "valueFormat writes the date by its tokens, in the language of locale, and as a function from the date as YYYY-MM-DD",
    about: "prop valueFormat",
    fixture: field({ value: "2026-03-14", valueFormat: "D MMMM YYYY", locale: "fr" }),
    assert: ({ root, update }) => {
      expect(inputIn(root).value, "tokens").toBe("14 mars 2026");
      update({ valueFormat: (date: string) => `on ${date}` });
      expect(inputIn(root).value, "a function").toBe("on 2026-03-14");
    },
    status: "holds",
  },
  {
    id: "DateInput.form.sent",
    says: "the date goes to the form under name, with its time only with withTime, and form names a form elsewhere",
    about: "prop name",
    fixture: field({ value: "2026-03-14 09:30:00", name: "when", form: "booking" }),
    assert: ({ root, update }) => {
      const sent = () =>
        root.parentElement?.querySelector<HTMLInputElement>('input[type="hidden"]');
      expect([sent()?.name, sent()?.value, sent()?.getAttribute("form")], "a date").toEqual([
        "when",
        "2026-03-14",
        "booking",
      ]);
      expect(inputIn(root).name, "the text has no name").toBe("");
      update({ withTime: true });
      expect(sent()?.value, "with its time").toBe("2026-03-14 09:30:00");
    },
    status: "holds",
  },
  {
    id: "DateInput.clearable.section",
    says: "clearable shows the clear button beside rightSection while there is a date, and clearSectionMode shows one of them",
    about: "prop clearSectionMode",
    fixture: field({
      value: "2026-03-14",
      clearable: true,
      clearButtonProps: { "aria-label": "Clear" },
      rightSection: "R",
    }),
    assert: ({ root, update }) => {
      const shows = () => [
        root.querySelector('[aria-label="Clear"]') !== null,
        root.textContent?.endsWith("R"),
      ];
      expect(shows(), "both").toEqual([true, true]);
      update({ clearSectionMode: "clear" });
      expect(shows(), "clear").toEqual([true, false]);
      update({ clearSectionMode: "rightSection" });
      expect(shows(), "rightSection").toEqual([false, true]);
      update({ clearSectionMode: "both", value: null });
      expect(shows(), "no date").toEqual([false, true]);
    },
    status: "holds",
  },
  {
    id: "DateInput.read-only.closed",
    says: "a read-only input keeps its text, shows no clear button and opens no calendar when it takes the focus",
    about: "prop readOnly",
    fixture: field({ value: "2026-03-14", clearable: true, readOnly: true }),
    assert: ({ root }) => {
      inputIn(root).focus();
      expect(inputIn(root).readOnly, "read only").toBe(true);
      expect(root.querySelector("button"), "no clear button").toBeNull();
      expect(document.querySelector("[data-dates-dropdown]"), "no calendar").toBeNull();
    },
    status: "holds",
  },
];

export const dateInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...entriesOverInputBase("DateInput", (area) => `DateInput.${area}`, { size: "sm" }),
    ...fieldEntries("DateInput", (area) => `DateInput.${area}`, "input", [
      "dropdownContent",
      ...datePickerParts,
      "presetsRoot",
    ]),
  ],
};
