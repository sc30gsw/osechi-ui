import { expect } from "vite-plus/test";
import {
  pickButton,
  combobox,
  type ComboboxEntry,
  dropdownOf,
  fruit,
  heldOpen,
  holds,
  isShown,
  key,
  listOf,
  marked,
  once,
  option,
  optionAt,
  optionsOf,
  page,
  search,
  shows,
  soon,
  withStore,
} from "#/spec/combobox-reference.ts";
import { computed, painted, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  Address,
  ComponentName,
  ContractId,
  Fixture,
  Props,
  Rendered,
} from "#/spec/format.ts";

const heard: unknown[] = [];

const says = (what: string) => () => void heard.push(what);

const fresh = (entry: Omit<ComboboxEntry, "status">): ComboboxEntry =>
  holds({
    ...entry,
    assert: async (rendered) => {
      heard.length = 0;
      await entry.assert(rendered);
    },
  });

const root = (of: ComponentName): Address => ({ of, part: "root" });

const searched = (props: Props = {}, ofCombobox: Props = {}): Fixture =>
  combobox({ store: heldOpen, ...ofCombobox }, { target: pickButton(), before: [search(props)] });

function pointerDown(on: Element): Event {
  const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
  on.dispatchEvent(event);
  return event;
}

function keepsTheFocus(
  name: ComponentName,
  id: ContractId,
  shown: (props: Props) => Fixture,
): ComboboxEntry {
  return fresh({
    id,
    says: `a pointer that goes down in ${name} leaves the focus in the field, and its own onMouseDown is called`,
    about: `export ${name as "ComboboxOptions"}`,
    fixture: shown({ onMouseDown: says("own") }),
    assert: ({ at }) => {
      expect(pointerDown(at(root(name))).defaultPrevented, "the focus stays").toBe(true);
      expect(heard).toEqual(["own"]);
    },
  });
}

const inTheDropdown = (name: "ComboboxHeader" | "ComboboxFooter") => (props: Props) =>
  unbuilt("Combobox", { store: heldOpen, withinPortal: false }, [
    unbuilt("ComboboxTarget", {}, [pickButton()]),
    unbuilt("ComboboxDropdown", {}, [unbuilt(name, props, "Text")]),
  ]);

const grouped = (props: Props, options = [option("Lemon")]): Fixture =>
  combobox({ store: heldOpen }, { options: [unbuilt("ComboboxGroup", props, options)] });

const oneOption = (props: Props, ofCombobox: Props = {}) =>
  combobox({ store: heldOpen, ...ofCombobox }, { options: [option("Apple", props)] });

const clear = (props: Props = {}) =>
  unbuilt("ComboboxClearButton", { "aria-label": "Clear", onClear: says("clear"), ...props });

const hiddenInput = (props: Props) =>
  unbuilt("Box", { component: "form" }, [unbuilt("ComboboxHiddenInput", props)]);

const inputIn = ({ root: form }: Rendered): HTMLInputElement => {
  const input = form.querySelector("input");
  if (input === null) throw new Error("There is no hidden input.");
  return input;
};

const chevron = (props: Props = {}) => unbuilt("ComboboxChevron", props);

const chevronLengths = {
  xs: "14px",
  sm: "18px",
  md: "20px",
  lg: "24px",
  xl: "28px",
  "33px": "33px",
} as const;

