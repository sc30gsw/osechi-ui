import { expect } from "vite-plus/test";
import {
  dropdownOf,
  type ExportsOfTheLibrary,
  isShown,
  optionAt,
  page,
  shows,
  soon,
} from "#/spec/combobox-reference.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { computed } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import {
  blurEntry,
  cities,
  clearOf,
  fieldOf,
  heard,
  hears,
  labelsOf,
  optionField,
  optionFieldEntries,
  write,
} from "#/spec/combobox-option-field.ts";

const reference = {
  props: [
    "data",
    "value",
    "defaultValue",
    "onChange",
    "onClear",
    "filter",
    "limit",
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
    "autoSelectOnBlur",
    "selectFirstOptionOnChange",
    "selectFirstOptionOnDropdownOpen",
    "withScrollArea",
    "maxDropdownHeight",
    "scrollAreaProps",
    "floatingHeight",
    "scrollBehavior",
    "readOnly",
    "comboboxProps",
    "store",
    "size",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
    "rightSection",
  ],
  parts: ["dropdown", "options", "option", "empty", "group", "groupLabel"],
  variables: ["--input-height"],
  exports: ["createAutocomplete"],
  stateFromTheSdk: true,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const { field: autocomplete, opened } = optionField("Autocomplete");

const valueEntries: readonly Entry[] = [
  holds({
    id: "Autocomplete.value.held",
    says: "the field shows value under its own name, and onChange hears the text that is typed",
    about: "prop value",
    fixture: autocomplete({ value: "Ky", name: "city", onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      const field = fieldOf(rendered);
      expect([field.name, field.value], "given").toEqual(["city", "Ky"]);
      field.focus();
      await shows(rendered);
      field.value = "Kyo";
      field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
      expect(heard, "told").toEqual([["change", "Kyo"]]);
      await soon(() => expect(field.value, "not taken").toBe("Ky"));
      rendered.update({ value: "Osaka" });
      await soon(() => expect(field.value, "another").toBe("Osaka"));
    },
  }),
  holds({
    id: "Autocomplete.value.default",
    says: "defaultValue is in the field at first, any text is kept, and only the options with the text are shown",
    about: "prop defaultValue",
    fixture: opened({ defaultValue: "to" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(fieldOf(rendered).value, "the default").toBe("to");
      expect(labelsOf(rendered), "the options").toEqual(["Tokyo", "Kyoto"]);
      await write(rendered, "Nagoya");
      await shows(rendered, false);
      fieldOf(rendered).blur();
      expect(fieldOf(rendered).value, "a text of no option").toBe("Nagoya");
    },
  }),
  holds({
    id: "Autocomplete.value.told",
    says: "a press on an option writes its label in the field: onOptionSubmit hears its value, then onChange its label",
    about: "prop onOptionSubmit",
    fixture: opened({
      data: [{ value: "tyo", label: "Tokyo" }],
      onChange: hears("change"),
      onOptionSubmit: hears("submit"),
    }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).click();
      expect(heard).toEqual([
        ["submit", "tyo"],
        ["change", "Tokyo"],
      ]);
      await soon(() => expect(fieldOf(rendered).value).toBe("Tokyo"));
    },
  }),
  holds({
    id: "Autocomplete.value.change",
    says: "onChange is not called when the option pressed has the text already",
    about: "prop onChange",
    fixture: opened({ defaultValue: "Tokyo", onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).click();
      expect(heard).toEqual([]);
      await shows(rendered, false);
    },
  }),
];

const dropdownEntries: readonly Entry[] = [
  holds({
    id: "Autocomplete.dropdown.default",
    says: "defaultDropdownOpened starts it open, and a press on the field leaves it open",
    about: "prop defaultDropdownOpened",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      fieldOf(rendered).click();
      expect(fieldOf(rendered).getAttribute("aria-expanded")).toBe("true");
    },
  }),
  holds({
    id: "Autocomplete.dropdown.close-told",
    says: "onDropdownClose hears that the choice of an option closed it",
    about: "prop onDropdownClose",
    fixture: opened({ onDropdownClose: hears("close") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 1).click();
      await shows(rendered, false);
      expect(heard).toEqual([["close", "unknown"]]);
    },
  }),
  holds({
    id: "Autocomplete.dropdown.none",
    says: "with no option to show no dropdown is shown",
    about: "part empty",
    fixture: opened({ data: [] }),
    assert: async (rendered) => {
      expect(isShown(rendered), "with none").toBe(false);
      rendered.update({ data: cities });
      await shows(rendered);
    },
  }),
  holds({
    id: "Autocomplete.option.rendered",
    says: "renderOption takes the place of the label, and no option is ticked",
    about: "prop renderOption",
    fixture: opened({ defaultValue: "Tokyo" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(dropdownOf(rendered).querySelector("svg"), "no tick").toBeNull();
      expect(computed(optionAt(rendered, 0), "cursor"), "can be pressed").toBe("pointer");
      rendered.update({
        renderOption: ({ option }: { option: { label: string } }) => `${option.label} city`,
      });
      expect(labelsOf(rendered)).toEqual(["Tokyo city"]);
    },
  }),
];

const sectionEntries: readonly Entry[] = [
  holds({
    id: "Autocomplete.section.replaced",
    says: "a rightSection shows at the end of the field, and the clear button stays beside it",
    about: "prop rightSection",
    fixture: autocomplete({ rightSection: "R", clearable: true, defaultValue: "Tokyo" }),
    assert: (rendered) => {
      expect(clearOf(rendered), "the clear button").toBeDefined();
      expect(rendered.at({ part: "section" }).textContent).toBe("R");
    },
  }),
  holds({
    id: "Autocomplete.section.clear",
    says: "clearable shows a clear button while there is a text that can change, which empties it and calls onClear",
    about: "prop clearable",
    fixture: autocomplete({
      clearable: true,
      onChange: hears("change"),
      onClear: hears("clear"),
    }),
    assert: async (rendered) => {
      expect(clearOf(rendered), "with no text").toBeUndefined();
      await write(rendered, "x");
      await soon(() => expect(clearOf(rendered), "with a text").toBeDefined());
      rendered.update({ readOnly: true });
      expect(clearOf(rendered), "readOnly").toBeUndefined();
      rendered.update({ readOnly: false });
      heard.length = 0;
      clearOf(rendered)?.click();
      expect(heard, "told").toEqual([["change", ""], ["clear"]]);
      await soon(() => expect(clearOf(rendered), "once empty").toBeUndefined());
    },
  }),
  holds({
    id: "Autocomplete.section.clear-told",
    says: "onClear is called by the clear button alone, not by a text that is deleted",
    about: "prop onClear",
    fixture: autocomplete({ clearable: true, defaultValue: "Tokyo", onClear: hears("clear") }),
    assert: async (rendered) => {
      heard.length = 0;
      await write(rendered, "");
      expect(heard).toEqual([]);
    },
  }),
  holds({
    id: "Autocomplete.section.mode",
    says: "clearSectionMode shows the clear button and the rightSection, or the button alone, or the rightSection alone",
    about: "prop clearSectionMode",
    fixture: autocomplete({ clearable: true, defaultValue: "Tokyo", rightSection: "R" }),
    assert: (rendered) => {
      const shown = () => [
        clearOf(rendered) !== undefined,
        rendered.at({ part: "section" }).textContent?.includes("R") === true,
      ];
      expect(shown(), "both by default").toEqual([true, true]);
      rendered.update({ clearSectionMode: "clear" });
      expect(shown(), "clear").toEqual([true, false]);
      rendered.update({ clearSectionMode: "rightSection" });
      expect(shown(), "rightSection").toEqual([false, true]);
    },
  }),
  holds({
    id: "Autocomplete.store.given",
    says: "a store of createAutocomplete keeps the text in place of value, and setValue writes it",
    about: "export createAutocomplete",
    fixture: page,
    assert: async (rendered) => {
      const { createAutocomplete } = rendered.exports as unknown as ExportsOfTheLibrary;
      const store = rendered.inside(() => createAutocomplete({ defaultValue: "Osaka" }));
      rendered.beside(autocomplete({ store, value: "Tokyo" }));
      const field = () => rendered.container.querySelector<HTMLInputElement>("[role=combobox]");
      expect(field()?.value, "its text").toBe("Osaka");
      store.setValue("Kyoto");
      await soon(() => expect(field()?.value, "setValue").toBe("Kyoto"));
    },
  }),
  holds({
    id: "Autocomplete.store.outside",
    says: "the store of the store prop opens and closes the dropdown from outside",
    about: "prop store",
    fixture: page,
    assert: async (rendered) => {
      const { createAutocomplete } = rendered.exports as unknown as ExportsOfTheLibrary;
      const store = rendered.inside(() => createAutocomplete());
      rendered.beside(autocomplete({ store }));
      store.toggleDropdown();
      await shows(rendered);
      store.closeDropdown();
      await shows(rendered, false);
    },
  }),
];

export const autocompleteSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...valueEntries,
    ...dropdownEntries,
    ...sectionEntries,
    ...optionFieldEntries("Autocomplete", (area) => `Autocomplete.${area}`),
    blurEntry("Autocomplete", (area) => `Autocomplete.${area}`),
    ...entriesOverInputBase("Autocomplete", (area) => `Autocomplete.${area}`, { size: "sm" }),
    ...fieldEntries("Autocomplete", (area) => `Autocomplete.${area}`, "input", reference.parts),
  ],
};
