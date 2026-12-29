import { expect } from "vite-plus/test";
import { comboboxPopover, openComboboxPopover } from "#/spec/combobox-popover-reference.ts";
import {
  dropdownOf,
  isShown,
  key,
  listOf,
  marked,
  optionAt,
  optionsOf,
  shows,
  soon,
  targetOf,
} from "#/spec/combobox-reference.ts";
import { computed } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference, Rendered } from "#/spec/format.ts";

const reference = {
  props: [
    "multiple",
    "value",
    "defaultValue",
    "onChange",
    "data",
    "onOptionSubmit",
    "comboboxProps",
    "searchable",
    "searchValue",
    "defaultSearchValue",
    "onSearchChange",
    "filter",
    "limit",
    "nothingFoundMessage",
    "allowDeselect",
    "withCheckIcon",
    "checkIconPosition",
    "withAlignedLabels",
    "renderOption",
    "dropdownOpened",
    "defaultDropdownOpened",
    "onDropdownOpen",
    "onDropdownClose",
    "selectFirstOptionOnDropdownOpen",
    "withScrollArea",
    "maxDropdownHeight",
    "scrollAreaProps",
    "scrollBehavior",
    "name",
    "form",
    "hiddenInputValuesDivider",
    "hiddenInputProps",
    "aria-label",
    "children",
  ],
  parts: ["dropdown", "options", "option", "search", "empty", "group", "groupLabel"],
  variables: [],
  exports: ["ComboboxPopoverTarget"],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const heard: unknown[] = [];

const hears =
  (what: string) =>
  (...told: readonly unknown[]) =>
    void heard.push([what, ...told]);

const labelsOf = (rendered: Pick<Rendered, "all">) =>
  optionsOf(rendered).map((option) => option.textContent);

const chosenOf = (rendered: Pick<Rendered, "all">) =>
  optionsOf(rendered)
    .filter((option) => option.getAttribute("aria-selected") === "true")
    .map((option) => option.textContent);

const sentBy = ({ container }: Pick<Rendered, "container">) =>
  container.querySelector<HTMLInputElement>('input[type="hidden"]');

const searchOf = ({ at }: Pick<Rendered, "at">) =>
  at({ of: "ComboboxSearch", part: "input" }) as HTMLInputElement;

function searchFor(rendered: Pick<Rendered, "at">, text: string): void {
  const field = searchOf(rendered);
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
}

const valueEntries: readonly Entry[] = [
  holds({
    id: "ComboboxPopover.value.held",
    says: "while value is given, the app keeps it and onChange asks for each change",
    about: "prop value",
    fixture: openComboboxPopover({ value: "Tokyo", onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      expect(chosenOf(rendered), "given").toEqual(["Tokyo"]);
      optionAt(rendered, 1).click();
      expect(heard, "asked").toEqual([["change", "Osaka"]]);
      await soon(() => expect(chosenOf(rendered), "kept").toEqual(["Tokyo"]));
      rendered.update({ value: "Osaka" });
      await soon(() => expect(chosenOf(rendered), "taken").toEqual(["Osaka"]));
    },
  }),
  holds({
    id: "ComboboxPopover.value.default",
    says: "defaultValue is chosen at first, and a press on another option chooses that and closes the dropdown",
    about: "prop defaultValue",
    fixture: openComboboxPopover({ defaultValue: "Kyoto" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(chosenOf(rendered), "at first").toEqual(["Kyoto"]);
      optionAt(rendered, 0).click();
      await shows(rendered, false);
      expect(chosenOf(rendered), "then").toEqual(["Tokyo"]);
    },
  }),
  holds({
    id: "ComboboxPopover.value.told",
    says: "onOptionSubmit hears the value of the option, then onChange the new value",
    about: "prop onOptionSubmit",
    fixture: openComboboxPopover({
      data: [{ value: 1, label: "One" }],
      onChange: hears("change"),
      onOptionSubmit: hears("submit"),
    }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).click();
      expect(heard).toEqual([
        ["submit", 1],
        ["change", 1],
      ]);
    },
  }),
  holds({
    id: "ComboboxPopover.value.multiple",
    says: "with multiple the dropdown stays open, and each press adds an option to the list or takes it away",
    about: "prop multiple",
    fixture: openComboboxPopover({ multiple: true, onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      expect(listOf(rendered).getAttribute("aria-multiselectable")).toBe("true");
      optionAt(rendered, 1).click();
      optionAt(rendered, 0).click();
      await soon(() => expect(chosenOf(rendered)).toEqual(["Tokyo", "Osaka"]));
      optionAt(rendered, 1).click();
      await soon(() => expect(chosenOf(rendered)).toEqual(["Tokyo"]));
      expect(heard).toEqual([
        ["change", ["Osaka"]],
        ["change", ["Osaka", "Tokyo"]],
        ["change", ["Tokyo"]],
      ]);
      expect(isShown(rendered), "still open").toBe(true);
    },
  }),
  holds({
    id: "ComboboxPopover.value.change",
    says: "onChange hears null when the chosen option is chosen again",
    about: "prop onChange",
    fixture: openComboboxPopover({ defaultValue: "Tokyo", onChange: hears("change") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).click();
      expect(heard).toEqual([["change", null]]);
    },
  }),
  holds({
    id: "ComboboxPopover.value.deselect",
    says: "with allowDeselect={false} the chosen option stays chosen",
    about: "prop allowDeselect",
    fixture: openComboboxPopover({
      allowDeselect: false,
      defaultValue: "Tokyo",
      onChange: hears("change"),
    }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      optionAt(rendered, 0).click();
      await shows(rendered, false);
      expect(heard, "told").toEqual([]);
      expect(chosenOf(rendered), "chosen").toEqual(["Tokyo"]);
    },
  }),
  holds({
    id: "ComboboxPopover.form.name",
    says: "a hidden input with the name holds the value, and nothing while none is chosen",
    about: "prop name",
    fixture: comboboxPopover({ name: "city", defaultValue: "Osaka" }),
    assert: (rendered) => {
      expect(sentBy(rendered)?.name, "the name").toBe("city");
      expect(sentBy(rendered)?.value, "the value").toBe("Osaka");
    },
  }),
  holds({
    id: "ComboboxPopover.form.owner",
    says: "form names the form that sends the value",
    about: "prop form",
    fixture: comboboxPopover({ name: "city", form: "elsewhere" }),
    assert: (rendered) => {
      expect(sentBy(rendered)?.getAttribute("form")).toBe("elsewhere");
    },
  }),
  holds({
    id: "ComboboxPopover.form.divider",
    says: "the values of multiple are sent joined by a comma, or by hiddenInputValuesDivider",
    about: "prop hiddenInputValuesDivider",
    fixture: comboboxPopover({ multiple: true, defaultValue: ["Tokyo", "Osaka"] }),
    assert: (rendered) => {
      expect(sentBy(rendered)?.value, "by default").toBe("Tokyo,Osaka");
      rendered.update({ hiddenInputValuesDivider: "|" });
      expect(sentBy(rendered)?.value, "given").toBe("Tokyo|Osaka");
    },
  }),
  holds({
    id: "ComboboxPopover.form.props",
    says: "hiddenInputProps reach the hidden input",
    about: "prop hiddenInputProps",
    fixture: comboboxPopover({ hiddenInputProps: { "data-given": "given" } }),
    assert: (rendered) => {
      expect(sentBy(rendered)?.dataset["given"]).toBe("given");
    },
  }),
];

const searchEntries: readonly Entry[] = [
  holds({
    id: "ComboboxPopover.search.field",
    says: "searchable puts a field over the options that takes the focus as the dropdown opens",
    about: "prop searchable",
    fixture: comboboxPopover(),
    assert: async (rendered) => {
      const fields = () => rendered.all({ of: "ComboboxSearch", part: "input" });
      expect(fields(), "without").toHaveLength(0);
      rendered.update({ searchable: true });
      targetOf(rendered).click();
      await shows(rendered);
      await soon(() => expect(document.activeElement).toBe(searchOf(rendered)));
      expect(
        searchOf(rendered).compareDocumentPosition(listOf(rendered)) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        "over the options",
      ).not.toBe(0);
    },
  }),
  holds({
    id: "ComboboxPopover.search.held",
    says: "while searchValue is given, the app keeps the text",
    about: "prop searchValue",
    fixture: openComboboxPopover({ searchable: true, searchValue: "os" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered), "given").toEqual(["Osaka"]);
      searchFor(rendered, "k");
      await soon(() => expect(searchOf(rendered).value, "kept").toBe("os"));
      rendered.update({ searchValue: "kyo" });
      await soon(() => expect(labelsOf(rendered), "another").toEqual(["Tokyo", "Kyoto"]));
    },
  }),
  holds({
    id: "ComboboxPopover.search.default",
    says: "defaultSearchValue is in the search field at first, and a choice empties it",
    about: "prop defaultSearchValue",
    fixture: openComboboxPopover({ searchable: true, defaultSearchValue: "os" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(searchOf(rendered).value, "at first").toBe("os");
      optionAt(rendered, 0).click();
      await soon(() => expect(searchOf(rendered).value, "after a choice").toBe(""));
    },
  }),
  holds({
    id: "ComboboxPopover.search.told",
    says: "onSearchChange hears the text that is typed, and an empty one after a choice",
    about: "prop onSearchChange",
    fixture: openComboboxPopover({ searchable: true, onSearchChange: hears("search") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      searchFor(rendered, "os");
      await soon(() => expect(labelsOf(rendered)).toEqual(["Osaka"]));
      optionAt(rendered, 0).click();
      expect(heard).toEqual([
        ["search", "os"],
        ["search", ""],
      ]);
    },
  }),
  holds({
    id: "ComboboxPopover.search.filter",
    says: "filter is given the options, the text and the limit, and gives the options to show",
    about: "prop filter",
    fixture: openComboboxPopover({
      searchable: true,
      defaultSearchValue: "x",
      limit: 2,
      filter: (input: { readonly options: readonly unknown[] }) => {
        heard.push(input);
        return input.options.toReversed();
      },
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(heard.at(-1), "the input").toEqual({
        options: ["Tokyo", "Osaka", "Kyoto"].map((city) => ({ value: city, label: city })),
        search: "x",
        limit: 2,
      });
      expect(labelsOf(rendered), "its options").toEqual(["Kyoto", "Osaka", "Tokyo"]);
    },
  }),
  holds({
    id: "ComboboxPopover.search.nothing",
    says: "nothingFoundMessage takes the place of the options while there is none",
    about: "prop nothingFoundMessage",
    fixture: openComboboxPopover({ data: [], nothingFoundMessage: "Nothing" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(rendered.at({ of: "ComboboxEmpty", part: "root" }).textContent).toBe("Nothing");
      rendered.update({ data: ["Tokyo"] });
      expect(labelsOf(rendered)).toEqual(["Tokyo"]);
      expect(rendered.all({ of: "ComboboxEmpty", part: "root" })).toHaveLength(0);
    },
  }),
  holds({
    id: "ComboboxPopover.search.empty",
    says: "with no option and no message a dropdown without a search field is not shown, and one with it is",
    about: "part empty",
    fixture: openComboboxPopover({ data: [] }),
    assert: async (rendered) => {
      expect(isShown(rendered), "without").toBe(false);
      rendered.update({ searchable: true });
      await shows(rendered);
    },
  }),
];

const optionEntries: readonly Entry[] = [
  holds({
    id: "ComboboxPopover.data.shapes",
    says: "data takes values, items with a label and groups, in order",
    about: "prop data",
    fixture: openComboboxPopover({
      data: [
        "Tokyo",
        7,
        { group: "Kansai", items: ["Osaka", { value: "kyo", label: "Kyoto", disabled: true }] },
      ],
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered), "the labels").toEqual(["Tokyo", "7", "Osaka", "Kyoto"]);
      expect(optionAt(rendered, 3).getAttribute("aria-disabled"), "disabled").toBe("true");
      const [group] = rendered.all({ of: "ComboboxGroup", part: "root" });
      expect(group?.textContent, "the group").toBe("KansaiOsakaKyoto");
    },
  }),
  holds({
    id: "ComboboxPopover.data.limit",
    says: "with searchable limit is the most options shown, and without it all are",
    about: "prop limit",
    fixture: openComboboxPopover({ searchable: true, limit: 2 }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered), "with").toEqual(["Tokyo", "Osaka"]);
      rendered.update({ searchable: false });
      expect(labelsOf(rendered), "without").toEqual(["Tokyo", "Osaka", "Kyoto"]);
    },
  }),
  holds({
    id: "ComboboxPopover.option.tick",
    says: "the chosen option has a tick, but not with withCheckIcon={false}",
    about: "prop withCheckIcon",
    fixture: openComboboxPopover({ defaultValue: "Tokyo" }),
    assert: async (rendered) => {
      await shows(rendered);
      const ticks = () => optionsOf(rendered).map((option) => option.querySelector("svg") !== null);
      expect(ticks(), "with").toEqual([true, false, false]);
      rendered.update({ withCheckIcon: false });
      expect(ticks(), "without").toEqual([false, false, false]);
    },
  }),
  holds({
    id: "ComboboxPopover.option.tick-side",
    says: "checkIconPosition is the side of the label the tick is on",
    about: "prop checkIconPosition",
    fixture: openComboboxPopover({ defaultValue: "Tokyo" }),
    assert: async (rendered) => {
      await shows(rendered);
      const tick = () => optionAt(rendered, 0).querySelector("svg");
      expect(tick()?.nextElementSibling?.textContent, "left").toBe("Tokyo");
      rendered.update({ checkIconPosition: "right" });
      expect(tick()?.previousElementSibling?.textContent, "right").toBe("Tokyo");
    },
  }),
  holds({
    id: "ComboboxPopover.option.aligned",
    says: "withAlignedLabels keeps the room of the tick on every option",
    about: "prop withAlignedLabels",
    fixture: openComboboxPopover({ defaultValue: "Tokyo" }),
    assert: async (rendered) => {
      await shows(rendered);
      const starts = () =>
        new Set(
          optionsOf(rendered).map((option) => {
            const range = document.createRange();
            range.selectNodeContents(option.lastElementChild ?? option);
            return Math.round(range.getBoundingClientRect().left);
          }),
        ).size;
      expect(starts(), "without").toBe(2);
      rendered.update({ withAlignedLabels: true });
      expect(starts(), "with").toBe(1);
    },
  }),
  holds({
    id: "ComboboxPopover.option.rendered",
    says: "renderOption takes the place of the label and the tick, and is told whether the option is chosen",
    about: "prop renderOption",
    fixture: openComboboxPopover({
      defaultValue: "Tokyo",
      renderOption: ({ option, checked }: { option: { label: string }; checked: boolean }) =>
        `${option.label}${checked ? "!" : ""}`,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(labelsOf(rendered)).toEqual(["Tokyo!", "Osaka", "Kyoto"]);
      expect(optionAt(rendered, 0).querySelector("svg")).toBeNull();
    },
  }),
];

const dropdownEntries: readonly Entry[] = [
  holds({
    id: "ComboboxPopover.dropdown.press",
    says: "a press on the target opens the dropdown and onDropdownOpen hears what opened it",
    about: "prop onDropdownOpen",
    fixture: comboboxPopover({ onDropdownOpen: hears("open") }),
    assert: async (rendered) => {
      heard.length = 0;
      targetOf(rendered).click();
      await shows(rendered);
      expect(heard).toEqual([["open", "mouse"]]);
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.close",
    says: "the next press on the target closes it and onDropdownClose hears what closed it",
    about: "prop onDropdownClose",
    fixture: openComboboxPopover({ onDropdownClose: hears("close") }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      targetOf(rendered).click();
      await shows(rendered, false);
      expect(heard).toEqual([["close", "mouse"]]);
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.default",
    says: "defaultDropdownOpened starts it open",
    about: "prop defaultDropdownOpened",
    fixture: openComboboxPopover(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(targetOf(rendered).getAttribute("aria-expanded")).toBe("true");
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.held",
    says: "dropdownOpened holds the dropdown open and shut",
    about: "prop dropdownOpened",
    fixture: comboboxPopover({ dropdownOpened: true }),
    assert: async (rendered) => {
      await shows(rendered);
      targetOf(rendered).click();
      expect(isShown(rendered), "still open").toBe(true);
      rendered.update({ dropdownOpened: false });
      await shows(rendered, false);
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.first-option",
    says: "selectFirstOptionOnDropdownOpen selects the first option as the dropdown opens",
    about: "prop selectFirstOptionOnDropdownOpen",
    fixture: comboboxPopover({ selectFirstOptionOnDropdownOpen: true }),
    assert: async (rendered) => {
      targetOf(rendered).click();
      await soon(() => expect(marked(rendered)).toEqual([0]));
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.combobox-props",
    says: "comboboxProps reach the Combobox, and its onOptionSubmit runs beside the component's own",
    about: "prop comboboxProps",
    fixture: openComboboxPopover({
      comboboxProps: { dropdownPadding: 20, onOptionSubmit: hears("submit") },
    }),
    assert: async (rendered) => {
      heard.length = 0;
      await shows(rendered);
      expect(computed(dropdownOf(rendered), "padding-top"), "dropdownPadding").toBe("20px");
      optionAt(rendered, 0).click();
      expect(heard.length, "onOptionSubmit").toBe(1);
      await soon(() => expect(chosenOf(rendered), "the choice").toEqual(["Tokyo"]));
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.scroll-area",
    says: "scrollAreaProps reach the ScrollArea around the options",
    about: "prop scrollAreaProps",
    fixture: openComboboxPopover({ scrollAreaProps: { "data-given": "given" } }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(dropdownOf(rendered).querySelectorAll('[data-given="given"]')).toHaveLength(1);
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.scroll-area-off",
    says: "withScrollArea={false} puts the list in the dropdown itself",
    about: "prop withScrollArea",
    fixture: openComboboxPopover({ withScrollArea: false }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(listOf(rendered).parentElement).toBe(dropdownOf(rendered));
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.height",
    says: "the options are 220px high at most, or maxDropdownHeight",
    about: "prop maxDropdownHeight",
    fixture: openComboboxPopover({ data: Array.from({ length: 40 }, (_, at) => `City ${at}`) }),
    assert: async (rendered) => {
      await shows(rendered);
      const height = () =>
        listOf(rendered).closest<HTMLElement>("[data-scrollarea-viewport]")?.offsetHeight;
      expect(height(), "by default").toBe(220);
      rendered.update({ maxDropdownHeight: 100 });
      expect(height(), "given").toBe(100);
    },
  }),
  holds({
    id: "ComboboxPopover.dropdown.scroll-behaviour",
    says: "scrollBehavior is how the option the keys select comes into view",
    about: "prop scrollBehavior",
    fixture: openComboboxPopover({ scrollBehavior: "smooth" }),
    assert: async (rendered) => {
      await shows(rendered);
      const asked: unknown[] = [];
      for (const option of optionsOf(rendered)) option.scrollIntoView = (how) => asked.push(how);
      key(targetOf(rendered), "ArrowDown");
      expect(asked).toEqual([{ block: "nearest", behavior: "smooth" }]);
    },
  }),
];

const targetEntries: readonly Entry[] = [
  holds({
    id: "ComboboxPopover.target.props",
    says: "ComboboxPopover.Target puts its props on the button, and its onClick runs beside the opening",
    about: "export ComboboxPopoverTarget",
    fixture: comboboxPopover({}, { ofTarget: { "data-given": "given", onClick: hears("click") } }),
    assert: async (rendered) => {
      heard.length = 0;
      expect(targetOf(rendered).dataset["given"], "an attribute").toBe("given");
      targetOf(rendered).click();
      expect(heard, "onClick").toHaveLength(1);
      await shows(rendered);
    },
  }),
  holds({
    id: "ComboboxPopover.target.aria",
    says: "the target is a combobox named by its own text, which names the list too",
    about: "prop children",
    fixture: openComboboxPopover(),
    assert: async (rendered) => {
      await shows(rendered);
      const target = targetOf(rendered);
      expect(
        ["role", "aria-haspopup", "aria-expanded"].map((name) => target.getAttribute(name)),
      ).toEqual(["combobox", "listbox", "true"]);
      expect(target.getAttribute("aria-labelledby"), "the target").toBe(target.id);
      expect(listOf(rendered).getAttribute("aria-labelledby"), "the list").toBe(target.id);
    },
  }),
  holds({
    id: "ComboboxPopover.target.label",
    says: "an aria-label names the target and the list in place of the text",
    about: "prop aria-label",
    fixture: openComboboxPopover({ "aria-label": "City" }),
    assert: async (rendered) => {
      await shows(rendered);
      for (const element of [targetOf(rendered), listOf(rendered)]) {
        expect(element.getAttribute("aria-label")).toBe("City");
        expect(element.hasAttribute("aria-labelledby")).toBe(false);
      }
      expect(await rendered.axe(), "axe").toEqual([]);
    },
  }),
  holds({
    id: "ComboboxPopover.parts.dropdown",
    says: "classes, styles and attributes reach the dropdown and what is in it, each with the component's own stable class",
    about: "part dropdown",
    fixture: openComboboxPopover({
      searchable: true,
      data: ["Tokyo", { group: "Kansai", items: ["Osaka"] }],
      classes: { option: "given" },
      styles: { dropdown: { "border-radius": "3px" } },
      attributes: { options: { "data-given": "given" } },
    }),
    assert: async (rendered) => {
      await shows(rendered);
      const has = (element: Element | undefined | null, part: string) =>
        element?.classList.contains(`osechi-ComboboxPopover-${part}`);
      expect(has(dropdownOf(rendered), "dropdown"), "dropdown").toBe(true);
      expect(has(listOf(rendered), "options"), "options").toBe(true);
      expect(has(optionAt(rendered, 0), "option"), "option").toBe(true);
      expect(has(rendered.all({ of: "ComboboxGroup", part: "root" })[0], "group")).toBe(true);
      expect(
        dropdownOf(rendered).querySelectorAll(".osechi-ComboboxPopover-search").length,
        "search",
      ).toBe(1);
      expect(optionAt(rendered, 0).classList.contains("given"), "classes").toBe(true);
      expect(computed(dropdownOf(rendered), "border-top-left-radius"), "styles").toBe("3px");
      expect(listOf(rendered).dataset["given"], "attributes").toBe("given");
    },
  }),
];

export const comboboxPopoverSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...valueEntries,
    ...searchEntries,
    ...optionEntries,
    ...dropdownEntries,
    ...targetEntries,
  ],
};