const inOptions: readonly ComboboxEntry[] = [
  holds({
    id: "Combobox.options.listbox",
    says: "Combobox.Options is a listbox with an id of its own, or the one it is given, which is the store's listId",
    about: "export ComboboxOptions",
    fixture: page,
    assert: async (rendered) => {
      const shown = withStore(rendered);
      expect(listOf(shown).getAttribute("role")).toBe("listbox");
      expect(listOf(shown).id).not.toBe("");
      await soon(() => expect(shown.store.listId()).toBe(listOf(shown).id));
      shown.shown.unmount();
      const given = withStore(rendered, {}, (store) =>
        combobox({ store }, { ofOptions: { id: "fruit" } }),
      );
      expect(listOf(given).id).toBe("fruit");
      await soon(() => expect(given.store.listId()).toBe("fruit"));
    },
  }),
  holds({
    id: "Combobox.options.labelled-by",
    says: "labelledBy is the list's aria-labelledby",
    about: "export ComboboxOptions",
    fixture: combobox({}, { ofOptions: { labelledBy: "heading" } }),
    assert: (rendered) => {
      expect(listOf(rendered).getAttribute("aria-labelledby")).toBe("heading");
    },
  }),
  holds({
    id: "Combobox.options.tabindex",
    says: "the list has tabindex -1, or the one it is given",
    about: "export ComboboxOptions",
    fixture: page,
    assert: (rendered) => {
      for (const [ofOptions, is] of [
        [{}, "-1"],
        [{ tabindex: 0 }, "0"],
      ] as const) {
        const shown = rendered.beside(combobox({}, { ofOptions }));
        expect(listOf(rendered).getAttribute("tabindex")).toBe(is);
        shown.unmount();
      }
    },
  }),
  keepsTheFocus("ComboboxOptions", "Combobox.options.mouse-down", (ofOptions) =>
    combobox({ store: heldOpen }, { ofOptions }),
  ),
  holds({
    id: "Combobox.option.role",
    says: "Combobox.Option has the role option, data-combobox-option and an id of its own or the one it is given",
    about: "export ComboboxOption",
    fixture: combobox({}, { options: [option("Apple"), option("Banana", { id: "banana" })] }),
    assert: (rendered) => {
      const [apple, banana] = [optionAt(rendered, 0), optionAt(rendered, 1)];
      expect(apple.getAttribute("role")).toBe("option");
      expect(apple.hasAttribute("data-combobox-option")).toBe(true);
      expect(apple.id).not.toBe("");
      expect(banana.id).toBe("banana");
    },
  }),
  holds({
    id: "Combobox.option.marks",
    says: "active, selected and disabled are data-combobox-active, data-combobox-selected and data-combobox-disabled",
    about: "export ComboboxOption",
    fixture: oneOption({ active: true, selected: true, disabled: true }),
    assert: (rendered) => {
      const read = () =>
        ["active", "selected", "disabled"].map((mark) =>
          optionAt(rendered, 0).hasAttribute(`data-combobox-${mark}`),
        );
      expect(read(), "true").toEqual([true, true, true]);
      rendered.update({ active: false, selected: false, disabled: false }, 5);
      expect(read(), "false").toEqual([false, false, false]);
    },
  }),
  holds({
    id: "Combobox.option.aria-disabled",
    says: "a disabled option has aria-disabled, and one that is given wins",
    about: "export ComboboxOption",
    fixture: oneOption({ disabled: true }),
    assert: (rendered) => {
      const read = () => optionAt(rendered, 0).getAttribute("aria-disabled");
      expect(read()).toBe("true");
      rendered.update({ "aria-disabled": "false" }, 5);
      expect(read(), "given").toBe("false");
    },
  }),
  holds({
    id: "Combobox.option.aria-selected",
    says: "an option has aria-selected true or false by its active, and none without it; one that is given wins",
    about: "export ComboboxOption",
    fixture: combobox(
      {},
      {
        options: [
          option("Apple", { active: true }),
          option("Banana", { active: false }),
          option("Cherry"),
          option("Date", { active: true, "aria-selected": "false" }),
        ],
      },
    ),
    assert: (rendered) => {
      const read = optionsOf(rendered).map((each) => each.getAttribute("aria-selected"));
      expect(read).toEqual(["true", "false", null, "false"]);
    },
  }),
  fresh({
    id: "Combobox.option.value",
    says: "a press on an option calls onOptionSubmit with its value, text, a number or a boolean, and its props, then its onClick",
    about: "prop onOptionSubmit",
    fixture: oneOption(
      { onClick: says("click"), "data-given": "yes" },
      {
        onOptionSubmit: (value: unknown, props: Record<string, unknown>) =>
          void heard.push(value, props["data-given"]),
      },
    ),
    assert: (rendered) => {
      optionAt(rendered, 0).click();
      for (const value of [7, 0, true, false]) {
        rendered.update({ value }, 5);
        optionAt(rendered, 0).click();
      }
      expect(heard).toEqual(
        ["Apple", 7, 0, true, false].flatMap((value) => [value, "yes", "click"]),
      );
    },
  }),
  fresh({
    id: "Combobox.option.disabled-press",
    says: "a press on a disabled option calls neither onOptionSubmit nor its onClick, and its default is prevented",
    about: "export ComboboxOption",
    fixture: oneOption(
      { disabled: true, onClick: says("click") },
      { onOptionSubmit: says("submit") },
    ),
    assert: (rendered) => {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true });
      optionAt(rendered, 0).dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(heard).toEqual([]);
    },
  }),
  keepsTheFocus("ComboboxOption", "Combobox.option.mouse-down", (props) => oneOption(props)),
  fresh({
    id: "Combobox.option.hover-reset",
    says: "a pointer over an option leaves the selection of the keys, and with resetSelectionOnOptionHover resets it; the option's onMouseOver is called",
    about: "prop resetSelectionOnOptionHover",
    fixture: page,
    assert: (rendered) => {
      for (const resets of [undefined, true]) {
        const shown = withStore(rendered, {}, (store) =>
          combobox(
            { store, resetSelectionOnOptionHover: resets },
            { options: [option("Apple"), option("Banana", { onMouseOver: says("over") })] },
          ),
        );
        shown.store.selectOption(0);
        optionAt(shown, 1).dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
        expect(marked(shown), String(resets)).toEqual(resets === true ? [] : [0]);
        shown.shown.unmount();
      }
      expect(heard).toEqual(["over", "over"]);
    },
  }),
];

