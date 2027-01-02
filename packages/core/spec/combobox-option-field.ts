import { expect } from "vite-plus/test";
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
} from "#/spec/combobox-reference.ts";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { Props, Rendered } from "#/spec/format.ts";
import type { IdOf, MemberEntry } from "#/spec/system-props.ts";

type OptionField = "Autocomplete" | "MultiSelect" | "Select" | "TagsInput";

type OpenedField = OptionField | "Cascader";

type OpeningEntry = MemberEntry<
  | "prop dropdownOpened"
  | "prop onDropdownOpen"
  | "prop openOnFocus"
  | "prop readOnly"
  | "prop size"
  | "shared attributes"
>;

type Entry = MemberEntry<
  | "prop data"
  | "prop limit"
  | "prop filter"
  | "prop selectFirstOptionOnChange"
  | "prop selectFirstOptionOnDropdownOpen"
  | "prop comboboxProps"
  | "prop scrollAreaProps"
  | "prop withScrollArea"
  | "prop maxDropdownHeight"
  | "prop floatingHeight"
  | "prop scrollBehavior"
  | "prop clearButtonProps"
  | "part dropdown"
  | "prop label"
>;

const holds = <About extends (Entry | OpeningEntry)["about"] | "prop autoSelectOnBlur">(
  entry: Omit<MemberEntry<About>, "status">,
): MemberEntry<About> => ({ ...entry, status: "holds" });

export const cities = ["Tokyo", "Osaka", "Kyoto"];

export function optionField(component: OpenedField) {
  const data = component === "Cascader" ? cities.map((value) => ({ value })) : cities;
  const field = (props: Props = {}) =>
    unbuilt(component, {
      "aria-label": "City",
      data,
      ...props,
      comboboxProps: { withinPortal: false, ...Object(props["comboboxProps"]) },
    });
  const opened = (props: Props = {}) => field({ defaultDropdownOpened: true, ...props });
  return { field, opened };
}

export function fieldOf({ at }: Pick<Rendered, "at">): HTMLInputElement {
  const input = at({ part: "input" });
  const field = input instanceof HTMLInputElement ? input : input.querySelector("input");
  if (field === null) throw new Error("The fixture holds no field to type in.");
  return field;
}

export const labelsOf = (rendered: Pick<Rendered, "all">) =>
  optionsOf(rendered).map((option) => option.textContent);

export const clearOf = ({ all }: Pick<Rendered, "all">) =>
  all({ of: "InputClearButton", part: "root" })[0];

export const pillsOf = ({ all }: Pick<Rendered, "all">) =>
  all({ part: "pill" }).map((pill) => pill.textContent);

const scrolledHeight = (rendered: Pick<Rendered, "at">) =>
  listOf(rendered).closest<HTMLElement>("[data-scrollarea-viewport]")?.offsetHeight;

export const heard: unknown[] = [];

export const hears =
  (what: string) =>
  (...told: readonly unknown[]) =>
    void heard.push([what, ...told]);

export async function write(rendered: Pick<Rendered, "at">, text: string) {
  const field = fieldOf(rendered);
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
  await soon(() => expect(field.value).toBe(text));
}

