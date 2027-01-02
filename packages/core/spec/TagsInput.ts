import { expect } from "vite-plus/test";
import {
  cities,
  clearOf,
  fieldOf,
  heard,
  hears,
  labelsOf,
  optionField,
  optionFieldEntries,
  pillsOf,
  write,
} from "#/spec/combobox-option-field.ts";
import {
  type ExportsOfTheLibrary,
  key,
  optionAt,
  optionsOf,
  page,
  shows,
} from "#/spec/combobox-reference.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { soon } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import { hiddenOf, pillEntries, removeButtonsOf } from "#/spec/combobox-pills.ts";

const reference = {
  props: [
    "data",
    "value",
    "defaultValue",
    "onChange",
    "onRemove",
    "onClear",
    "maxTags",
    "onMaxTags",
    "allowDuplicates",
    "isDuplicate",
    "onDuplicate",
    "splitChars",
    "acceptValueOnBlur",
    "searchValue",
    "defaultSearchValue",
    "onSearchChange",
    "filter",
    "limit",
    "maxDisplayedValues",
    "maxDisplayedValuesContent",
    "wrapPills",
    "withPillsReorder",
    "renderPill",
    "clearable",
    "clearSectionMode",
    "clearButtonProps",
    "renderOption",
    "onOptionSubmit",
    "dropdownOpened",
    "defaultDropdownOpened",
    "onDropdownOpen",
    "onDropdownClose",
    "openOnFocus",
    "selectFirstOptionOnChange",
    "selectFirstOptionOnDropdownOpen",
    "withScrollArea",
    "maxDropdownHeight",
    "scrollAreaProps",
    "floatingHeight",
    "scrollBehavior",
    "readOnly",
    "comboboxProps",
    "hiddenInputProps",
    "hiddenInputValuesDivider",
    "placeholder",
    "store",
    "size",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
    "rightSection",
  ],
  parts: [
    "dropdown",
    "options",
    "option",
    "empty",
    "group",
    "groupLabel",
    "pillsList",
    "pill",
    "inputField",
  ],
  variables: ["--input-height"],
  exports: ["createTagsInput"],
  stateFromTheSdk: true,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const { field: tagsInput, opened } = optionField("TagsInput");

function type(rendered: Rendered, text: string) {
  const field = fieldOf(rendered);
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
}

async function add(rendered: Rendered, text: string) {
  await write(rendered, text);
  key(fieldOf(rendered), "Enter");
}

const ownEntries: readonly Entry[] = [
  holds({
    id: "TagsInput.value.shown",
    says: "a pill shows each tag in their order as it is written, also with an option of another label, and the hidden input has the tags",
    about: "prop value",
    fixture: tagsInput({
      data: [{ value: "tyo", label: "Tokyo" }],
      value: ["osa", "tyo"],
      name: "city",
    }),
    assert: async (rendered) => {
      expect(pillsOf(rendered), "the pills").toEqual(["osa", "tyo"]);
      expect([hiddenOf(rendered).value, hiddenOf(rendered).name], "sent").toEqual([
        "osa,tyo",
        "city",
      ]);
      expect(fieldOf(rendered).name, "the field's name").toBe("");
      rendered.update({ value: ["kyo"] });
      await soon(() => expect(pillsOf(rendered), "another").toEqual(["kyo"]));
    },
  }),
  holds({
    id: "TagsInput.value.default",
    says: "defaultValue is there first, and Enter adds the text without the spaces around it",
    about: "prop defaultValue",
    fixture: tagsInput({ defaultValue: ["Osaka"] }),
    assert: async (rendered) => {
      expect(pillsOf(rendered), "the default").toEqual(["Osaka"]);
      await add(rendered, " Nara ");
      await soon(() => expect(pillsOf(rendered), "added").toEqual(["Osaka", "Nara"]));
      expect(fieldOf(rendered).value, "the text").toBe("");
    },
  }),
  holds({
    id: "TagsInput.value.change",
    says: "onChange asks for each change, and tags the app holds stay until the app takes it",
    about: "prop onChange",
    fixture: tagsInput({ value: ["Tokyo"], onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await add(rendered, "Nara");
      expect(heard, "told").toEqual([["change", ["Tokyo", "Nara"]]]);
      await soon(() => expect(pillsOf(rendered), "not taken").toEqual(["Tokyo"]));
    },
  }),
  holds({
    id: "TagsInput.value.removed",
    says: "onRemove hears the tag that its pill or Backspace takes out",
    about: "prop onRemove",
    fixture: tagsInput({ defaultValue: cities, onRemove: hears("remove") }),
    assert: async (rendered) => {
      heard.length = 0;
      removeButtonsOf(rendered)[0]?.click();
      await soon(() => expect(pillsOf(rendered), "by its pill").toEqual(["Osaka", "Kyoto"]));
      key(fieldOf(rendered), "Backspace");
      await soon(() => expect(pillsOf(rendered), "by Backspace").toEqual(["Osaka"]));
      expect(heard).toEqual([
        ["remove", "Tokyo"],
        ["remove", "Kyoto"],
      ]);
    },
  }),
  holds({
    id: "TagsInput.value.submitted",
    says: "onOptionSubmit hears an option before it is a tag, and a typed tag once it is one",
    about: "prop onOptionSubmit",
    fixture: opened({ onChange: hears("change"), onOptionSubmit: hears("submit") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).click();
      await soon(() => expect(pillsOf(rendered)).toEqual(["Tokyo"]));
      await add(rendered, "Nara");
      expect(heard).toEqual([
        ["submit", "Tokyo"],
        ["change", ["Tokyo"]],
        ["change", ["Tokyo", "Nara"]],
        ["submit", "Nara"],
      ]);
    },
  }),
  holds({
    id: "TagsInput.rule.most",
    says: "with maxTags tags the options are disabled and the text stays in the field",
    about: "prop maxTags",
    fixture: opened({ defaultValue: ["Osaka"], maxTags: 1 }),
    assert: async (rendered) => {
      await shows(rendered);
      const disabled = () =>
        optionsOf(rendered).map((option) => option.getAttribute("aria-disabled") === "true");
      expect(disabled(), "one of one").toEqual([true, true]);
      await add(rendered, "Nara");
      expect([pillsOf(rendered), fieldOf(rendered).value]).toEqual([["Osaka"], "Nara"]);
      rendered.update({ maxTags: undefined });
      await add(rendered, "Nara");
      await soon(() => expect(pillsOf(rendered), "with no most").toEqual(["Osaka", "Nara"]));
    },
  }),
  holds({
    id: "TagsInput.rule.most-told",
    says: "onMaxTags hears the tag over maxTags, typed or an option that is pressed",
    about: "prop onMaxTags",
    fixture: opened({ defaultValue: ["Osaka"], maxTags: 1, onMaxTags: hears("most") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).click();
      await add(rendered, "Nara");
      expect(heard).toEqual([
        ["most", "Tokyo"],
        ["most", "Nara"],
      ]);
    },
  }),
  holds({
    id: "TagsInput.rule.duplicate",
    says: "a tag with the same letters is not added, and is with allowDuplicates",
    about: "prop allowDuplicates",
    fixture: tagsInput({ defaultValue: ["Osaka"] }),
    assert: async (rendered) => {
      await add(rendered, "osaka");
      expect([pillsOf(rendered), fieldOf(rendered).value], "refused").toEqual([["Osaka"], ""]);
      rendered.update({ allowDuplicates: true });
      await add(rendered, "osaka");
      await soon(() => expect(pillsOf(rendered), "allowed").toEqual(["Osaka", "osaka"]));
    },
  }),
  holds({
    id: "TagsInput.rule.is-duplicate",
    says: "isDuplicate is given the tag and the tags, and tells whether it is there",
    about: "prop isDuplicate",
    fixture: tagsInput({
      defaultValue: ["Osaka"],
      isDuplicate: (tag: string, tags: readonly string[]) => tags.includes(tag),
    }),
    assert: async (rendered) => {
      await add(rendered, "Osaka");
      await add(rendered, "osaka");
      await soon(() => expect(pillsOf(rendered)).toEqual(["Osaka", "osaka"]));
    },
  }),
  holds({
    id: "TagsInput.rule.duplicate-told",
    says: "onDuplicate hears a tag that is there already",
    about: "prop onDuplicate",
    fixture: tagsInput({ defaultValue: ["Osaka"], onDuplicate: hears("duplicate") }),
    assert: async (rendered) => {
      heard.length = 0;
      await add(rendered, "osaka");
      expect(heard).toEqual([["duplicate", "osaka"]]);
    },
  }),
  holds({
    id: "TagsInput.rule.split",
    says: "a comma ends a tag, and splitChars give other texts that do",
    about: "prop splitChars",
    fixture: tagsInput(),
    assert: async (rendered) => {
      type(rendered, "Nara,");
      await soon(() => expect(pillsOf(rendered), "by a comma").toEqual(["Nara"]));
      rendered.update({ splitChars: [";"] });
      type(rendered, "Kobe, Uji;");
      await soon(() => expect(pillsOf(rendered), "by another").toEqual(["Nara", "Kobe, Uji"]));
    },
  }),
  holds({
    id: "TagsInput.rule.blur",
    says: "the text becomes a tag when the focus leaves, and stays a text with acceptValueOnBlur={false}",
    about: "prop acceptValueOnBlur",
    fixture: tagsInput(),
    assert: async (rendered) => {
      await write(rendered, "Nara");
      fieldOf(rendered).blur();
      await soon(() => expect(pillsOf(rendered), "by default").toEqual(["Nara"]));
      rendered.update({ acceptValueOnBlur: false });
      await write(rendered, "Kobe");
      fieldOf(rendered).blur();
      await soon(() => expect(fieldOf(rendered).value, "left").toBe("Kobe"));
      expect(pillsOf(rendered), "without").toEqual(["Nara"]);
    },
  }),
  holds({
    id: "TagsInput.text.placeholder",
    says: "the field shows the placeholder, also beside a tag",
    about: "prop placeholder",
    fixture: tagsInput({ placeholder: "Add", defaultValue: ["Osaka"] }),
    assert: (rendered) => {
      const field = fieldOf(rendered);
      expect([field.placeholder, field.offsetWidth > 1]).toEqual(["Add", true]);
    },
  }),
  holds({
    id: "TagsInput.text.default",
    says: "defaultSearchValue is in the field at first",
    about: "prop defaultSearchValue",
    fixture: tagsInput({ defaultSearchValue: "Ky" }),
    assert: (rendered) => {
      expect(fieldOf(rendered).value).toBe("Ky");
    },
  }),
  holds({
    id: "TagsInput.text.held",
    says: "the field shows searchValue until the app takes another",
    about: "prop searchValue",
    fixture: tagsInput({ searchValue: "Ky" }),
    assert: async (rendered) => {
      fieldOf(rendered).focus();
      await shows(rendered);
      type(rendered, "Kyo");
      await soon(() => expect(fieldOf(rendered).value, "not taken").toBe("Ky"));
      rendered.update({ searchValue: "Kyo" });
      await soon(() => expect(fieldOf(rendered).value, "taken").toBe("Kyo"));
    },
  }),
  holds({
    id: "TagsInput.text.told",
    says: "onSearchChange hears the text that is typed, and the empty text once it is a tag",
    about: "prop onSearchChange",
    fixture: tagsInput({ onSearchChange: hears("search") }),
    assert: async (rendered) => {
      heard.length = 0;
      await add(rendered, "Nara");
      expect(heard).toEqual([
        ["search", "Nara"],
        ["search", ""],
      ]);
    },
  }),
  holds({
    id: "TagsInput.dropdown.default",
    says: "defaultDropdownOpened starts it open, and a press on the field leaves it so",
    about: "prop defaultDropdownOpened",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      fieldOf(rendered).click();
      await shows(rendered);
    },
  }),
  holds({
    id: "TagsInput.dropdown.close-told",
    says: "onDropdownClose hears what closed it",
    about: "prop onDropdownClose",
    fixture: opened({ onDropdownClose: hears("close") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      key(fieldOf(rendered), "Escape");
      await shows(rendered, false);
      expect(heard).toEqual([["close", "keyboard"]]);
    },
  }),
  holds({
    id: "TagsInput.option.left-out",
    says: "the options that are tags already are left out, by their value or their label, whatever the case",
    about: "prop data",
    fixture: opened({
      data: ["Tokyo", { group: "Kansai", items: [{ value: "osa", label: "Osaka" }, "Kyoto"] }],
      defaultValue: ["osaka", "TOKYO"],
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered)).toEqual(["Kyoto"]);
      rendered.update({ data: ["Tokyo"] });
      await shows(rendered, false);
    },
  }),
  holds({
    id: "TagsInput.option.rendered",
    says: "renderOption is given the option and takes the place of its label",
    about: "prop renderOption",
    fixture: opened({
      renderOption: ({ option }: { option: { label: string } }) => `${option.label}!`,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered)).toEqual(["Tokyo!", "Osaka!", "Kyoto!"]);
    },
  }),
  holds({
    id: "TagsInput.pill.remove",
    says: "each pill has a button named after its tag, and none does in a read-only field",
    about: "part pill",
    fixture: tagsInput({ defaultValue: ["Tokyo", "Nara"] }),
    assert: (rendered) => {
      const names = () =>
        removeButtonsOf(rendered).map((button) => button.getAttribute("aria-label"));
      expect(names(), "editable").toEqual(["Remove Tokyo", "Remove Nara"]);
      rendered.update({ readOnly: true });
      expect(names(), "readOnly").toEqual([]);
    },
  }),
  holds({
    id: "TagsInput.section.given",
    says: "a rightSection stays beside the clear button",
    about: "prop rightSection",
    fixture: tagsInput({ rightSection: "R", clearable: true, defaultValue: ["Tokyo"] }),
    assert: (rendered) => {
      expect(clearOf(rendered), "the clear button").toBeDefined();
      expect(rendered.at({ part: "section" }).textContent).toBe("R");
    },
  }),
  holds({
    id: "TagsInput.section.clear",
    says: "clearable shows a clear button while there is a tag that can go, which takes out every tag",
    about: "prop clearable",
    fixture: tagsInput({ clearable: true, defaultValue: ["Tokyo", "Osaka"] }),
    assert: async (rendered) => {
      rendered.update({ readOnly: true });
      expect(clearOf(rendered), "readOnly").toBeUndefined();
      rendered.update({ readOnly: false });
      clearOf(rendered)?.click();
      await soon(() => expect(clearOf(rendered), "once empty").toBeUndefined());
      expect(pillsOf(rendered)).toEqual([]);
    },
  }),
  holds({
    id: "TagsInput.section.clear-told",
    says: "onClear is called by the clear button after onChange",
    about: "prop onClear",
    fixture: tagsInput({
      clearable: true,
      defaultValue: ["Tokyo"],
      onChange: hears("change"),
      onClear: hears("clear"),
    }),
    assert: (rendered) => {
      heard.length = 0;
      clearOf(rendered)?.click();
      expect(heard).toEqual([["change", []], ["clear"]]);
    },
  }),
  holds({
    id: "TagsInput.section.mode",
    says: "clearSectionMode shows the clear button and the rightSection, or one of them alone",
    about: "prop clearSectionMode",
    fixture: tagsInput({ clearable: true, rightSection: "R", defaultValue: ["Tokyo"] }),
    assert: (rendered) => {
      const shown = () => [
        clearOf(rendered) !== undefined,
        rendered.at({ part: "section" }).textContent?.includes("R"),
      ];
      expect(shown(), "both by default").toEqual([true, true]);
      rendered.update({ clearSectionMode: "clear" });
      expect(shown(), "clear").toEqual([true, false]);
      rendered.update({ clearSectionMode: "rightSection" });
      expect(shown(), "rightSection").toEqual([false, true]);
    },
  }),
  holds({
    id: "TagsInput.store.given",
    says: "a store of createTagsInput keeps the tags and the dropdown in place of value and dropdownOpened",
    about: "export createTagsInput",
    fixture: page,
    assert: async (rendered) => {
      const { createTagsInput } = rendered.exports as unknown as ExportsOfTheLibrary;
      const store = rendered.inside(() => createTagsInput({ defaultValue: ["Osaka"] }));
      rendered.beside(tagsInput({ store, value: ["Tokyo"] }));
      const sent = () =>
        rendered.container.querySelector<HTMLInputElement>('input[type="hidden"]')?.value;
      expect(sent(), "its value").toBe("Osaka");
      store.setValue(["Kyoto", "Tokyo"]);
      await soon(() => expect(sent(), "setValue").toBe("Kyoto,Tokyo"));
      store.openDropdown();
      await shows(rendered);
    },
  }),
  holds({
    id: "TagsInput.store.outside",
    says: "the store of the store prop opens and closes the dropdown from outside",
    about: "prop store",
    fixture: page,
    assert: async (rendered) => {
      const { createTagsInput } = rendered.exports as unknown as ExportsOfTheLibrary;
      const store = rendered.inside(() => createTagsInput());
      rendered.beside(tagsInput({ store }));
      store.toggleDropdown();
      await shows(rendered);
      store.closeDropdown();
      await shows(rendered, false);
    },
  }),
];

export const tagsInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...ownEntries,
    ...pillEntries("TagsInput", (area) => `TagsInput.${area}`),
    ...optionFieldEntries("TagsInput", (area) => `TagsInput.${area}`),
    ...entriesOverInputBase("TagsInput", (area) => `TagsInput.${area}`, { size: "sm" }),
    ...fieldEntries(
      "TagsInput",
      (area) => `TagsInput.${area}`,
      "input[role=combobox]",
      reference.parts,
    ),
  ],
};