const inSearch: readonly ComboboxEntry[] = [
  holds({
    id: "Combobox.search.field-props",
    says: "Combobox.Search gives its Input the props of one: a section, a radius, an error and disabled",
    about: "export ComboboxSearch",
    fixture: searched({ leftSection: "L", radius: 3, error: true, disabled: true }),
    assert: ({ at }) => {
      const input = at({ of: "ComboboxSearch", part: "input" });
      expect(at({ of: "ComboboxSearch", part: "section" }).textContent).toBe("L");
      expect(computed(input, "border-top-left-radius")).toBe("3px");
      expect(at(root("ComboboxSearch")).hasAttribute("data-error")).toBe(true);
      expect(input.hasAttribute("disabled")).toBe(true);
    },
  }),
  holds({
    id: "Combobox.search.size",
    says: "Combobox.Search has the size of its Combobox, or its own",
    about: "export ComboboxSearch",
    fixture: searched({}, { size: "lg" }),
    assert: ({ at, update }) => {
      const read = () => at(root("ComboboxSearch")).dataset.size;
      expect(read(), "the Combobox's").toBe("lg");
      update({ size: "xs" }, 4);
      expect(read(), "its own").toBe("xs");
    },
  }),
  fresh({
    id: "Combobox.search.keys",
    says: "the arrow keys and Enter in Combobox.Search select and submit, and with withKeyboardNavigation false do nothing",
    about: "export ComboboxSearch",
    fixture: page,
    assert: (rendered) => {
      for (const works of [undefined, false]) {
        const shown = withStore(rendered, { defaultOpened: true }, (store) =>
          combobox(
            { store, onOptionSubmit: (value: unknown) => void heard.push(value) },
            { target: pickButton(), before: [search({ withKeyboardNavigation: works })] },
          ),
        );
        const input = shown.at({ of: "ComboboxSearch", part: "input" });
        key(input, "ArrowDown");
        key(input, "ArrowDown");
        key(input, "Enter");
        expect(marked(shown), String(works)).toEqual(works === false ? [] : [1]);
        shown.shown.unmount();
      }
      expect(heard).toEqual(["Banana"]);
    },
  }),
  holds({
    id: "Combobox.search.aria",
    says: "Combobox.Search has aria-haspopup and names the selected option, with withAriaAttributes false has neither, and the browser's completion is off in both",
    about: "export ComboboxSearch",
    fixture: page,
    assert: async (rendered) => {
      for (const said of [undefined, false]) {
        const shown = withStore(rendered, { defaultOpened: true }, (store) =>
          combobox(
            { store },
            { target: pickButton(), before: [search({ withAriaAttributes: said })] },
          ),
        );
        const input = shown.at({ of: "ComboboxSearch", part: "input" });
        key(input, "ArrowDown");
        await once();
        expect(
          ["aria-haspopup", "aria-activedescendant", "autocomplete"].map((name) =>
            input.getAttribute(name),
          ),
          String(said),
        ).toEqual(said === false ? [null, null, "off"] : ["listbox", optionAt(shown, 0).id, "off"]);
        shown.shown.unmount();
      }
    },
  }),
  holds({
    id: "Combobox.search.store-ref",
    says: "focusSearchInput of the store focuses the field of Combobox.Search",
    about: "export ComboboxSearch",
    fixture: page,
    assert: async (rendered) => {
      const shown = withStore(rendered, { defaultOpened: true }, (store) =>
        combobox({ store }, { target: pickButton(), before: [search()] }),
      );
      await shows(shown);
      shown.store.focusSearchInput();
      await soon(() =>
        expect(document.activeElement).toBe(shown.at({ of: "ComboboxSearch", part: "input" })),
      );
    },
  }),
];