export function openingEntries(component: OpenedField, id: IdOf): readonly OpeningEntry[] {
  const { field, opened } = optionField(component);
  const takingText =
    component === "Autocomplete" || component === "TagsInput" ? {} : { searchable: true };
  return [
    holds({
      id: id("dropdown.held"),
      says: "dropdownOpened holds the dropdown open and shut, and onDropdownClose hears that it is to close",
      about: "prop dropdownOpened",
      fixture: field({ dropdownOpened: true, onDropdownClose: hears("close") }),
      assert: async (rendered) => {
        heard.length = 0;
        await shows(rendered);
        key(fieldOf(rendered), "Escape");
        expect(heard, "told").toEqual([["close", "keyboard"]]);
        expect(isShown(rendered), "still open").toBe(true);
        rendered.update({ dropdownOpened: false });
        await shows(rendered, false);
      },
    }),
    holds({
      id: id("dropdown.told"),
      says: "onDropdownOpen hears what opened it",
      about: "prop onDropdownOpen",
      fixture: field({ openOnFocus: false, onDropdownOpen: hears("open") }),
      assert: async (rendered) => {
        heard.length = 0;
        fieldOf(rendered).click();
        await shows(rendered);
        expect(heard).toEqual([["open", "mouse"]]);
      },
    }),
    holds({
      id: id("dropdown.focus"),
      says: "the focus opens a field that takes text, but not with openOnFocus={false}",
      about: "prop openOnFocus",
      fixture: field({ ...takingText, openOnFocus: false }),
      assert: async (rendered) => {
        fieldOf(rendered).focus();
        expect(fieldOf(rendered).getAttribute("aria-expanded"), "openOnFocus={false}").toBe(
          "false",
        );
        fieldOf(rendered).blur();
        rendered.update({ openOnFocus: undefined });
        fieldOf(rendered).focus();
        await shows(rendered);
      },
    }),
    holds({
      id: id("dropdown.read-only"),
      says: "readOnly keeps the dropdown shut and marks the field read-only",
      about: "prop readOnly",
      fixture: opened({ readOnly: true, ...takingText }),
      assert: (rendered) => {
        fieldOf(rendered).click();
        expect(isShown(rendered), "the dropdown").toBe(false);
        expect(fieldOf(rendered).readOnly, "readonly").toBe(true);
      },
    }),
    holds({
      id: id("section.size"),
      says: "size is the size of the field and of the text of its options",
      about: "prop size",
      fixture: opened({ size: "xs" }),
      assert: async (rendered) => {
        await shows(rendered);
        const sizes = () => ({
          field: rendered.at({ part: "input" }).offsetHeight,
          option: Number.parseFloat(computed(optionAt(rendered, 0), "font-size")),
        });
        const small = sizes();
        rendered.update({ size: "xl" });
        expect(sizes().field, "the field").toBeGreaterThan(small.field);
        expect(sizes().option, "an option").toBeGreaterThan(small.option);
      },
    }),
    holds({
      id: id("aria.closed"),
      says: "the field is a combobox that says its list is shut and of what kind it is",
      about: "shared attributes",
      fixture: field(),
      assert: (rendered) => {
        const read = ["role", "aria-expanded", "aria-haspopup"].map((name) =>
          fieldOf(rendered).getAttribute(name),
        );
        expect(read).toEqual(["combobox", "false", "listbox"]);
      },
    }),
  ];
}

