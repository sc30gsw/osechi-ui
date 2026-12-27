import { expect } from "vite-plus/test";
import { unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, Props } from "#/spec/format.ts";
import type { PickerInputName } from "#/spec/input-members.ts";

export const pickerInputProps = [
  "value",
  "valueFormatter",
  "name",
  "clearSectionMode",
  "dropdownType",
] as const;

export const pickerInputParts = ["dropdownContent", "submitButton"] as const;

type Words = {
  /** The periods of `2026-03-14`, `2026-05-20` and of the range between them, in the default format. */
  readonly one: string;
  readonly several: string;
  readonly range: string;
};

const inputOf = (root: Element) => root.querySelector("button") as HTMLButtonElement;

const sentBy = (root: Element) =>
  root.parentElement?.querySelector<HTMLInputElement>('input[type="hidden"]');

export function pickerInputEntries(
  component: Exclude<PickerInputName, "PickerInputBase">,
  words: Words,
): readonly FunctionEntry[] {
  const node = (props: Props = {}) => unbuilt(component, { "aria-label": "When", ...props });
  const entry = (
    area: string,
    says: string,
    prop: (typeof pickerInputProps)[number],
    rest: Pick<FunctionEntry, "fixture" | "assert">,
  ): FunctionEntry =>
    ({
      id: `${component}.${area}`,
      says,
      about: `prop ${prop}`,
      status: "holds",
      ...rest,
    }) as FunctionEntry;
  return [
    entry(
      "value.in-words",
      "one date, several dates and a range are written in the default format, and none shows the placeholder",
      "value",
      {
        fixture: node({ value: "2026-03-14", placeholder: "None yet" }),
        assert: ({ root, update }) => {
          const text = () => inputOf(root).textContent;
          expect(text(), "one").toBe(words.one);
          update({ type: "multiple", value: ["2026-03-14", "2026-05-20"] });
          expect(text(), "several").toBe(words.several);
          update({ type: "range", value: ["2026-03-14", "2026-05-20"] });
          expect(text(), "a range").toBe(words.range);
          update({ type: "default", value: null });
          expect(text(), "none").toBe("None yet");
        },
      },
    ),
    entry(
      "value-formatter.wins",
      "valueFormat writes each date, and valueFormatter the whole value in its place",
      "valueFormatter",
      {
        fixture: node({ value: "2026-01-01", valueFormat: "YYYY/MM" }),
        assert: ({ root, update }) => {
          expect(inputOf(root).textContent, "the format").toContain("2026/01");
          update({ valueFormatter: () => "in a while" });
          expect(inputOf(root).textContent, "the formatter").toBe("in a while");
        },
      },
    ),
    entry(
      "form.sent",
      "the dates go to the form under name, and form names a form elsewhere",
      "name",
      {
        fixture: node({ value: "2026-01-01", name: "when", form: "booking" }),
        assert: ({ root }) => {
          const sent = sentBy(root);
          expect([sent?.name, sent?.value, sent?.getAttribute("form")]).toEqual([
            "when",
            "2026-01-01",
            "booking",
          ]);
        },
      },
    ),
    entry(
      "clearable.section",
      "clearable shows the clear button beside rightSection while there is a value, and clearSectionMode shows one of them",
      "clearSectionMode",
      {
        fixture: node({
          value: "2026-01-01",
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
          update({ clearSectionMode: "both", readOnly: true });
          expect(shows(), "read only").toEqual([false, true]);
          update({ readOnly: false, value: null });
          expect(shows(), "no value").toEqual([false, true]);
        },
      },
    ),
    entry(
      "aria.popup",
      "the input is a button that says it opens a dialog, in a popover and in a modal, and a read-only one does not",
      "dropdownType",
      {
        fixture: node(),
        assert: ({ root, update }) => {
          const says = () =>
            ["type", "aria-haspopup", "aria-expanded"].map((name) =>
              inputOf(root).getAttribute(name),
            );
          expect(says(), "a popover").toEqual(["button", "dialog", "false"]);
          update({ dropdownType: "modal" });
          expect(says(), "a modal").toEqual(["button", "dialog", "false"]);
          update({ readOnly: true });
          expect(says(), "read only").toEqual(["button", null, null]);
        },
      },
    ),
  ];
}