const inGroup: readonly ComboboxEntry[] = [
  holds({
    id: "Combobox.empty.no-option",
    says: "Combobox.Empty is no option: the arrow keys select nothing in a list that holds it alone",
    about: "export ComboboxEmpty",
    fixture: page,
    assert: (rendered) => {
      const shown = withStore(rendered, { defaultOpened: true }, (store) =>
        combobox({ store }, { options: [unbuilt("ComboboxEmpty", {}, "Nothing found")] }),
      );
      expect(shown.store.selectNextOption()).toBe(null);
      expect(shown.store.getSelectedOptionIndex()).toBe(-1);
    },
  }),
  holds({
    id: "Combobox.group.label",
    says: "Combobox.Group with a label is a group that the label's element names and comes first in",
    about: "part groupLabel",
    fixture: grouped({ label: "Citrus" }),
    assert: ({ at }) => {
      const group = at(root("ComboboxGroup"));
      const label = at({ of: "ComboboxGroup", part: "label" });
      expect(group.getAttribute("role")).toBe("group");
      expect(group.firstElementChild).toBe(label);
      expect(label.textContent).toBe("Citrus");
      expect(group.getAttribute("aria-labelledby")).toBe(label.id);
    },
  }),
  holds({
    id: "Combobox.group.no-label",
    says: "Combobox.Group with label unset, null, false or an empty string has no label and no aria-labelledby, and 0 is a label",
    about: "part group",
    fixture: grouped({}),
    assert: ({ at, all, update }) => {
      const labels = () => all({ of: "ComboboxGroup", part: "label" });
      for (const label of [undefined, null, false, ""]) {
        update({ label }, 5);
        expect(labels(), String(label)).toEqual([]);
        expect(at(root("ComboboxGroup")).hasAttribute("aria-labelledby")).toBe(false);
      }
      update({ label: 0 }, 5);
      expect(labels().map(({ textContent }) => textContent)).toEqual(["0"]);
    },
  }),
  holds({
    id: "Combobox.group.empty",
    says: "Combobox.Group with a label and no options is not shown",
    about: "export ComboboxGroup",
    fixture: grouped({ label: "Citrus" }, []),
    assert: ({ at }) => expect(computed(at(root("ComboboxGroup")), "display")).toBe("none"),
  }),
  holds({
    id: "Combobox.group.id",
    says: "an id given to Combobox.Group is its element's, and the label has one of its own",
    about: "part group",
    fixture: grouped({ label: "Citrus", id: "citrus" }),
    assert: ({ at }) => {
      const group = at(root("ComboboxGroup"));
      const label = at({ of: "ComboboxGroup", part: "label" });
      expect(group.id).toBe("citrus");
      expect(label.id).not.toBe("citrus");
      expect(group.getAttribute("aria-labelledby")).toBe(label.id);
    },
  }),
];