export function optionFieldEntries(
  component: OptionField,
  id: IdOf,
): readonly (Entry | OpeningEntry)[] {
  const { field, opened } = optionField(component);
  const takingText =
    component === "Autocomplete" || component === "TagsInput" ? {} : { searchable: true };
  const takesSeveral = component === "MultiSelect" || component === "TagsInput";
  const chosen = takesSeveral ? ["Tokyo"] : "Tokyo";
  const chosenIn = (rendered: Rendered) =>
    takesSeveral ? pillsOf(rendered) : fieldOf(rendered).value;
  return [
    ...openingEntries(component, id),
    holds({
      id: id("data.shapes"),
      says: "data takes values, items with a label and groups, in order, and a value alone is its own label",
      about: "prop data",
      fixture: opened({
        data: [
          "Tokyo",
          7,
          { group: "Kansai", items: ["Osaka", { value: "kyo", label: "Kyoto", disabled: true }] },
        ],
      }),
      assert: async (rendered) => {
        await shows(rendered);
        expect(labelsOf(rendered), "the labels").toEqual(["Tokyo", "7", "Osaka", "Kyoto"]);
        expect(
          optionsOf(rendered).map((option) => option.getAttribute("aria-disabled")),
          "aria-disabled",
        ).toEqual([null, null, null, "true"]);
        const [group] = rendered.all({ of: "ComboboxGroup", part: "root" });
        expect(group?.getAttribute("role"), "the group").toBe("group");
        expect(group?.textContent, "its label and options").toBe("KansaiOsakaKyoto");
      },
    }),
    holds({
      id: id("data.limit"),
      says: "limit is the most options shown, over the groups",
      about: "prop limit",
      fixture: opened({
        limit: 2,
        data: ["Tokyo", { group: "Kansai", items: ["Osaka", "Kyoto"] }],
      }),
      assert: async (rendered) => {
        await shows(rendered);
        expect(labelsOf(rendered), "two").toEqual(["Tokyo", "Osaka"]);
        rendered.update({ limit: undefined });
        expect(labelsOf(rendered), "all").toEqual(cities);
      },
    }),
    holds({
      id: id("search.filter"),
      says: "filter is given the options, the text and the limit, and gives the options to show",
      about: "prop filter",
      fixture: field({
        ...takingText,
        limit: 5,
        filter: (input: { readonly options: readonly unknown[] }) => {
          heard.push(input);
          return input.options.toReversed();
        },
      }),
      assert: async (rendered) => {
        await write(rendered, "to");
        await shows(rendered);
        expect(heard.at(-1), "the input").toEqual({
          options: cities.map((city) => ({ value: city, label: city })),
          search: "to",
          limit: 5,
        });
        expect(labelsOf(rendered), "its options").toEqual(cities.toReversed());
      },
    }),
    holds({
      id: id("search.first-option"),
      says: "selectFirstOptionOnChange selects the first option as the text changes",
      about: "prop selectFirstOptionOnChange",
      fixture: field({ ...takingText, selectFirstOptionOnChange: true }),
      assert: async (rendered) => {
        await write(rendered, "o");
        await soon(() => expect(marked(rendered)).toEqual([0]));
      },
    }),
    holds({
      id: id("dropdown.first-option"),
      says: "selectFirstOptionOnDropdownOpen selects the first option as the dropdown opens",
      about: "prop selectFirstOptionOnDropdownOpen",
      fixture: field({ selectFirstOptionOnDropdownOpen: true }),
      assert: async (rendered) => {
        fieldOf(rendered).click();
        await soon(() => expect(marked(rendered)).toEqual([0]));
      },
    }),
    holds({
      id: id("dropdown.combobox-props"),
      says: "comboboxProps reach the Combobox, and its onOptionSubmit runs beside the component's own",
      about: "prop comboboxProps",
      fixture: opened({
        comboboxProps: { dropdownPadding: 20, onOptionSubmit: hears("submit") },
      }),
      assert: async (rendered) => {
        heard.length = 0;
        await shows(rendered);
        expect(computed(dropdownOf(rendered), "padding-top"), "dropdownPadding").toBe("20px");
        optionAt(rendered, 0).click();
        expect(heard.length, "onOptionSubmit").toBe(1);
        await soon(() => expect(chosenIn(rendered), "the choice").toEqual(chosen));
      },
    }),
    holds({
      id: id("dropdown.scroll-area"),
      says: "the options scroll in a ScrollArea with scrollAreaProps, and withScrollArea={false} takes it away",
      about: "prop scrollAreaProps",
      fixture: opened({ scrollAreaProps: { "data-given": "given" } }),
      assert: async (rendered) => {
        await shows(rendered);
        const given = () => dropdownOf(rendered).querySelectorAll('[data-given="given"]').length;
        expect(given(), "with").toBe(1);
        rendered.update({ withScrollArea: false });
        expect(given(), "without").toBe(0);
        expect(labelsOf(rendered), "the options").toEqual(cities);
      },
    }),
    holds({
      id: id("dropdown.scroll-area-off"),
      says: "withScrollArea={false} puts the list in the dropdown itself",
      about: "prop withScrollArea",
      fixture: opened({ withScrollArea: false }),
      assert: async (rendered) => {
        await shows(rendered);
        expect(listOf(rendered).parentElement).toBe(dropdownOf(rendered));
      },
    }),
    holds({
      id: id("dropdown.height"),
      says: "the options are 220px high at most, or maxDropdownHeight",
      about: "prop maxDropdownHeight",
      fixture: opened({ data: Array.from({ length: 40 }, (_, at) => `City ${at}`) }),
      assert: async (rendered) => {
        await shows(rendered);
        expect(scrolledHeight(rendered), "by default").toBe(220);
        rendered.update({ maxDropdownHeight: 100 });
        expect(scrolledHeight(rendered), "given").toBe(100);
      },
    }),
    holds({
      id: id("dropdown.viewport"),
      says: 'with floatingHeight="viewport" the options take the room on their side in place of 220px',
      about: "prop floatingHeight",
      fixture: opened({
        data: Array.from({ length: 80 }, (_, at) => `City ${at}`),
        floatingHeight: "viewport",
      }),
      assert: async (rendered) => {
        await shows(rendered);
        await soon(() => expect(scrolledHeight(rendered)).toBeGreaterThan(220));
        expect(dropdownOf(rendered).getBoundingClientRect().bottom).toBeLessThanOrEqual(
          window.innerHeight,
        );
      },
    }),
    holds({
      id: id("dropdown.scroll-behaviour"),
      says: "scrollBehavior is how the option the keys select comes into view",
      about: "prop scrollBehavior",
      fixture: opened({ scrollBehavior: "smooth" }),
      assert: async (rendered) => {
        await shows(rendered);
        const asked: unknown[] = [];
        for (const option of optionsOf(rendered)) option.scrollIntoView = (how) => asked.push(how);
        key(fieldOf(rendered), "ArrowDown");
        expect(asked).toEqual([{ block: "nearest", behavior: "smooth" }]);
      },
    }),
    holds({
      id: id("section.clear-props"),
      says: "clearButtonProps reach the clear button",
      about: "prop clearButtonProps",
      fixture: field({
        clearable: true,
        defaultValue: chosen,
        clearButtonProps: { "aria-label": "Clear the city" },
      }),
      assert: (rendered) => {
        expect(clearOf(rendered)?.getAttribute("aria-label")).toBe("Clear the city");
      },
    }),
    holds({
      id: id("parts.dropdown"),
      says: "classes, styles and attributes reach the dropdown and what is in it, each with the component's own stable class",
      about: "part dropdown",
      fixture: opened({
        data: ["Tokyo", { group: "Kansai", items: ["Osaka"] }],
        classes: { option: "given" },
        styles: { dropdown: { "border-radius": "3px" } },
        attributes: { options: { "data-given": "given" } },
      }),
      assert: async (rendered) => {
        await shows(rendered);
        const has = (element: Element | undefined, part: string) =>
          element?.classList.contains(`osechi-${component}-${part}`);
        expect(has(dropdownOf(rendered), "dropdown"), "dropdown").toBe(true);
        expect(has(listOf(rendered), "options"), "options").toBe(true);
        expect(has(optionAt(rendered, 0), "option"), "option").toBe(true);
        expect(has(rendered.all({ of: "ComboboxGroup", part: "root" })[0], "group")).toBe(true);
        expect(optionAt(rendered, 0).classList.contains("given"), "classes").toBe(true);
        expect(computed(dropdownOf(rendered), "border-top-left-radius"), "styles").toBe("3px");
        expect(listOf(rendered).dataset["given"], "attributes").toBe("given");
      },
    }),
    holds({
      id: id("aria.axe"),
      says: "axe finds nothing on an open field with a label, groups and a chosen option",
      about: "prop label",
      fixture: opened({
        "aria-label": undefined,
        label: "City",
        defaultValue: chosen,
        data: ["Tokyo", { group: "Kansai", items: ["Osaka", "Kyoto"] }],
      }),
      assert: async (rendered) => {
        await shows(rendered);
        expect(listOf(rendered).getAttribute("aria-labelledby"), "the list's name").toBe(
          rendered.at({ part: "label" }).id,
        );
        expect(await rendered.axe()).toEqual([]);
      },
    }),
  ];
}

export function blurEntry(
  component: Exclude<OptionField, "MultiSelect" | "TagsInput">,
  id: IdOf,
): MemberEntry<"prop autoSelectOnBlur"> {
  const { field } = optionField(component);
  return holds({
    id: id("dropdown.blur"),
    says: "autoSelectOnBlur chooses the option the keys have selected when the focus leaves",
    about: "prop autoSelectOnBlur",
    fixture: field({ autoSelectOnBlur: true }),
    assert: async (rendered) => {
      fieldOf(rendered).focus();
      fieldOf(rendered).click();
      await shows(rendered);
      key(fieldOf(rendered), "ArrowDown");
      fieldOf(rendered).blur();
      await soon(() => expect(fieldOf(rendered).value).toBe("Tokyo"));
    },
  });
}
