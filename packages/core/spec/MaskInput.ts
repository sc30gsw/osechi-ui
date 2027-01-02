import { expect } from "vite-plus/test";
import { unbuilt, soon } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { inTheNextTask } from "#/spec/inline-control-readings.ts";
import type { IdOf } from "#/spec/system-props.ts";

const reference = {
  props: [
    "mask",
    "tokens",
    "modify",
    "slotChar",
    "alwaysShowMask",
    "showMaskOnFocus",
    "transform",
    "autoClear",
    "value",
    "defaultValue",
    "onChange",
    "onChangeRaw",
    "onComplete",
    "resetRef",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: ["input"],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Field = Pick<Rendered, "at">;

const id: IdOf = (area) => `MaskInput.${area}`;

const code = (props: Props = {}) =>
  unbuilt("MaskInput", { "aria-label": "Code", mask: "999-99", ...props });

const inputOf = ({ at }: Field) => at({ part: "input" }) as HTMLInputElement;

const textOf = (field: Field) => inputOf(field).value;

const typed = async (field: Field, keys: string) => {
  const input = inputOf(field);
  input.focus();
  for (const key of keys) {
    input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  }
  await inTheNextTask();
  return input.value;
};

const calls: string[] = [];
const hear =
  (name: string) =>
  (...given: readonly unknown[]) => {
    calls.push([name, ...given].join(" "));
  };

const shown = (
  about: Entry["about"],
  area: `${string}.${string}`,
  says: string,
  props: Props,
  text: string,
): Entry => ({
  id: id(area),
  says,
  about,
  fixture: code(props),
  assert: (field) => {
    expect(textOf(field)).toBe(text);
  },
  status: "holds",
});

const writes = (
  about: Entry["about"],
  area: `${string}.${string}`,
  says: string,
  props: Props,
  keys: string,
  text: string,
): Entry => ({
  id: id(area),
  says,
  about,
  fixture: code(props),
  assert: async (field) => {
    expect(await typed(field, keys)).toBe(text);
  },
  status: "holds",
});

const entries: readonly Entry[] = [
  shown(
    "prop defaultValue",
    "value.default",
    "defaultValue starts in the mask",
    { defaultValue: "1234" },
    "123-4",
  ),
  shown(
    "prop alwaysShowMask",
    "mask.always",
    "alwaysShowMask shows the slots of an empty field",
    { alwaysShowMask: true },
    "___-__",
  ),
  writes(
    "prop mask",
    "mask.list",
    "a list gives plain text and a regular expression for each slot",
    { mask: ["+", /[1-9]/, /\d/] },
    "x12",
    "+12",
  ),
  writes(
    "prop tokens",
    "mask.tokens",
    "tokens adds a token to the ones of the mask",
    { mask: "h9", tokens: { h: /[a-f]/ } },
    "gb1",
    "b1",
  ),
  writes(
    "prop modify",
    "mask.modify",
    "modify gives another mask for the value so far",
    { modify: (raw: string) => (raw.startsWith("3") ? { mask: "9-9999" } : undefined) },
    "345",
    "3-45__",
  ),
  writes(
    "prop slotChar",
    "mask.slot",
    "slotChar gives each place of the mask its own character",
    { mask: "99/99", slotChar: "DD/MM" },
    "12",
    "12/MM",
  ),
  writes(
    "prop transform",
    "edit.transform",
    "transform changes each character before its slot tests it",
    { mask: "AA", transform: (char: string) => char.toUpperCase() },
    "ab",
    "AB",
  ),
  writes(
    "prop showMaskOnFocus",
    "mask.on-focus",
    "showMaskOnFocus false leaves an empty field empty as it takes the focus",
    { showMaskOnFocus: false },
    "",
    "",
  ),
  {
    id: id("value.app"),
    says: "a value that the app writes is written in the mask, and the app keeps it when it does not take an edit",
    about: "prop value",
    fixture: code({ value: "12" }),
    assert: async (field) => {
      expect(textOf(field), "at the start").toBe("12");
      field.update({ value: "1234" });
      expect(textOf(field), "after a new value").toBe("123-4");
      expect(await typed(field, "5"), "after an edit that the app does not take").toBe("123-4_");
    },
    status: "holds",
  },
  {
    id: id("edit.calls"),
    says: "each edit calls onChangeRaw with the characters and the text, then onChange with the characters",
    about: "prop onChange",
    fixture: code({ mask: "9-9", onChange: hear("change"), onChangeRaw: hear("raw") }),
    assert: async (field) => {
      calls.length = 0;
      await typed(field, "12");
      expect(calls).toEqual(["raw 1 1-_", "change 1", "raw 12 1-2", "change 12"]);
    },
    status: "holds",
  },
  {
    id: id("edit.raw"),
    says: "a value of the app calls no onChangeRaw",
    about: "prop onChangeRaw",
    fixture: code({ onChangeRaw: hear("raw") }),
    assert: (field) => {
      calls.length = 0;
      field.update({ value: "12" });
      expect(textOf(field)).toBe("12");
      expect(calls).toEqual([]);
    },
    status: "holds",
  },
  {
    id: id("edit.complete"),
    says: "the edit that fills the last slot that must be filled calls onComplete once with the text and the characters",
    about: "prop onComplete",
    fixture: code({ mask: "9-9?9", onComplete: hear("complete") }),
    assert: async (field) => {
      calls.length = 0;
      await typed(field, "123");
      expect(calls).toEqual(["complete 1-2 12"]);
    },
    status: "holds",
  },
  {
    id: id("edit.auto-clear"),
    says: "autoClear empties a field that is not complete as the focus leaves, and keeps one that is",
    about: "prop autoClear",
    fixture: code({ autoClear: true }),
    assert: async (field) => {
      await typed(field, "12");
      inputOf(field).blur();
      await inTheNextTask();
      expect(textOf(field), "not complete").toBe("");
      await typed(field, "12345");
      inputOf(field).blur();
      await inTheNextTask();
      expect(textOf(field), "complete").toBe("123-45");
    },
    status: "holds",
  },
  {
    id: id("value.reset"),
    says: "resetRef receives a function that clears the field",
    about: "prop resetRef",
    fixture: code({
      defaultValue: "12",
      resetRef: (reset: () => void) => setTimeout(reset),
    }),
    assert: async (field) => {
      await soon(() => expect(textOf(field)).toBe(""));
    },
    status: "holds",
  },
];

const masked = <Of extends { readonly fixture: { readonly unbuilt?: Props } }>(entry: Of): Of => ({
  ...entry,
  fixture: { ...entry.fixture, unbuilt: { mask: "999-99", ...entry.fixture.unbuilt } },
});

export const maskInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...entriesOverInputBase("MaskInput", id).map(masked),
    ...fieldEntries("MaskInput", id).map(masked),
  ],
};