const inTheOthers: readonly ComboboxEntry[] = [
  keepsTheFocus("ComboboxHeader", "Combobox.header.mouse-down", inTheDropdown("ComboboxHeader")),
  keepsTheFocus("ComboboxFooter", "Combobox.footer.mouse-down", inTheDropdown("ComboboxFooter")),
  holds({
    id: "Combobox.dropdown.role",
    says: "Combobox.Dropdown has the role presentation",
    about: "export ComboboxDropdown",
    fixture: combobox({ store: heldOpen }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(dropdownOf(rendered).getAttribute("role")).toBe("presentation");
    },
  }),
  holds({
    id: "Combobox.dropdown.hidden",
    says: "hidden hides an open Combobox.Dropdown and sets data-hidden, and hidden={false} shows it",
    about: "export ComboboxDropdown",
    fixture: combobox({ store: heldOpen }, { ofDropdown: { hidden: true } }),
    assert: async (rendered) => {
      expect(dropdownOf(rendered).hasAttribute("data-hidden")).toBe(true);
      expect(computed(dropdownOf(rendered), "display")).toBe("none");
      rendered.update({ hidden: false }, 3);
      expect(dropdownOf(rendered).hasAttribute("data-hidden")).toBe(false);
      await soon(() => expect(isShown(rendered)).toBe(true));
    },
  }),
  fresh({
    id: "Combobox.clear-button.clear",
    says: "a press on Combobox.ClearButton calls onClear, then its onClick",
    about: "export ComboboxClearButton",
    fixture: clear({ onClick: says("click") }),
    assert: ({ root: pressed }) => {
      pressed.click();
      expect(heard).toEqual(["clear", "click"]);
    },
  }),
  holds({
    id: "Combobox.clear-button.out-of-tab",
    says: "Tab does not reach Combobox.ClearButton and assistive technology skips it, unless the caller says otherwise",
    about: "export ComboboxClearButton",
    fixture: clear(),
    assert: ({ root: pressed, update }) => {
      const read = () => ["tabindex", "aria-hidden"].map((name) => pressed.getAttribute(name));
      expect(read()).toEqual(["-1", "true"]);
      update({ tabindex: 0, "aria-hidden": "false" });
      expect(read(), "given").toEqual(["0", "false"]);
    },
  }),
  fresh({
    id: "Combobox.clear-button.mouse-down",
    says: "a pointer that goes down on Combobox.ClearButton leaves the focus in the field, and its own onMouseDown is called",
    about: "export ComboboxClearButton",
    fixture: clear({ onMouseDown: says("own") }),
    assert: ({ root: pressed }) => {
      expect(pointerDown(pressed).defaultPrevented).toBe(true);
      expect(heard).toEqual(["own"]);
    },
  }),
  holds({
    id: "Combobox.clear-button.given",
    says: "Combobox.ClearButton takes the size, the class and the style props of an Input.ClearButton",
    about: "export ComboboxClearButton",
    fixture: clear({ size: "xs", class: "given", mt: 7 }),
    assert: ({ root: pressed, classOf }) => {
      expect(pressed.localName).toBe("button");
      expect(pressed.classList).toContain(classOf({ of: "InputClearButton", part: "root" }));
      expect(pressed.classList).toContain("given");
      expect(pressed.dataset.size).toBe("xs");
      expect(computed(pressed, "margin-top")).toBe("7px");
    },
  }),
  holds({
    id: "Combobox.hidden-input.value",
    says: "Combobox.HiddenInput holds text, a number or a boolean as text, 0 and false among them",
    about: "export ComboboxHiddenInput",
    fixture: hiddenInput({ value: "Apple" }),
    assert: (rendered) => {
      expect(inputIn(rendered).type).toBe("hidden");
      const seen = ["Apple", 0, 7, true, false].map((value) => {
        rendered.update({ value }, 1);
        return inputIn(rendered).value;
      });
      expect(seen).toEqual(["Apple", "0", "7", "true", "false"]);
    },
  }),
  holds({
    id: "Combobox.hidden-input.nothing",
    says: "Combobox.HiddenInput given null is empty",
    about: "export ComboboxHiddenInput",
    fixture: hiddenInput({ value: null }),
    assert: (rendered) => expect(inputIn(rendered).value).toBe(""),
  }),
  holds({
    id: "Combobox.hidden-input.list",
    says: "Combobox.HiddenInput joins a list by a comma, or by valuesDivider",
    about: "export ComboboxHiddenInput",
    fixture: hiddenInput({ value: fruit }),
    assert: (rendered) => {
      expect(inputIn(rendered).value).toBe("Apple,Banana,Cherry");
      rendered.update({ valuesDivider: "; " }, 1);
      expect(inputIn(rendered).value, "valuesDivider").toBe("Apple; Banana; Cherry");
    },
  }),
  holds({
    id: "Combobox.hidden-input.others",
    says: "Combobox.HiddenInput takes a name, a form and an id, and its form submits the value",
    about: "export ComboboxHiddenInput",
    fixture: hiddenInput({ value: "Apple", name: "fruit", id: "fruit-value" }),
    assert: (rendered) => {
      const { root: form } = rendered;
      if (!(form instanceof HTMLFormElement)) throw new Error("The fixture is no form.");
      expect([...new FormData(form)]).toEqual([["fruit", "Apple"]]);
      expect(inputIn(rendered).id).toBe("fruit-value");
      rendered.update({ form: "another" }, 1);
      expect(inputIn(rendered).getAttribute("form")).toBe("another");
      expect([...new FormData(form)], "in another form").toEqual([]);
    },
  }),
  holds({
    id: "Combobox.chevron.icon",
    says: "Combobox.Chevron is an svg with data-combobox-chevron that assistive technology skips, in a Combobox or outside one",
    about: "export ComboboxChevron",
    fixture: chevron(),
    assert: (rendered) => {
      rendered.beside(
        combobox({}, { target: unbuilt("Box", { component: "button" }, [chevron()]) }),
      );
      const icons = rendered.all(root("ComboboxChevron"));
      expect(icons).toHaveLength(2);
      for (const icon of icons) {
        expect(icon.localName).toBe("svg");
        expect(icon.hasAttribute("data-combobox-chevron")).toBe(true);
        expect(icon.getAttribute("aria-hidden")).toBe("true");
      }
    },
  }),
  holds({
    id: "Combobox.chevron.size",
    says: "size of Combobox.Chevron, xs to xl or a length, is its width and height through --combobox-chevron-size",
    about: "variable --combobox-chevron-size",
    fixture: chevron(),
    assert: ({ root: icon, update }) => {
      const read = () => [computed(icon, "width"), computed(icon, "height")];
      expect(read(), "unset").toEqual(["18px", "18px"]);
      for (const [size, length] of Object.entries(chevronLengths)) {
        update({ size });
        expect(read(), size).toEqual([length, length]);
      }
      expect(computed(icon, "--combobox-chevron-size")).not.toBe("");
    },
  }),
  holds({
    id: "Combobox.chevron.color",
    says: "color of Combobox.Chevron, a key of the theme's or a CSS colour, is its line through --combobox-chevron-color",
    about: "variable --combobox-chevron-color",
    fixture: chevron({ color: testColours.salmon }),
    assert: ({ root: icon, container, update }) => {
      expect(computed(icon, "stroke")).toBe(testColours.salmon);
      update({ color: "red.6" });
      expect(computed(icon, "stroke"), "a key").toBe(
        painted(container, "var(--osechi-color-red-6)", "light", "stroke"),
      );
      expect(computed(icon, "--combobox-chevron-color")).not.toBe("");
    },
  }),
  holds({
    id: "Combobox.chevron.error",
    says: "error of Combobox.Chevron sets data-error and draws it in the colour of an error, and a color given wins",
    about: "export ComboboxChevron",
    fixture: chevron({ error: "Wrong" }),
    assert: ({ root: icon, container, update }) => {
      expect(icon.hasAttribute("data-error")).toBe(true);
      expect(computed(icon, "stroke")).toBe(
        painted(container, "var(--osechi-color-error)", "light", "stroke"),
      );
      update({ color: testColours.olive });
      expect(computed(icon, "stroke"), "a color").toBe(testColours.olive);
    },
  }),
];

export const comboboxParts: readonly ComboboxEntry[] = [
  ...inOptions,
  ...inSearch,
  ...inGroup,
  ...inTheOthers,
];
