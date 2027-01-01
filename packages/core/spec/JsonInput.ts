import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { fieldEntries } from "#/spec/field-members.ts";
import { inTheNextTask } from "#/spec/inline-control-readings.ts";
import type { IdOf } from "#/spec/system-props.ts";

const reference = {
  props: [
    "value",
    "defaultValue",
    "onChange",
    "formatOnBlur",
    "validationError",
    "serialize",
    "deserialize",
    "indentSpaces",
    "bottomSectionPointerEvents",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: ["input"],
  variables: [],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Field = Pick<Rendered, "at" | "all">;

const id: IdOf = (area) => `JsonInput.${area}`;

const json = (props: Props = {}) => unbuilt("JsonInput", { "aria-label": "Settings", ...props });

const areaOf = ({ at }: Field) => at({ part: "input" }) as HTMLTextAreaElement;

const messageOf = ({ all }: Field) => all({ part: "error" }).map((error) => error.textContent);

const isMarked = (field: Field) => areaOf(field).hasAttribute("data-error");

const typed = async (field: Field, text: string) => {
  const area = areaOf(field);
  area.focus();
  area.value = text;
  area.dispatchEvent(new InputEvent("input", { bubbles: true }));
  await inTheNextTask();
};

const leftWith = async (field: Field, text: string) => {
  await typed(field, text);
  areaOf(field).blur();
  await inTheNextTask();
};

const heard: string[] = [];
const hear = (value: string) => heard.push(value);

const checks: readonly Entry[] = [
  {
    id: id("checked.on-blur"),
    says: "text that is not JSON shows validationError in place of error once the focus leaves, and hides it while the field has the focus",
    about: "prop validationError",
    fixture: json({ validationError: "Not JSON", error: "Wrong", label: "Settings" }),
    assert: async (field) => {
      expect(messageOf(field), "at the start").toEqual(["Wrong"]);
      await typed(field, "{");
      expect(messageOf(field), "while it is typed").toEqual(["Wrong"]);
      await leftWith(field, "{");
      expect(messageOf(field), "after the focus left").toEqual(["Not JSON"]);
      areaOf(field).focus();
      await inTheNextTask();
      expect(messageOf(field), "with the focus again").toEqual(["Wrong"]);
      await leftWith(field, "{}");
      expect(messageOf(field), "with JSON").toEqual(["Wrong"]);
    },
    status: "holds",
  },
  {
    id: id("checked.no-message"),
    says: "without validationError, text that is not JSON gives the field the look of an error and no message, and blank text is valid",
    about: "prop defaultValue",
    fixture: json({ defaultValue: "{" }),
    assert: async (field) => {
      expect([isMarked(field), messageOf(field)], "at the start").toEqual([true, []]);
      await leftWith(field, "  ");
      expect(isMarked(field), "blank").toBe(false);
    },
    status: "holds",
  },
  {
    id: id("checked.value"),
    says: "a value the app writes is checked while the field has no focus",
    about: "prop value",
    fixture: json({ value: "{}" }),
    assert: (field) => {
      expect(isMarked(field), "JSON").toBe(false);
      field.update({ value: "{" });
      expect(isMarked(field), "not JSON").toBe(true);
      field.update({ value: "[]" });
      expect(isMarked(field), "JSON again").toBe(false);
    },
    status: "holds",
  },
];

const layouts: readonly Entry[] = [
  {
    id: id("format.off"),
    says: "the text stays as it is typed, and onChange is called with the text of each edit",
    about: "prop onChange",
    fixture: json({ onChange: hear }),
    assert: async (field) => {
      heard.length = 0;
      await leftWith(field, '{"a":1}');
      expect(areaOf(field).value, "the text").toBe('{"a":1}');
      expect(heard, "the calls").toEqual(['{"a":1}']);
    },
    status: "holds",
  },
  {
    id: id("format.on-blur"),
    says: "with formatOnBlur, JSON is laid out again when the focus leaves, and onChange is called with it, but no blank, wrong or readonly text is",
    about: "prop formatOnBlur",
    fixture: json({ formatOnBlur: true, onChange: hear }),
    assert: async (field) => {
      heard.length = 0;
      await leftWith(field, '{"a":1}');
      expect(areaOf(field).value, "the text").toBe('{\n  "a": 1\n}');
      expect(heard, "the calls").toEqual(['{"a":1}', '{\n  "a": 1\n}']);
      for (const text of [" ", "{a}"]) {
        await leftWith(field, text);
        expect(areaOf(field).value, `with ${text}`).toBe(text);
      }
      field.update({ readonly: true });
      await leftWith(field, "[1]");
      expect(areaOf(field).value, "readonly").toBe("[1]");
    },
    status: "holds",
  },
  {
    id: id("format.indent"),
    says: "indentSpaces sets the spaces of one step",
    about: "prop indentSpaces",
    fixture: json({ formatOnBlur: true, indentSpaces: 4 }),
    assert: async (field) => {
      await leftWith(field, "[1]");
      expect(areaOf(field).value, "the text").toBe("[\n    1\n]");
    },
    status: "holds",
  },
  {
    id: id("format.serialize"),
    says: "serialize writes the text from what deserialize read, a null and indentSpaces",
    about: "prop serialize",
    fixture: json({
      formatOnBlur: true,
      deserialize: (text: string) => text.split(","),
      serialize: (...given: readonly unknown[]) => JSON.stringify(given),
    }),
    assert: async (field) => {
      await leftWith(field, "a,b");
      expect(areaOf(field).value, "the text").toBe('[["a","b"],null,2]');
    },
    status: "holds",
  },
  {
    id: id("checked.deserialize"),
    says: "deserialize decides what is valid, and another one checks the text again",
    about: "prop deserialize",
    fixture: json({ defaultValue: "a,b" }),
    assert: (field) => {
      expect(isMarked(field), "JSON.parse").toBe(true);
      field.update({ deserialize: (text: string) => text.split(",") });
      expect(isMarked(field), "another").toBe(false);
    },
    status: "holds",
  },
];

const attributes: Entry = {
  id: id("input.code"),
  says: "the text is in the monospace font, and the browser and writing tools neither correct, complete nor check it unless it is told to",
  about: "part input",
  fixture: json({ autocapitalize: "words" }),
  assert: (field) => {
    const area = areaOf(field);
    expect(computed(area, "font-family"), "the font").toContain("monospace");
    expect(
      ["spellcheck", "autocorrect", "autocapitalize", "autocomplete"].map((name) =>
        area.getAttribute(name),
      ),
      "the attributes, one of them given",
    ).toEqual(["false", "off", "words", "off"]);
    expect(
      ["data-gramm", "data-gramm_editor", "data-enable-grammarly", "data-lt-active"].map((name) =>
        area.getAttribute(name),
      ),
      "the switches of writing tools",
    ).toEqual(["false", "false", "false", "false"]);
  },
  status: "holds",
};

const overTextarea: Entry = {
  id: id("parts.over-textarea"),
  says: "each part carries Textarea's stable class before JsonInput's, and the root's class comes after both",
  about: "part input",
  fixture: json({ label: "Settings", leftSection: "L", class: "given" }),
  assert: ({ root, at }) => {
    const rootNames = ["osechi-Textarea-root", "osechi-JsonInput-root", "given"];
    expect(
      [...root.classList].filter((name) => rootNames.includes(name)),
      "the root's classes",
    ).toEqual(rootNames);
    expect([...root.classList].at(-1), "the last one").toBe("given");
    for (const part of ["label", "wrapper", "input", "section"]) {
      const names = [`osechi-Textarea-${part}`, `osechi-JsonInput-${part}`];
      expect(
        [...at({ part }).classList].filter((name) => names.includes(name)),
        part,
      ).toEqual(names);
    }
  },
  status: "holds",
};

const bottomSectionPress: Entry = {
  id: id("bottom-section.pointer-events"),
  says: "the bottom section lets a press through to the field, and takes it with bottomSectionPointerEvents",
  about: "prop bottomSectionPointerEvents",
  fixture: json({ bottomSection: "Format" }),
  assert: ({ at, update }) => {
    const section = at({ part: "bottomSection" });
    expect(computed(section, "pointer-events"), "with no prop").toBe("none");
    update({ bottomSectionPointerEvents: "all" });
    expect(computed(section, "pointer-events"), "given").toBe("all");
  },
  status: "holds",
};

export const jsonInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...checks,
    ...layouts,
    attributes,
    overTextarea,
    bottomSectionPress,
    ...fieldEntries("JsonInput", id, "textarea").filter(
      (entry) => entry.id !== id("parts.over-input-base"),
    ),
  ],
};
