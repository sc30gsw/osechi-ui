import { expect } from "vite-plus/test";
import {
  dropdownOf,
  isShown,
  type ExportsOfTheLibrary,
  optionAt,
  optionsOf,
  page,
  shows,
  soon,
} from "#/spec/combobox-reference.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { computed } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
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
} from "#/spec/combobox-option-field.ts";

const reference = {
  props: [
    "data",
    "value",
    "defaultValue",
    "onChange",
    "onClear",
    "searchable",
    "searchValue",
    "defaultSearchValue",
    "onSearchChange",
    "filter",
    "limit",
    "nothingFoundMessage",
    "allowDeselect",
    "clearable",
    "clearSectionMode",
    "clearButtonProps",
    "chevronColor",
    "withCheckIcon",
    "checkIconPosition",
    "withAlignedLabels",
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
    "hiddenInputProps",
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
  exports: ["createSelect"],
  stateFromTheSdk: true,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const { field: select, opened } = optionField("Select");

const hiddenOf = ({ container }: Pick<Rendered, "container">) => {
  const input = container.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (input === null) throw new Error("The Select holds no hidden input.");
  return input;
};

const ticksOf = (rendered: Pick<Rendered, "all">) =>
  optionsOf(rendered).map((option) => option.querySelector("svg") !== null);

const chevronOf = ({ all }: Pick<Rendered, "all">) => all({ of: "ComboboxChevron", part: "root" });

const dataEntries: readonly Entry[] = [
  holds({
    id: "Select.data.none",
    says: "with no option and no nothingFoundMessage no dropdown is shown, and the message is shown in place of the options",
    about: "prop nothingFoundMessage",
    fixture: opened({ data: [] }),
    assert: async (rendered) => {
      expect(isShown(rendered), "with no message").toBe(false);
      rendered.update({ nothingFoundMessage: "Nothing here" });
      await shows(rendered);
      expect(dropdownOf(rendered).textContent, "the message").toBe("Nothing here");
    },
  }),
];

const valueEntries: readonly Entry[] = [
  holds({
    id: "Select.value.shown",
    says: "the field shows the label of value, the hidden input has the value, and null empties both",
    about: "prop value",
    fixture: select({ data: [{ value: "tyo", label: "Tokyo" }], value: "tyo", name: "city" }),
    assert: async (rendered) => {
      expect([fieldOf(rendered).value, hiddenOf(rendered).value], "given").toEqual([
        "Tokyo",
        "tyo",
      ]);
      expect([hiddenOf(rendered).name, fieldOf(rendered).name], "the name").toEqual(["city", ""]);
      rendered.update({ value: null });
      await soon(() =>
        expect([fieldOf(rendered).value, hiddenOf(rendered).value], "null").toEqual(["", ""]),
      );
    },
  }),
  holds({
    id: "Select.value.default",
    says: "defaultValue is chosen first, and a press on another option chooses that one",
    about: "prop defaultValue",
    fixture: opened({ defaultValue: "Osaka" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(fieldOf(rendered).value, "the default").toBe("Osaka");
      optionAt(rendered, 2).click();
      await soon(() => expect(fieldOf(rendered).value, "the choice").toBe("Kyoto"));
    },
  }),
  holds({
    id: "Select.value.told",
    says: "onOptionSubmit hears the value of the option pressed, then onChange the value and its option",
    about: "prop onOptionSubmit",
    fixture: opened({ onChange: hears("change"), onOptionSubmit: hears("submit") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 1).click();
      expect(heard).toEqual([
        ["submit", "Osaka"],
        ["change", "Osaka", { value: "Osaka", label: "Osaka" }],
      ]);
    },
  }),
  holds({
    id: "Select.value.change",
    says: "onChange asks for each choice, and a value the app holds stays until the app takes it",
    about: "prop onChange",
    fixture: opened({ value: "Tokyo", onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 1).click();
      expect(heard, "told").toEqual([["change", "Osaka", { value: "Osaka", label: "Osaka" }]]);
      await soon(() => expect(fieldOf(rendered).value, "not taken").toBe("Tokyo"));
    },
  }),
  holds({
    id: "Select.value.deselect",
    says: "a press on the chosen option leaves nothing chosen, and changes nothing with allowDeselect={false}",
    about: "prop allowDeselect",
    fixture: opened({ defaultValue: "Osaka", allowDeselect: false, onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 1).click();
      expect(heard, "allowDeselect={false}").toEqual([]);
      rendered.update({ allowDeselect: undefined });
      optionAt(rendered, 1).click();
      expect(heard, "by default").toEqual([["change", null, null]]);
    },
  }),
  holds({
    id: "Select.value.hidden-input",
    says: "hiddenInputProps reach the hidden input, whose disabled follows the field's",
    about: "prop hiddenInputProps",
    fixture: select({ hiddenInputProps: { "data-given": "given" }, disabled: true }),
    assert: (rendered) => {
      expect(hiddenOf(rendered).dataset["given"], "a prop").toBe("given");
      expect(hiddenOf(rendered).disabled, "disabled").toBe(true);
    },
  }),
];

const textEntries: readonly Entry[] = [
  holds({
    id: "Select.search.off",
    says: "without searchable the field is read-only to typing and shows a pointer, and with it takes text",
    about: "prop searchable",
    fixture: select(),
    assert: (rendered) => {
      const field = fieldOf(rendered);
      expect([field.readOnly, computed(field, "cursor")], "without").toEqual([true, "pointer"]);
      expect(field.hasAttribute("aria-autocomplete"), "aria-autocomplete").toBe(false);
      rendered.update({ searchable: true });
      expect([field.readOnly, computed(field, "cursor")], "with").toEqual([false, "text"]);
      expect(field.getAttribute("aria-autocomplete"), "aria-autocomplete").toBe("list");
    },
  }),
  holds({
    id: "Select.search.default",
    says: "defaultSearchValue is in the field at first",
    about: "prop defaultSearchValue",
    fixture: select({ searchable: true, defaultSearchValue: "Ky" }),
    assert: (rendered) => {
      expect(fieldOf(rendered).value).toBe("Ky");
    },
  }),
  holds({
    id: "Select.search.held",
    says: "the field shows searchValue, and onSearchChange hears the text that is typed",
    about: "prop searchValue",
    fixture: select({ searchable: true, searchValue: "Ky", onSearchChange: hears("search") }),
    assert: async (rendered) => {
      heard.length = 0;
      const field = fieldOf(rendered);
      expect(field.value, "given").toBe("Ky");
      field.focus();
      await shows(rendered);
      field.value = "Kyo";
      field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
      expect(heard, "told").toEqual([["search", "Kyo"]]);
      await soon(() => expect(field.value, "not taken").toBe("Ky"));
    },
  }),
  holds({
    id: "Select.search.told",
    says: "onSearchChange hears the label of the value the Select starts with",
    about: "prop onSearchChange",
    fixture: page,
    assert: async ({ beside }) => {
      heard.length = 0;
      beside(select({ defaultValue: "Osaka", onSearchChange: hears("search") }));
      await soon(() => expect(heard).toEqual([["search", "Osaka"]]));
    },
  }),
];

const dropdownEntries: readonly Entry[] = [
  holds({
    id: "Select.dropdown.default",
    says: "defaultDropdownOpened starts it open, and a press on the field closes it",
    about: "prop defaultDropdownOpened",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      fieldOf(rendered).click();
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Select.dropdown.close-told",
    says: "onDropdownClose hears what closed it",
    about: "prop onDropdownClose",
    fixture: opened({ onDropdownClose: hears("close") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      fieldOf(rendered).click();
      await shows(rendered, false);
      expect(heard).toEqual([["close", "mouse"]]);
    },
  }),
];

const optionEntries: readonly Entry[] = [
  holds({
    id: "Select.option.checked",
    says: "the chosen option alone is ticked, has data-checked and aria-selected, and withCheckIcon={false} takes the tick away",
    about: "prop withCheckIcon",
    fixture: opened({ defaultValue: "Osaka" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(ticksOf(rendered), "the ticks").toEqual([false, true, false]);
      expect(
        optionsOf(rendered).map((option) => option.hasAttribute("data-checked")),
        "data-checked",
      ).toEqual([false, true, false]);
      expect(
        optionsOf(rendered).map((option) => option.getAttribute("aria-selected")),
        "aria-selected",
      ).toEqual(["false", "true", "false"]);
      rendered.update({ withCheckIcon: false });
      expect(ticksOf(rendered), "without").toEqual([false, false, false]);
    },
  }),
  holds({
    id: "Select.option.tick-side",
    says: "the tick is before the label, and after it with checkIconPosition right",
    about: "prop checkIconPosition",
    fixture: opened({ defaultValue: "Tokyo" }),
    assert: async (rendered) => {
      await shows(rendered);
      const tick = () => optionAt(rendered, 0).querySelector("svg");
      expect(tick()?.nextElementSibling?.textContent, "left").toBe("Tokyo");
      rendered.update({ checkIconPosition: "right" });
      expect(tick()?.previousElementSibling?.textContent, "right").toBe("Tokyo");
    },
  }),
  holds({
    id: "Select.option.aligned",
    says: "withAlignedLabels starts every label at the same place",
    about: "prop withAlignedLabels",
    fixture: opened({ defaultValue: "Tokyo" }),
    assert: async (rendered) => {
      await shows(rendered);
      const starts = () =>
        new Set(
          cities.map((city, place) => {
            const spans = [...optionAt(rendered, place).querySelectorAll("span")];
            return spans.find((span) => span.textContent === city)?.getBoundingClientRect().left;
          }),
        ).size;
      expect(starts(), "by default").toBe(2);
      rendered.update({ withAlignedLabels: true });
      expect(starts(), "aligned").toBe(1);
    },
  }),
  holds({
    id: "Select.option.rendered",
    says: "renderOption is given the option and whether it is chosen, and takes the place of label and tick",
    about: "prop renderOption",
    fixture: opened({
      defaultValue: "Tokyo",
      renderOption: ({ option, checked }: { option: { label: string }; checked: boolean }) =>
        `${option.label} ${checked}`,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered)).toEqual(["Tokyo true", "Osaka false", "Kyoto false"]);
      expect(ticksOf(rendered), "no tick").toEqual([false, false, false]);
    },
  }),
];

const sectionEntries: readonly Entry[] = [
  holds({
    id: "Select.section.chevron",
    says: "the right section holds the chevron, in chevronColor when given, until a rightSection takes its place",
    about: "prop chevronColor",
    fixture: select({ chevronColor: "rgb(1, 2, 3)" }),
    assert: (rendered) => {
      const [chevron] = chevronOf(rendered);
      expect(chevron && computed(chevron, "stroke"), "the colour").toBe("rgb(1, 2, 3)");
      rendered.update({ rightSection: "R" });
      expect(chevronOf(rendered), "replaced").toEqual([]);
      expect(rendered.at({ part: "section" }).textContent, "by it").toBe("R");
    },
  }),
  holds({
    id: "Select.section.replaced",
    says: "a rightSection takes the place of the chevron, and the clear button stays beside it",
    about: "prop rightSection",
    fixture: select({ rightSection: "R", clearable: true, defaultValue: "Tokyo" }),
    assert: (rendered) => {
      expect(chevronOf(rendered), "the chevron").toEqual([]);
      expect(clearOf(rendered), "the clear button").toBeDefined();
      expect(rendered.at({ part: "section" }).textContent).toBe("R");
    },
  }),
  holds({
    id: "Select.section.clear",
    says: "clearable shows a clear button while there is a value that can change, which empties it, calls onClear and keeps the focus in the field",
    about: "prop clearable",
    fixture: select({
      clearable: true,
      onChange: hears("change"),
      onClear: hears("clear"),
    }),
    assert: async (rendered) => {
      heard.length = 0;
      expect(clearOf(rendered), "with no value").toBeUndefined();
      fieldOf(rendered).click();
      await shows(rendered);
      optionAt(rendered, 0).click();
      await soon(() => expect(clearOf(rendered), "with a value").toBeDefined());
      rendered.update({ readOnly: true });
      expect(clearOf(rendered), "readOnly").toBeUndefined();
      rendered.update({ readOnly: false });
      clearOf(rendered)?.click();
      expect(heard.slice(1), "told").toEqual([["change", null, null], ["clear"]]);
      await soon(() => expect(clearOf(rendered), "once empty").toBeUndefined());
    },
  }),
  holds({
    id: "Select.section.clear-told",
    says: "onClear is called by the clear button alone, not by an option pressed again",
    about: "prop onClear",
    fixture: opened({ clearable: true, defaultValue: "Tokyo", onClear: hears("clear") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).click();
      await soon(() => expect(fieldOf(rendered).value).toBe(""));
      expect(heard).toEqual([]);
    },
  }),
  holds({
    id: "Select.section.mode",
    says: "clearSectionMode shows the clear button and the chevron, or the button alone, or the chevron alone",
    about: "prop clearSectionMode",
    fixture: select({ clearable: true, defaultValue: "Tokyo" }),
    assert: (rendered) => {
      const shown = () => [clearOf(rendered) !== undefined, chevronOf(rendered).length === 1];
      expect(shown(), "both by default").toEqual([true, true]);
      rendered.update({ clearSectionMode: "clear" });
      expect(shown(), "clear").toEqual([true, false]);
      rendered.update({ clearSectionMode: "rightSection" });
      expect(shown(), "rightSection").toEqual([false, true]);
    },
  }),
  holds({
    id: "Select.section.loading",
    says: "a loader at the right takes the place of the chevron, or of the rightSection, and leaves the clear button as clearSectionMode says",
    about: "prop clearSectionMode",
    fixture: select({ clearable: true, defaultValue: "Tokyo", loading: true }),
    assert: (rendered) => {
      const { update } = rendered;
      const shown = () => ({
        clear: clearOf(rendered) !== undefined,
        loader: rendered.all({ of: "Loader", part: "root" }).length,
        chevron: chevronOf(rendered).length,
      });
      const given = clearOf(rendered);
      expect(shown(), "both").toEqual({ clear: true, loader: 1, chevron: 0 });
      update({ loading: false });
      expect(shown(), "loaded").toEqual({ clear: true, loader: 0, chevron: 1 });
      expect(clearOf(rendered), "the same clear button").toBe(given);
      update({ loading: true, clearSectionMode: "clear" });
      expect(shown(), "clear").toEqual({ clear: true, loader: 0, chevron: 0 });
      update({ clearSectionMode: "rightSection" });
      expect(shown(), "rightSection").toEqual({ clear: false, loader: 1, chevron: 0 });
      update({ clearSectionMode: "both", clearable: false });
      expect(shown(), "nothing to clear").toEqual({ clear: false, loader: 1, chevron: 0 });
      update({ clearable: true, loadingPosition: "left" });
      expect(shown(), "at the left").toEqual({ clear: true, loader: 1, chevron: 1 });
    },
  }),
];

const partEntries: readonly Entry[] = [
  holds({
    id: "Select.store.given",
    says: "a store of createSelect keeps the value and the dropdown in place of value and dropdownOpened",
    about: "export createSelect",
    fixture: page,
    assert: async (rendered) => {
      const { createSelect } = rendered.exports as unknown as ExportsOfTheLibrary;
      const store = rendered.inside(() => createSelect({ defaultValue: "Osaka" }));
      rendered.beside(select({ store, value: "Tokyo" }));
      const field = () => rendered.container.querySelector<HTMLInputElement>("[role=combobox]");
      expect(field()?.value, "its value").toBe("Osaka");
      store.setValue("Kyoto");
      await soon(() => expect(field()?.value, "setValue").toBe("Kyoto"));
      store.openDropdown();
      await shows(rendered);
    },
  }),
  holds({
    id: "Select.store.outside",
    says: "the store of the store prop opens and closes the dropdown from outside",
    about: "prop store",
    fixture: page,
    assert: async (rendered) => {
      const { createSelect } = rendered.exports as unknown as ExportsOfTheLibrary;
      const store = rendered.inside(() => createSelect());
      rendered.beside(select({ store }));
      store.toggleDropdown();
      await shows(rendered);
      store.closeDropdown();
      await shows(rendered, false);
    },
  }),
];

export const selectSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...dataEntries,
    ...valueEntries,
    ...textEntries,
    ...dropdownEntries,
    ...optionEntries,
    ...sectionEntries,
    ...partEntries,
    ...optionFieldEntries("Select", (area) => `Select.${area}`),
    blurEntry("Select", (area) => `Select.${area}`),
    ...entriesOverInputBase("Select", (area) => `Select.${area}`, {
      size: "sm",
      rightSectionPointerEvents: "none",
    }),
    ...fieldEntries("Select", (area) => `Select.${area}`, "input", reference.parts),
  ],
};
