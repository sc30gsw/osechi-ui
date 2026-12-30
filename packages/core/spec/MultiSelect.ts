import { expect } from "vite-plus/test";
import {
  dropdownOf,
  isShown,
  type ExportsOfTheLibrary,
  key,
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

const reference = {
  props: [
    "data",
    "value",
    "defaultValue",
    "onChange",
    "onRemove",
    "onClear",
    "maxValues",
    "onMaxValues",
    "searchable",
    "searchValue",
    "defaultSearchValue",
    "onSearchChange",
    "clearSearchOnChange",
    "filter",
    "limit",
    "nothingFoundMessage",
    "hidePickedOptions",
    "maxDisplayedValues",
    "maxDisplayedValuesContent",
    "wrapPills",
    "withPillsReorder",
    "renderPill",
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
  exports: ["createMultiSelect"],
  stateFromTheSdk: true,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const { field: multiSelect, opened } = optionField("MultiSelect");

const hiddenOf = ({ container }: Pick<Rendered, "container">) => {
  const input = container.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (input === null) throw new Error("The MultiSelect holds no hidden input.");
  return input;
};

const ticksOf = (rendered: Pick<Rendered, "all">) =>
  optionsOf(rendered).map((option) => option.querySelector("svg") !== null);

const chevronOf = ({ all }: Pick<Rendered, "all">) => all({ of: "ComboboxChevron", part: "root" });

const removeButtonsOf = ({ all }: Pick<Rendered, "all">) => all({ of: "Pill", part: "remove" });

function pillAt({ all }: Pick<Rendered, "all">, place: number): HTMLElement {
  const pill = all({ part: "pill" })[place];
  if (pill === undefined) throw new Error(`There is no pill ${place}.`);
  return pill;
}

const valueEntries: readonly Entry[] = [
  holds({
    id: "MultiSelect.value.shown",
    says: "a pill shows the label of each value in their order, the hidden input has the values, and a value with no option shows itself",
    about: "prop value",
    fixture: multiSelect({
      data: [
        { value: "tyo", label: "Tokyo" },
        { value: "osa", label: "Osaka" },
      ],
      value: ["osa", "tyo"],
      name: "city",
    }),
    assert: async (rendered) => {
      expect(pillsOf(rendered), "the pills").toEqual(["Osaka", "Tokyo"]);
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
    id: "MultiSelect.value.default",
    says: "defaultValue is chosen first, and a press on another option adds it and leaves the dropdown open",
    about: "prop defaultValue",
    fixture: opened({ defaultValue: ["Osaka"] }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(pillsOf(rendered), "the default").toEqual(["Osaka"]);
      optionAt(rendered, 2).click();
      await soon(() => expect(pillsOf(rendered), "the choice").toEqual(["Osaka", "Kyoto"]));
      expect(isShown(rendered), "still open").toBe(true);
    },
  }),
  holds({
    id: "MultiSelect.value.told",
    says: "onOptionSubmit hears the value of the option pressed, then onChange the values",
    about: "prop onOptionSubmit",
    fixture: opened({ onChange: hears("change"), onOptionSubmit: hears("submit") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 1).click();
      expect(heard).toEqual([
        ["submit", "Osaka"],
        ["change", ["Osaka"]],
      ]);
    },
  }),
  holds({
    id: "MultiSelect.value.change",
    says: "onChange asks for each choice, and values the app holds stay until the app takes it",
    about: "prop onChange",
    fixture: opened({ value: ["Tokyo"], onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 1).click();
      expect(heard, "told").toEqual([["change", ["Tokyo", "Osaka"]]]);
      await soon(() => expect(pillsOf(rendered), "not taken").toEqual(["Tokyo"]));
    },
  }),
  holds({
    id: "MultiSelect.value.removed",
    says: "onRemove hears the value that its pill, its option or Backspace takes out",
    about: "prop onRemove",
    fixture: opened({ searchable: true, defaultValue: cities, onRemove: hears("remove") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      removeButtonsOf(rendered)[0]?.click();
      await soon(() => expect(pillsOf(rendered), "by its pill").toEqual(["Osaka", "Kyoto"]));
      optionAt(rendered, 1).click();
      await soon(() => expect(pillsOf(rendered), "by its option").toEqual(["Kyoto"]));
      key(fieldOf(rendered), "Backspace");
      await soon(() => expect(pillsOf(rendered), "by Backspace").toEqual([]));
      expect(heard).toEqual([
        ["remove", "Tokyo"],
        ["remove", "Osaka"],
        ["remove", "Kyoto"],
      ]);
    },
  }),
  holds({
    id: "MultiSelect.value.most",
    says: "with maxValues chosen the options left are disabled, and the chosen ones are not",
    about: "prop maxValues",
    fixture: opened({ defaultValue: ["Osaka"], maxValues: 1 }),
    assert: async (rendered) => {
      await shows(rendered);
      const disabled = () =>
        optionsOf(rendered).map((option) => option.getAttribute("aria-disabled") === "true");
      expect(disabled(), "one of one").toEqual([true, false, true]);
      rendered.update({ maxValues: undefined });
      expect(disabled(), "with no most").toEqual([false, false, false]);
    },
  }),
  holds({
    id: "MultiSelect.value.most-told",
    says: "onMaxValues is called by a press on an option over maxValues, which changes nothing",
    about: "prop onMaxValues",
    fixture: opened({ defaultValue: ["Osaka"], maxValues: 1, onMaxValues: hears("most") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      expect([heard, pillsOf(rendered)]).toEqual([[["most"]], ["Osaka"]]);
    },
  }),
  holds({
    id: "MultiSelect.value.required",
    says: "required holds for the field only while no value is chosen",
    about: "prop required",
    fixture: multiSelect({ required: true }),
    assert: async (rendered) => {
      expect(fieldOf(rendered).required, "with none").toBe(true);
      rendered.update({ value: ["Tokyo"] });
      await soon(() => expect(fieldOf(rendered).required, "with one").toBe(false));
    },
  }),
  holds({
    id: "MultiSelect.value.hidden-input",
    says: "hiddenInputProps reach the hidden input, whose disabled follows the field's",
    about: "prop hiddenInputProps",
    fixture: multiSelect({ hiddenInputProps: { "data-given": "given" }, disabled: true }),
    assert: (rendered) => {
      expect(hiddenOf(rendered).dataset["given"], "a prop").toBe("given");
      expect(hiddenOf(rendered).disabled, "disabled").toBe(true);
    },
  }),
  holds({
    id: "MultiSelect.value.divider",
    says: "hiddenInputValuesDivider is the text between the values that a form sends",
    about: "prop hiddenInputValuesDivider",
    fixture: multiSelect({ defaultValue: ["Tokyo", "Osaka"], hiddenInputValuesDivider: "|" }),
    assert: (rendered) => {
      expect(hiddenOf(rendered).value).toBe("Tokyo|Osaka");
    },
  }),
];

const textEntries: readonly Entry[] = [
  holds({
    id: "MultiSelect.search.off",
    says: "without searchable the field is read-only to typing and the box shows a pointer, and with it takes text",
    about: "prop searchable",
    fixture: multiSelect({ placeholder: "Pick" }),
    assert: (rendered) => {
      const field = fieldOf(rendered);
      const cursor = () => computed(rendered.at({ part: "input" }), "cursor");
      expect([field.readOnly, cursor()], "without").toEqual([true, "pointer"]);
      expect(field.hasAttribute("aria-autocomplete"), "aria-autocomplete").toBe(false);
      rendered.update({ searchable: true });
      expect([field.readOnly, cursor()], "with").toEqual([false, "text"]);
      expect(field.getAttribute("aria-autocomplete"), "aria-autocomplete").toBe("list");
    },
  }),
  holds({
    id: "MultiSelect.search.placeholder",
    says: "the field shows the placeholder, and with neither a placeholder nor searchable it takes no room beside the pills",
    about: "prop placeholder",
    fixture: multiSelect({ placeholder: "Pick" }),
    assert: (rendered) => {
      const field = fieldOf(rendered);
      expect([field.placeholder, field.offsetWidth > 1], "with one").toEqual(["Pick", true]);
      rendered.update({ placeholder: undefined });
      expect(field.offsetWidth, "with none").toBeLessThanOrEqual(1);
    },
  }),
  holds({
    id: "MultiSelect.search.default",
    says: "defaultSearchValue is in the field at first",
    about: "prop defaultSearchValue",
    fixture: multiSelect({ searchable: true, defaultSearchValue: "Ky" }),
    assert: (rendered) => {
      expect(fieldOf(rendered).value).toBe("Ky");
    },
  }),
  holds({
    id: "MultiSelect.search.held",
    says: "the field shows searchValue until the app takes another",
    about: "prop searchValue",
    fixture: multiSelect({ searchable: true, searchValue: "Ky" }),
    assert: async (rendered) => {
      const field = fieldOf(rendered);
      field.focus();
      await shows(rendered);
      field.value = "Kyo";
      field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
      await soon(() => expect(field.value, "not taken").toBe("Ky"));
      rendered.update({ searchValue: "Kyo" });
      await soon(() => expect(field.value, "taken").toBe("Kyo"));
    },
  }),
  holds({
    id: "MultiSelect.search.told",
    says: "onSearchChange hears the text that is typed, and the empty text once the focus leaves",
    about: "prop onSearchChange",
    fixture: multiSelect({ searchable: true, onSearchChange: hears("search") }),
    assert: async (rendered) => {
      heard.length = 0;
      await write(rendered, "Kyo");
      fieldOf(rendered).blur();
      await soon(() => expect(fieldOf(rendered).value).toBe(""));
      expect(heard).toEqual([
        ["search", "Kyo"],
        ["search", ""],
      ]);
    },
  }),
  holds({
    id: "MultiSelect.search.kept",
    says: "a choice empties the text, but not with clearSearchOnChange={false}",
    about: "prop clearSearchOnChange",
    fixture: opened({ searchable: true, clearSearchOnChange: false }),
    assert: async (rendered) => {
      await write(rendered, "o");
      optionAt(rendered, 0).click();
      await soon(() => expect(pillsOf(rendered)).toEqual(["Tokyo"]));
      expect(fieldOf(rendered).value, "clearSearchOnChange={false}").toBe("o");
      rendered.update({ clearSearchOnChange: undefined });
      optionAt(rendered, 1).click();
      await soon(() => expect(fieldOf(rendered).value, "by default").toBe(""));
    },
  }),
];

const dropdownEntries: readonly Entry[] = [
  holds({
    id: "MultiSelect.data.none",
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
  holds({
    id: "MultiSelect.dropdown.default",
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
    id: "MultiSelect.dropdown.close-told",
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
    id: "MultiSelect.option.checked",
    says: "every chosen option is ticked, has data-checked and aria-selected in a list that says it takes several, and withCheckIcon={false} takes the ticks away",
    about: "prop withCheckIcon",
    fixture: opened({ defaultValue: ["Osaka", "Kyoto"] }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(ticksOf(rendered), "the ticks").toEqual([false, true, true]);
      expect(
        optionsOf(rendered).map((option) => [
          option.hasAttribute("data-checked"),
          option.getAttribute("aria-selected"),
        ]),
        "data-checked and aria-selected",
      ).toEqual([
        [false, "false"],
        [true, "true"],
        [true, "true"],
      ]);
      expect(
        rendered.at({ part: "options" }).getAttribute("aria-multiselectable"),
        "aria-multiselectable",
      ).toBe("true");
      rendered.update({ withCheckIcon: false });
      expect(ticksOf(rendered), "without").toEqual([false, false, false]);
    },
  }),
  holds({
    id: "MultiSelect.option.tick-side",
    says: "the tick is before the label, and after it with checkIconPosition right",
    about: "prop checkIconPosition",
    fixture: opened({ defaultValue: ["Tokyo"] }),
    assert: async (rendered) => {
      await shows(rendered);
      const tick = () => optionAt(rendered, 0).querySelector("svg");
      expect(tick()?.nextElementSibling?.textContent, "left").toBe("Tokyo");
      rendered.update({ checkIconPosition: "right" });
      expect(tick()?.previousElementSibling?.textContent, "right").toBe("Tokyo");
    },
  }),
  holds({
    id: "MultiSelect.option.aligned",
    says: "withAlignedLabels starts every label at the same place",
    about: "prop withAlignedLabels",
    fixture: opened({ defaultValue: ["Tokyo"] }),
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
    id: "MultiSelect.option.rendered",
    says: "renderOption is given the option and whether it is chosen, and takes the place of label and tick",
    about: "prop renderOption",
    fixture: opened({
      defaultValue: ["Tokyo"],
      renderOption: ({ option, checked }: { option: { label: string }; checked: boolean }) =>
        `${option.label} ${checked}`,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered)).toEqual(["Tokyo true", "Osaka false", "Kyoto false"]);
      expect(ticksOf(rendered), "no tick").toEqual([false, false, false]);
    },
  }),
  holds({
    id: "MultiSelect.option.picked",
    says: "hidePickedOptions leaves the chosen options out of the dropdown, and a group with none left",
    about: "prop hidePickedOptions",
    fixture: opened({
      data: ["Tokyo", { group: "Kansai", items: ["Osaka"] }],
      defaultValue: ["Osaka"],
      hidePickedOptions: true,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered), "with").toEqual(["Tokyo"]);
      expect(rendered.all({ part: "group" }), "the group").toEqual([]);
      rendered.update({ hidePickedOptions: false });
      expect(labelsOf(rendered), "without").toEqual(["Tokyo", "Osaka"]);
    },
  }),
];

const pillEntries: readonly Entry[] = [
  holds({
    id: "MultiSelect.pill.remove",
    says: "each pill has a button named after its label, and none does in a read-only field or for a disabled option",
    about: "part pill",
    fixture: multiSelect({
      data: ["Tokyo", { value: "Osaka", label: "Osaka", disabled: true }],
      defaultValue: ["Tokyo", "Osaka"],
    }),
    assert: (rendered) => {
      const names = () =>
        removeButtonsOf(rendered).map((button) => button.getAttribute("aria-label"));
      expect(names(), "editable").toEqual(["Remove Tokyo"]);
      rendered.update({ readOnly: true });
      expect(names(), "readOnly").toEqual([]);
    },
  }),
  holds({
    id: "MultiSelect.pill.displayed",
    says: "at most maxDisplayedValues pills are shown, and one more stands for the rest",
    about: "prop maxDisplayedValues",
    fixture: multiSelect({ defaultValue: cities, maxDisplayedValues: 1 }),
    assert: (rendered) => {
      expect(pillsOf(rendered), "one").toEqual(["Tokyo", "+2 more"]);
      rendered.update({ maxDisplayedValues: 3 });
      expect(pillsOf(rendered), "all").toEqual(cities);
    },
  }),
  holds({
    id: "MultiSelect.pill.rest",
    says: "maxDisplayedValuesContent is what the pill of the rest shows, or a function given their number",
    about: "prop maxDisplayedValuesContent",
    fixture: multiSelect({
      defaultValue: cities,
      maxDisplayedValues: 1,
      maxDisplayedValuesContent: "and others",
    }),
    assert: (rendered) => {
      expect(pillsOf(rendered), "a text").toEqual(["Tokyo", "and others"]);
      rendered.update({ maxDisplayedValuesContent: (hidden: number) => `${hidden} others` });
      expect(pillsOf(rendered), "a function").toEqual(["Tokyo", "2 others"]);
    },
  }),
  holds({
    id: "MultiSelect.pill.wrap",
    says: "the pills go on to the next line, and stay on one with wrapPills={false}",
    about: "prop wrapPills",
    fixture: multiSelect({ defaultValue: cities, w: 160 }),
    assert: (rendered) => {
      const height = () => rendered.at({ part: "input" }).offsetHeight;
      const wrapped = height();
      rendered.update({ wrapPills: false });
      expect(height()).toBeLessThan(wrapped);
    },
  }),
  holds({
    id: "MultiSelect.pill.rendered",
    says: "renderPill is given the option, the value, whether the field is disabled and onRemove, and takes the place of the Pill",
    about: "prop renderPill",
    fixture: multiSelect({
      defaultValue: ["Tokyo", "Osaka"],
      renderPill: (given: {
        option: { label: string };
        value: string;
        disabled: boolean;
        onRemove: () => void;
      }) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.dataset["given"] = "";
        pill.textContent = `${given.option.label} ${given.value} ${given.disabled}`;
        pill.addEventListener("click", given.onRemove);
        return pill;
      },
    }),
    assert: async (rendered) => {
      const given = () => [...rendered.root.querySelectorAll<HTMLElement>("[data-given]")];
      expect(
        given().map((pill) => pill.textContent),
        "what it is given",
      ).toEqual(["Tokyo Tokyo false", "Osaka Osaka false"]);
      expect(pillsOf(rendered), "no Pill").toEqual([]);
      given()[0]?.click();
      await soon(() => expect(given(), "onRemove").toHaveLength(1));
    },
  }),
  holds({
    id: "MultiSelect.pill.reorder",
    says: "withPillsReorder makes the pills draggable, and Alt with an arrow key moves one",
    about: "prop withPillsReorder",
    fixture: multiSelect({ defaultValue: cities }),
    assert: async (rendered) => {
      expect(pillAt(rendered, 0).draggable, "without").toBe(false);
      rendered.update({ withPillsReorder: true });
      expect(pillAt(rendered, 0).draggable, "with").toBe(true);
      key(pillAt(rendered, 0), "ArrowRight", { altKey: true });
      await soon(() => expect(pillsOf(rendered)).toEqual(["Osaka", "Tokyo", "Kyoto"]));
    },
  }),
  holds({
    id: "MultiSelect.pill.list",
    says: "the pills and the field are in the list of pills, in the box",
    about: "part pillsList",
    fixture: multiSelect({ defaultValue: ["Tokyo"] }),
    assert: (rendered) => {
      const list = rendered.at({ part: "pillsList" });
      expect(rendered.at({ part: "input" }).contains(list), "in the box").toBe(true);
      expect(list.contains(pillAt(rendered, 0)), "the pill").toBe(true);
      expect(list.contains(rendered.at({ part: "inputField" })), "the field").toBe(true);
    },
  }),
];

const sectionEntries: readonly Entry[] = [
  holds({
    id: "MultiSelect.section.chevron",
    says: "the right section holds the chevron, in chevronColor when given, until a rightSection takes its place",
    about: "prop chevronColor",
    fixture: multiSelect({ chevronColor: "rgb(1, 2, 3)" }),
    assert: (rendered) => {
      const [chevron] = chevronOf(rendered);
      expect(chevron && computed(chevron, "stroke"), "the colour").toBe("rgb(1, 2, 3)");
      rendered.update({ rightSection: "R" });
      expect(chevronOf(rendered), "replaced").toEqual([]);
    },
  }),
  holds({
    id: "MultiSelect.section.replaced",
    says: "a rightSection takes the place of the chevron, and the clear button stays beside it",
    about: "prop rightSection",
    fixture: multiSelect({ rightSection: "R", clearable: true, defaultValue: ["Tokyo"] }),
    assert: (rendered) => {
      expect(chevronOf(rendered), "the chevron").toEqual([]);
      expect(clearOf(rendered), "the clear button").toBeDefined();
      expect(rendered.at({ part: "section" }).textContent).toBe("R");
    },
  }),
  holds({
    id: "MultiSelect.section.clear",
    says: "clearable shows a clear button while there is a value that can change, which takes out every value",
    about: "prop clearable",
    fixture: multiSelect({ clearable: true, defaultValue: ["Tokyo", "Osaka"] }),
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
    id: "MultiSelect.section.clear-told",
    says: "onClear is called by the clear button after onChange, and not as the last pill goes",
    about: "prop onClear",
    fixture: multiSelect({
      clearable: true,
      defaultValue: ["Tokyo"],
      onChange: hears("change"),
      onClear: hears("clear"),
    }),
    assert: async (rendered) => {
      heard.length = 0;
      clearOf(rendered)?.click();
      expect(heard, "the button").toEqual([["change", []], ["clear"]]);
      optionAt(rendered, 0).click();
      await soon(() => expect(pillsOf(rendered)).toEqual(["Tokyo"]));
      heard.length = 0;
      removeButtonsOf(rendered)[0]?.click();
      expect(heard, "the pill").toEqual([["change", []]]);
    },
  }),
  holds({
    id: "MultiSelect.section.mode",
    says: "clearSectionMode shows the clear button and the chevron, or the button alone, or the chevron alone",
    about: "prop clearSectionMode",
    fixture: multiSelect({ clearable: true, defaultValue: ["Tokyo"] }),
    assert: (rendered) => {
      const shown = () => [clearOf(rendered) !== undefined, chevronOf(rendered).length === 1];
      expect(shown(), "both by default").toEqual([true, true]);
      rendered.update({ clearSectionMode: "clear" });
      expect(shown(), "clear").toEqual([true, false]);
      rendered.update({ clearSectionMode: "rightSection" });
      expect(shown(), "rightSection").toEqual([false, true]);
    },
  }),
];

const partEntries: readonly Entry[] = [
  holds({
    id: "MultiSelect.parts.pills",
    says: "classes, styles and attributes reach the list of pills, each pill and the field in it",
    about: "part inputField",
    fixture: multiSelect({
      searchable: true,
      defaultValue: ["Tokyo"],
      classes: { pill: "given" },
      styles: { pillsList: { "row-gap": "9px" } },
      attributes: { inputField: { "data-given": "given" } },
    }),
    assert: (rendered) => {
      expect(pillAt(rendered, 0).classList.contains("given"), "classes").toBe(true);
      expect(rendered.at({ part: "pillsList" }).style.rowGap, "styles").toBe("9px");
      expect(fieldOf(rendered).dataset["given"], "attributes").toBe("given");
    },
  }),
  holds({
    id: "MultiSelect.store.given",
    says: "a store of createMultiSelect keeps the values and the dropdown in place of value and dropdownOpened",
    about: "export createMultiSelect",
    fixture: page,
    assert: async (rendered) => {
      const { createMultiSelect } = rendered.exports as unknown as ExportsOfTheLibrary;
      const store = rendered.inside(() => createMultiSelect({ defaultValue: ["Osaka"] }));
      rendered.beside(multiSelect({ store, value: ["Tokyo"] }));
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
    id: "MultiSelect.store.outside",
    says: "the store of the store prop opens and closes the dropdown from outside",
    about: "prop store",
    fixture: page,
    assert: async (rendered) => {
      const { createMultiSelect } = rendered.exports as unknown as ExportsOfTheLibrary;
      const store = rendered.inside(() => createMultiSelect());
      rendered.beside(multiSelect({ store }));
      store.toggleDropdown();
      await shows(rendered);
      store.closeDropdown();
      await shows(rendered, false);
    },
  }),
];

export const multiSelectSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...valueEntries,
    ...textEntries,
    ...dropdownEntries,
    ...optionEntries,
    ...pillEntries,
    ...sectionEntries,
    ...partEntries,
    ...optionFieldEntries("MultiSelect", (area) => `MultiSelect.${area}`),
    ...entriesOverInputBase("MultiSelect", (area) => `MultiSelect.${area}`, {
      size: "sm",
      rightSectionPointerEvents: "none",
    }),
    ...fieldEntries(
      "MultiSelect",
      (area) => `MultiSelect.${area}`,
      "input[role=combobox]",
      reference.parts,
    ),
  ],
};
