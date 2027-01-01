import { expect } from "vite-plus/test";
import { isShown, key, optionAt, page, shows, soon } from "#/spec/combobox-reference.ts";
import {
  clearOf,
  fieldOf,
  heard,
  hears,
  labelsOf,
  openingEntries,
  optionField,
  write,
} from "#/spec/combobox-option-field.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { computed } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";

const reference = {
  props: [
    "data",
    "value",
    "defaultValue",
    "onChange",
    "onClear",
    "changeOnSelect",
    "closeOnSelect",
    "allowDeselect",
    "withCheckIcon",
    "checkIconPosition",
    "withColumns",
    "expandTrigger",
    "safeAreaPolygon",
    "searchable",
    "searchValue",
    "defaultSearchValue",
    "onSearchChange",
    "filter",
    "renderSearchOption",
    "formatValue",
    "renderOption",
    "separator",
    "columnWidth",
    "maxDisplayedLevels",
    "previousLevelsControlLabel",
    "nextLevelsControlLabel",
    "nothingFoundMessage",
    "chevronColor",
    "clearable",
    "clearSectionMode",
    "clearButtonProps",
    "dropdownOpened",
    "defaultDropdownOpened",
    "onDropdownOpen",
    "onDropdownClose",
    "openOnFocus",
    "maxDropdownHeight",
    "scrollAreaProps",
    "readOnly",
    "comboboxProps",
    "hiddenInputProps",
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
    "columnsList",
    "columnsOverflow",
    "column",
    "columnScroll",
    "columnOption",
    "columnOptionLabel",
    "columnOptionIcon",
    "columnOptionCheck",
    "columnEmpty",
    "flatOption",
  ],
  variables: ["--input-height"],
  exports: [],
  stateFromTheSdk: true,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const places = [
  {
    value: "asia",
    label: "Asia",
    children: [
      { value: "jp", label: "Japan", children: [{ value: "tokyo", label: "Tokyo" }] },
      { value: "kr", label: "Korea" },
    ],
  },
  { value: "moon", label: "Moon" },
];

const tokyo = ["asia", "jp", "tokyo"];

const cascaderField = optionField("Cascader");
const cascader = (props: Props = {}) => cascaderField.field({ data: places, ...props });
const opened = (props: Props = {}) => cascaderField.opened({ data: places, ...props });

type All = Pick<Rendered, "all">;

const columnsOf = ({ all }: All) =>
  all({ part: "column" }).map((column) =>
    [...column.querySelectorAll("[role=option]")].map(({ textContent }) => textContent),
  );

const optionOf = ({ all }: All, name: string) => {
  const option = all({ of: "ComboboxOption", part: "root" }).find(
    ({ textContent }) => textContent === name,
  );
  if (option === undefined) throw new Error(`No option shows ${name}.`);
  return option;
};

const hiddenOf = ({ container }: Pick<Rendered, "container">) => {
  const input = container.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (input === null) throw new Error("The Cascader holds no hidden input.");
  return input;
};

const chevronOf = ({ all }: All) => all({ of: "ComboboxChevron", part: "root" });

const enter = (element: Element, clientX: number) => {
  const at = { clientX, clientY: 10 };
  element.dispatchEvent(new MouseEvent("mouseenter", at));
  element.dispatchEvent(new MouseEvent("mousemove", { ...at, bubbles: true }));
};

const [asia, moon] = places;
const [japan] = asia?.children ?? [];
const alongTokyo = [asia, japan, japan?.children?.[0]];

const valueEntries: readonly Entry[] = [
  holds({
    id: "Cascader.data.columns",
    says: "data gives the first column, and children the next one of an option that is pressed",
    about: "prop data",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(columnsOf(rendered), "the first").toEqual([["Asia", "Moon"]]);
      optionOf(rendered, "Asia").click();
      await soon(() =>
        expect(columnsOf(rendered), "the next").toEqual([
          ["Asia", "Moon"],
          ["Japan", "Korea"],
        ]),
      );
    },
  }),
  holds({
    id: "Cascader.data.none",
    says: "with no option and no nothingFoundMessage no dropdown is shown, and the message is shown in place of the options",
    about: "prop nothingFoundMessage",
    fixture: opened({ data: [] }),
    assert: async (rendered) => {
      expect(isShown(rendered), "with no message").toBe(false);
      rendered.update({ nothingFoundMessage: "Nothing here" });
      await shows(rendered);
      expect(rendered.at({ part: "columnEmpty" }).textContent, "the message").toBe("Nothing here");
    },
  }),
  holds({
    id: "Cascader.value.shown",
    says: "the field shows the labels along value, the hidden input its values, and null empties both",
    about: "prop value",
    fixture: cascader({ value: tokyo, name: "place" }),
    assert: async (rendered) => {
      const shown = () => [fieldOf(rendered).value, hiddenOf(rendered).value];
      expect(shown(), "given").toEqual(["Asia / Japan / Tokyo", "asia,jp,tokyo"]);
      expect([hiddenOf(rendered).name, fieldOf(rendered).name], "the name").toEqual(["place", ""]);
      rendered.update({ value: null });
      await soon(() => expect(shown(), "null").toEqual(["", ""]));
    },
  }),
  holds({
    id: "Cascader.value.default",
    says: "defaultValue is chosen first and its columns are open, and a press on another option chooses that one",
    about: "prop defaultValue",
    fixture: opened({ defaultValue: tokyo }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(columnsOf(rendered), "its columns").toEqual([
        ["Asia", "Moon"],
        ["Japan", "Korea"],
        ["Tokyo"],
      ]);
      optionOf(rendered, "Korea").click();
      await soon(() => expect(fieldOf(rendered).value, "the choice").toBe("Asia / Korea"));
    },
  }),
  holds({
    id: "Cascader.value.change",
    says: "onChange hears the path and its options, and a value the app holds stays until the app takes it",
    about: "prop onChange",
    fixture: opened({ value: tokyo, onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionOf(rendered, "Moon").click();
      expect(heard, "told").toEqual([["change", ["moon"], [moon]]]);
      await soon(() => expect(fieldOf(rendered).value, "not taken").toBe("Asia / Japan / Tokyo"));
    },
  }),
  holds({
    id: "Cascader.value.deselect",
    says: "a press on the chosen option leaves nothing chosen, and changes nothing with allowDeselect={false}",
    about: "prop allowDeselect",
    fixture: opened({
      defaultValue: tokyo,
      allowDeselect: false,
      closeOnSelect: false,
      onChange: hears("change"),
    }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionOf(rendered, "Tokyo").click();
      expect(heard, "allowDeselect={false}").toEqual([]);
      rendered.update({ allowDeselect: undefined });
      optionOf(rendered, "Tokyo").click();
      expect(heard, "by default").toEqual([["change", null, []]]);
    },
  }),
  holds({
    id: "Cascader.value.any-level",
    says: "changeOnSelect chooses an option that has a next column too",
    about: "prop changeOnSelect",
    fixture: opened({ onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionOf(rendered, "Asia").click();
      expect(heard, "by default").toEqual([]);
      rendered.update({ changeOnSelect: true });
      optionOf(rendered, "Asia").click();
      expect(heard, "changeOnSelect").toEqual([["change", ["asia"], [asia]]]);
    },
  }),
  holds({
    id: "Cascader.value.closes",
    says: "a choice leaves the dropdown open, and closes it with closeOnSelect",
    about: "prop closeOnSelect",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      optionOf(rendered, "Moon").click();
      await soon(() => expect(fieldOf(rendered).value, "the choice").toBe("Moon"));
      expect(isShown(rendered), "by default").toBe(true);
      rendered.update({ closeOnSelect: true });
      optionOf(rendered, "Moon").click();
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Cascader.value.hidden-input",
    says: "hiddenInputProps reach the hidden input, whose disabled follows the field's",
    about: "prop hiddenInputProps",
    fixture: cascader({ hiddenInputProps: { "data-given": "given" }, disabled: true }),
    assert: (rendered) => {
      expect(hiddenOf(rendered).dataset["given"], "a prop").toBe("given");
      expect(hiddenOf(rendered).disabled, "disabled").toBe(true);
    },
  }),
  holds({
    id: "Cascader.value.formatted",
    says: "formatValue is given the path and its options, and gives the text of the field",
    about: "prop formatValue",
    fixture: cascader({
      defaultValue: tokyo,
      formatValue: (input: { readonly value: readonly string[] }) => {
        heard.push(input);
        return input.value.at(-1);
      },
    }),
    assert: (rendered) => {
      expect(fieldOf(rendered).value, "its text").toBe("tokyo");
      expect(heard.at(-1), "the input").toEqual({ value: tokyo, options: alongTokyo });
    },
  }),
  holds({
    id: "Cascader.value.separator",
    says: "separator stands between the labels of a path",
    about: "prop separator",
    fixture: opened({ defaultValue: tokyo, separator: ">", withColumns: false }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(fieldOf(rendered).value, "the field").toBe("Asia > Japan > Tokyo");
      expect(labelsOf(rendered), "the options").toEqual([
        "Asia > Japan > Tokyo",
        "Asia > Korea",
        "Moon",
      ]);
    },
  }),
];

const searchEntries: readonly Entry[] = [
  holds({
    id: "Cascader.search.off",
    says: "without searchable the field is read-only to typing, and with it takes text and lists the paths that have it",
    about: "prop searchable",
    fixture: cascader(),
    assert: async (rendered) => {
      expect(fieldOf(rendered).readOnly, "without").toBe(true);
      rendered.update({ searchable: true });
      expect(fieldOf(rendered).readOnly, "with").toBe(false);
      await write(rendered, "japan");
      await soon(() => expect(labelsOf(rendered)).toEqual(["Asia / Japan / Tokyo"]));
    },
  }),
  holds({
    id: "Cascader.search.default",
    says: "defaultSearchValue is in the field at first",
    about: "prop defaultSearchValue",
    fixture: cascader({ searchable: true, defaultSearchValue: "Ja" }),
    assert: (rendered) => {
      expect(fieldOf(rendered).value).toBe("Ja");
    },
  }),
  holds({
    id: "Cascader.search.held",
    says: "the field shows searchValue, and onSearchChange hears the text that is typed",
    about: "prop searchValue",
    fixture: cascader({ searchable: true, searchValue: "Ja", onSearchChange: hears("search") }),
    assert: async (rendered) => {
      heard.length = 0;
      const field = fieldOf(rendered);
      expect(field.value, "given").toBe("Ja");
      field.focus();
      await shows(rendered);
      field.value = "Jap";
      field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
      expect(heard, "told").toEqual([["search", "Jap"]]);
      await soon(() => expect(field.value, "not taken").toBe("Ja"));
    },
  }),
  holds({
    id: "Cascader.search.told",
    says: "onSearchChange hears the path of the value a searchable Cascader starts with",
    about: "prop onSearchChange",
    fixture: page,
    assert: async ({ beside }) => {
      heard.length = 0;
      beside(
        cascader({ searchable: true, defaultValue: ["moon"], onSearchChange: hears("search") }),
      );
      await soon(() => expect(heard).toEqual([["search", "Moon"]]));
    },
  }),
  holds({
    id: "Cascader.search.filter",
    says: "filter is given the text and the options along each path, and says which paths are shown",
    about: "prop filter",
    fixture: cascader({
      searchable: true,
      filter: (query: string, options: readonly { readonly value: string }[]) =>
        options.at(-1)?.value === query,
    }),
    assert: async (rendered) => {
      await write(rendered, "kr");
      await soon(() => expect(labelsOf(rendered)).toEqual(["Asia / Korea"]));
    },
  }),
  holds({
    id: "Cascader.search.rendered",
    says: "renderSearchOption is given the text and the options along a path, and renders it in the list",
    about: "prop renderSearchOption",
    fixture: cascader({
      searchable: true,
      renderSearchOption: (query: string, options: readonly unknown[]) =>
        `${query} ${options.length}`,
    }),
    assert: async (rendered) => {
      await write(rendered, "a");
      await soon(() => expect(labelsOf(rendered)).toEqual(["a 3", "a 2"]));
    },
  }),
];

const columnEntries: readonly Entry[] = [
  holds({
    id: "Cascader.columns.off",
    says: "withColumns={false} shows one list of whole paths",
    about: "prop withColumns",
    fixture: opened({ withColumns: false }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(columnsOf(rendered), "no column").toEqual([]);
      expect(labelsOf(rendered)).toEqual(["Asia / Japan / Tokyo", "Asia / Korea", "Moon"]);
    },
  }),
  holds({
    id: "Cascader.columns.hover",
    says: 'the pointer over an option opens its column with expandTrigger="hover" alone',
    about: "prop expandTrigger",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      enter(optionOf(rendered, "Asia"), 10);
      expect(columnsOf(rendered).length, "by default").toBe(1);
      rendered.update({ expandTrigger: "hover" });
      enter(optionOf(rendered, "Asia"), 20);
      await soon(() => expect(columnsOf(rendered).length, "hover").toBe(2));
    },
  }),
  holds({
    id: "Cascader.columns.safe-area",
    says: "the next column stays while the pointer goes towards it over another option, unless safeAreaPolygon is false",
    about: "prop safeAreaPolygon",
    fixture: opened({ expandTrigger: "hover", safeAreaPolygon: false }),
    assert: async (rendered) => {
      await shows(rendered);
      const goTowards = async (from: number) => {
        enter(optionOf(rendered, "Asia"), from);
        await soon(() => expect(columnsOf(rendered).length, "opened").toBe(2));
        const next = rendered.all({ part: "column" })[1]?.getBoundingClientRect();
        const clientX = (next?.left ?? 0) - 30;
        const clientY = optionOf(rendered, "Moon").getBoundingClientRect().top;
        optionOf(rendered, "Asia").dispatchEvent(
          new MouseEvent("mouseleave", { clientX, clientY }),
        );
        const at = { clientX: clientX + 8, clientY: clientY + 2 };
        optionOf(rendered, "Moon").dispatchEvent(new MouseEvent("mouseenter", at));
        optionOf(rendered, "Moon").dispatchEvent(
          new MouseEvent("mousemove", { ...at, bubbles: true }),
        );
        await Promise.resolve();
        return columnsOf(rendered).length;
      };
      expect(await goTowards(10), "false").toBe(1);
      rendered.update({ safeAreaPolygon: undefined });
      expect(await goTowards(11), "by default").toBe(2);
    },
  }),
  holds({
    id: "Cascader.columns.most",
    says: "maxDisplayedLevels is the most columns side by side, the last ones, and 0 is no limit",
    about: "prop maxDisplayedLevels",
    fixture: opened({ defaultValue: tokyo, maxDisplayedLevels: 2 }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(columnsOf(rendered), "two").toEqual([["Japan", "Korea"], ["Tokyo"]]);
      rendered.update({ maxDisplayedLevels: 0 });
      expect(columnsOf(rendered).length, "all").toBe(3);
    },
  }),
  ...(
    [
      ["previousLevelsControlLabel", "Show previous levels", "the columns before the first one"],
      ["nextLevelsControlLabel", "Show next levels", "the columns after the last one"],
    ] as const
  ).map(([prop, byDefault, shown]) =>
    holds({
      id: `Cascader.columns.${prop}`,
      says: `${prop} names the control that shows ${shown}`,
      about: `prop ${prop}`,
      fixture: opened({ defaultValue: tokyo, maxDisplayedLevels: 2 }),
      assert: async (rendered) => {
        await shows(rendered);
        const control = () => rendered.at({ part: "columnsOverflow" });
        if (prop === "nextLevelsControlLabel") {
          control().click();
          await soon(() => expect(columnsOf(rendered)[0]?.[0], "moved").toBe("Asia"));
        }
        expect(control().getAttribute("aria-label"), "by default").toBe(byDefault);
        rendered.update({ [prop]: "More" });
        expect(control().getAttribute("aria-label"), "given").toBe("More");
      },
    }),
  ),
  holds({
    id: "Cascader.columns.width",
    says: "a column is 200px wide, or columnWidth, a number of pixels or a CSS length",
    about: "prop columnWidth",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      const width = () => computed(rendered.at({ part: "column" }), "width");
      expect(width(), "by default").toBe("200px");
      rendered.update({ columnWidth: 160 });
      expect(width(), "a number").toBe("160px");
      rendered.update({ columnWidth: "15rem" });
      expect(width(), "a length").toBe("240px");
    },
  }),
  holds({
    id: "Cascader.columns.height",
    says: "a column is 260px high at most, or maxDropdownHeight",
    about: "prop maxDropdownHeight",
    fixture: opened({ data: Array.from({ length: 40 }, (_, at) => ({ value: `Place ${at}` })) }),
    assert: async (rendered) => {
      await shows(rendered);
      const height = () => rendered.at({ part: "columnScroll" }).offsetHeight;
      expect(height(), "by default").toBe(260);
      rendered.update({ maxDropdownHeight: 100 });
      expect(height(), "given").toBe(100);
    },
  }),
  holds({
    id: "Cascader.columns.scroll-area",
    says: "scrollAreaProps reach the scroll area of each column",
    about: "prop scrollAreaProps",
    fixture: opened({ defaultValue: tokyo, scrollAreaProps: { "data-given": "given" } }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(rendered.all({ part: "columnScroll" }).map((area) => area.dataset["given"])).toEqual([
        "given",
        "given",
        "given",
      ]);
    },
  }),
  holds({
    id: "Cascader.option.checked",
    says: "the chosen option alone is ticked, and withCheckIcon={false} takes the tick away",
    about: "prop withCheckIcon",
    fixture: opened({ defaultValue: tokyo }),
    assert: async (rendered) => {
      await shows(rendered);
      const ticked = () =>
        rendered
          .all({ part: "columnOptionCheck" })
          .map((tick) => tick.closest("[role=option]")?.textContent);
      expect(ticked(), "by default").toEqual(["Tokyo"]);
      rendered.update({ withCheckIcon: false });
      expect(ticked(), "without").toEqual([]);
    },
  }),
  holds({
    id: "Cascader.option.tick-side",
    says: "the tick is after the label, and before it with checkIconPosition left",
    about: "prop checkIconPosition",
    fixture: opened({ defaultValue: tokyo }),
    assert: async (rendered) => {
      await shows(rendered);
      const tick = () => rendered.at({ part: "columnOptionCheck" });
      expect(tick().previousElementSibling?.textContent, "right").toBe("Tokyo");
      rendered.update({ checkIconPosition: "left" });
      expect(tick().nextElementSibling?.textContent, "left").toBe("Tokyo");
    },
  }),
  holds({
    id: "Cascader.option.rendered",
    says: "renderOption is given the option and the place of its column, and takes the place of the label",
    about: "prop renderOption",
    fixture: opened({
      defaultValue: tokyo,
      renderOption: ({ value }: { readonly value: string }, level: number) => `${value} ${level}`,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(columnsOf(rendered)).toEqual([["asia 0", "moon 0"], ["jp 1", "kr 1"], ["tokyo 2"]]);
    },
  }),
];

const dropdownEntries: readonly Entry[] = [
  holds({
    id: "Cascader.dropdown.default",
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
    id: "Cascader.dropdown.close-told",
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
  holds({
    id: "Cascader.dropdown.combobox-props",
    says: "comboboxProps reach the Combobox",
    about: "prop comboboxProps",
    fixture: opened({ withColumns: false, comboboxProps: { dropdownPadding: 20 } }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(computed(rendered.at({ of: "ComboboxDropdown", part: "root" }), "padding-top")).toBe(
        "20px",
      );
    },
  }),
];

const sectionEntries: readonly Entry[] = [
  holds({
    id: "Cascader.section.chevron",
    says: "the right section holds the chevron, in chevronColor when given",
    about: "prop chevronColor",
    fixture: cascader({ chevronColor: "rgb(1, 2, 3)" }),
    assert: (rendered) => {
      const [chevron] = chevronOf(rendered);
      expect(chevron && computed(chevron, "stroke")).toBe("rgb(1, 2, 3)");
    },
  }),
  holds({
    id: "Cascader.section.replaced",
    says: "a rightSection takes the place of the chevron, and the clear button stays beside it",
    about: "prop rightSection",
    fixture: cascader({ rightSection: "R", clearable: true, defaultValue: tokyo }),
    assert: (rendered) => {
      expect(chevronOf(rendered), "the chevron").toEqual([]);
      expect(clearOf(rendered), "the clear button").toBeDefined();
      expect(rendered.at({ part: "section" }).textContent).toBe("R");
    },
  }),
  holds({
    id: "Cascader.section.clear",
    says: "clearable shows a clear button while there is a value that can change, which empties it",
    about: "prop clearable",
    fixture: cascader({ clearable: true, onChange: hears("change"), onClear: hears("clear") }),
    assert: async (rendered) => {
      expect(clearOf(rendered), "with no value").toBeUndefined();
      fieldOf(rendered).click();
      await shows(rendered);
      optionOf(rendered, "Moon").click();
      await soon(() => expect(clearOf(rendered), "with a value").toBeDefined());
      rendered.update({ readOnly: true });
      expect(clearOf(rendered), "readOnly").toBeUndefined();
      rendered.update({ readOnly: false });
      heard.length = 0;
      clearOf(rendered)?.click();
      expect(heard, "told").toEqual([["change", null, []], ["clear"]]);
      await soon(() => expect(clearOf(rendered), "once empty").toBeUndefined());
    },
  }),
  holds({
    id: "Cascader.section.clear-told",
    says: "onClear is called by the clear button alone, not by an option pressed again",
    about: "prop onClear",
    fixture: opened({ clearable: true, defaultValue: ["moon"], onClear: hears("clear") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionOf(rendered, "Moon").click();
      await soon(() => expect(fieldOf(rendered).value).toBe(""));
      expect(heard).toEqual([]);
    },
  }),
  holds({
    id: "Cascader.section.clear-props",
    says: "clearButtonProps reach the clear button",
    about: "prop clearButtonProps",
    fixture: cascader({
      clearable: true,
      defaultValue: tokyo,
      clearButtonProps: { "aria-label": "Clear the place" },
    }),
    assert: (rendered) => {
      expect(clearOf(rendered)?.getAttribute("aria-label")).toBe("Clear the place");
    },
  }),
  holds({
    id: "Cascader.section.mode",
    says: "clearSectionMode shows the clear button and the chevron, or the button alone, or the chevron alone",
    about: "prop clearSectionMode",
    fixture: cascader({ clearable: true, defaultValue: tokyo }),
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
    id: "Cascader.parts.columns",
    says: "each part of the columns, of the list of paths and of the message has the component's own stable class, and takes classes, styles and attributes",
    about: "every part",
    fixture: opened({
      defaultValue: tokyo,
      maxDisplayedLevels: 2,
      classes: { columnOption: "given" },
      styles: { column: { color: "rgb(1, 2, 3)" } },
      attributes: { columnsList: { "data-given": "given" } },
    }),
    assert: async (rendered) => {
      await shows(rendered);
      const withPart = (part: string) =>
        rendered.container.querySelectorAll(`.osechi-Cascader-${part}`).length;
      const count = (...parts: string[]) => parts.map(withPart);
      expect(count("dropdown", "columnsList", "columnsOverflow"), "around the columns").toEqual([
        1, 1, 1,
      ]);
      expect(count("column", "columnScroll", "columnOption", "columnOptionLabel")).toEqual([
        2, 2, 3, 3,
      ]);
      expect(count("columnOptionIcon", "columnOptionCheck"), "Japan's and Tokyo's").toEqual([1, 1]);
      expect(rendered.container.querySelectorAll(".given").length, "classes").toBe(3);
      expect(computed(rendered.at({ part: "column" }), "color"), "styles").toBe("rgb(1, 2, 3)");
      expect(rendered.at({ part: "columnsList" }).dataset["given"], "attributes").toBe("given");
      rendered.update({ withColumns: false });
      await soon(() =>
        expect(count("options", "option", "flatOption"), "the list of paths").toEqual([1, 3, 3]),
      );
      rendered.update({ data: [], nothingFoundMessage: "Nothing" });
      await soon(() => expect(count("empty"), "the message of the list").toEqual([1]));
      rendered.update({ withColumns: true });
      await soon(() => expect(count("columnEmpty"), "the message of a column").toEqual([1]));
    },
  }),
  holds({
    id: "Cascader.aria.axe",
    says: "axe finds nothing on open columns with a label and a chosen option, and each column has a name",
    about: "prop label",
    fixture: opened({ "aria-label": undefined, label: "Place", defaultValue: tokyo }),
    assert: async (rendered) => {
      await shows(rendered);
      const [first, ...others] = [
        ...rendered.container.querySelectorAll<HTMLElement>("[role=listbox]"),
      ];
      expect(first?.getAttribute("aria-labelledby"), "the first").toBe(
        rendered.at({ part: "label" }).id,
      );
      expect(others.map((list) => list.getAttribute("aria-label"))).toEqual(["Asia", "Japan"]);
      key(fieldOf(rendered), "ArrowDown");
      expect(await rendered.axe()).toEqual([]);
      expect(optionAt(rendered, 0).getAttribute("role")).toBe("option");
    },
  }),
];

export const cascaderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...valueEntries,
    ...searchEntries,
    ...columnEntries,
    ...dropdownEntries,
    ...sectionEntries,
    ...partEntries,
    ...openingEntries("Cascader", (area) => `Cascader.${area}`),
    ...entriesOverInputBase("Cascader", (area) => `Cascader.${area}`, {
      size: "sm",
      rightSectionPointerEvents: "none",
    }),
    ...fieldEntries("Cascader", (area) => `Cascader.${area}`, "input", reference.parts),
  ],
};
