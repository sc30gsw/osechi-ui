import { expect } from "vite-plus/test";
import { isShown, key, optionAt, optionsOf, shows, soon } from "#/spec/combobox-reference.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { inTheNextTask } from "#/spec/inline-control-readings.ts";
import type { IdOf } from "#/spec/system-props.ts";

const reference = {
  props: [
    "value",
    "defaultValue",
    "onChange",
    "valueFormat",
    "defaultCountry",
    "preferredCountries",
    "onlyCountries",
    "excludeCountries",
    "onCountryChange",
    "resolveCountry",
    "searchable",
    "international",
    "withExtension",
    "withCountryAutoDetect",
    "nationalPrefixBehavior",
    "renderFlag",
    "renderCountryOption",
    "maxDropdownHeight",
    "dropdownOpened",
    "comboboxProps",
    "onDropdownOpen",
    "onDropdownClose",
    "scrollBehavior",
    "withChevron",
    "nothingFoundMessage",
    "searchPlaceholder",
    "selectCountryLabel",
    "getCountryLabel",
    "autocomplete",
    "leftSection",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: [
    "countryButton",
    "countryButtonFlag",
    "countryButtonCode",
    "dropdown",
    "search",
    "countryOption",
    "optionDialCode",
    "optionName",
    "divider",
  ],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Field = Pick<Rendered, "at" | "all">;

const id: IdOf = (area) => `PhoneInput.${area}`;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const phone = (props: Props = {}) =>
  unbuilt("PhoneInput", {
    "aria-label": "Phone",
    ...props,
    comboboxProps: { withinPortal: false, ...Object(props["comboboxProps"]) },
  });

const few = ["us", "ca", "jp"];

const opened = (props: Props = {}) => phone({ dropdownOpened: true, onlyCountries: few, ...props });

const inputOf = ({ at }: Pick<Field, "at">) => at({ part: "input" }) as HTMLInputElement;
const buttonOf = ({ at }: Pick<Field, "at">) => at({ part: "countryButton" });
const searchOf = ({ at }: Pick<Field, "at">) =>
  at({ of: "ComboboxSearch", part: "input" }) as HTMLInputElement;

const textOf = (field: Field) => inputOf(field).value;
const countryIn = (field: Field) => buttonOf(field).textContent;
const optionsIn = (field: Field) => optionsOf(field).map((option) => option.textContent);

async function put(field: Field, text: string) {
  const input = inputOf(field);
  input.value = text;
  input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
  await inTheNextTask();
  return [input.value, countryIn(field)];
}

async function search(field: Field, text: string) {
  searchOf(field).value = text;
  searchOf(field).dispatchEvent(new InputEvent("input", { bubbles: true }));
  await inTheNextTask();
}

const heard: unknown[] = [];

const hears =
  (what: string) =>
  (...told: readonly unknown[]) =>
    void heard.push([what, ...told]);

const shown = (
  about: Entry["about"],
  area: `${string}.${string}`,
  says: string,
  props: Props,
  texts: readonly [text: string, country: string],
): Entry =>
  holds({
    id: id(area),
    says,
    about,
    fixture: phone(props),
    assert: (field) => {
      expect([textOf(field), countryIn(field)]).toEqual(texts);
    },
  });

const writes = (
  about: Entry["about"],
  area: `${string}.${string}`,
  says: string,
  props: Props,
  text: string,
  texts: readonly [text: string, country: string],
): Entry =>
  holds({
    id: id(area),
    says,
    about,
    fixture: phone(props),
    assert: async (field) => {
      expect(await put(field, text)).toEqual(texts);
    },
  });

const valueEntries: readonly Entry[] = [
  shown(
    "prop defaultValue",
    "value.default",
    "defaultValue starts in the format of the country of its dial code",
    { defaultValue: "+819012345678", defaultCountry: "us" },
    ["+81 90 1234 5678", "JP"],
  ),
  shown(
    "prop defaultCountry",
    "country.default",
    "defaultCountry starts an empty field with its dial code",
    { defaultCountry: "US" },
    ["+1 ", "US"],
  ),
  shown(
    "prop valueFormat",
    "value.national",
    "a national value has no dial code",
    { value: "2025551234", valueFormat: "national", defaultCountry: "us" },
    ["+1 (202) 555-1234", "US"],
  ),
  shown(
    "prop international",
    "text.national",
    "international false leaves the dial code out of the field",
    { value: "+12025551234", international: false },
    ["(202) 555-1234", "US"],
  ),
  shown(
    "prop withExtension",
    "text.extension",
    "withExtension shows the digits after an x apart",
    { value: "+12025551234x12", withExtension: true },
    ["+1 (202) 555-1234 x12", "US"],
  ),
  shown(
    "prop resolveCountry",
    "country.resolved",
    "resolveCountry chooses among the countries of a dial code",
    { value: "+1", resolveCountry: () => "ca" },
    ["+1 ", "CA"],
  ),
  writes(
    "prop withCountryAutoDetect",
    "country.detected",
    "withCountryAutoDetect chooses the country of the area code typed",
    { defaultCountry: "us", withCountryAutoDetect: true },
    "+1 204",
    ["+1 (204", "CA"],
  ),
  writes(
    "prop nationalPrefixBehavior",
    "edit.prefix-kept",
    "nationalPrefixBehavior preserve keeps the prefix that auto drops",
    { defaultCountry: "gb", nationalPrefixBehavior: "preserve" },
    "+44 07911",
    ["+44 0791 1", "GB"],
  ),
  holds({
    id: id("value.app"),
    says: "a value that the app writes chooses its country and tells it, and the app keeps the value when it does not take an edit",
    about: "prop value",
    fixture: phone({ value: "+1202", onCountryChange: hears("country") }),
    assert: async (field) => {
      heard.length = 0;
      expect([textOf(field), countryIn(field)], "at the start").toEqual(["+1 (202", "US"]);
      field.update({ value: "+819" });
      expect([textOf(field), countryIn(field)], "a new value").toEqual(["+81 9", "JP"]);
      expect(await put(field, "+81 90"), "an edit that is not taken").toEqual(["+81 9", "JP"]);
      expect(heard).toEqual([["country", expect.objectContaining({ iso2: "jp" })]]);
    },
  }),
  holds({
    id: id("edit.calls"),
    says: "an edit that changes the country calls onCountryChange, then onChange with the value, the text and the country",
    about: "prop onChange",
    fixture: phone({ onChange: hears("change"), onCountryChange: hears("country") }),
    assert: async (field) => {
      heard.length = 0;
      await put(field, "+12");
      const country = expect.objectContaining({ iso2: "us" });
      expect(heard).toEqual([
        ["country", country],
        ["change", "+12", { formattedValue: "+1 (2", country }],
      ]);
    },
  }),
  holds({
    id: id("country.picked"),
    says: "a press on a country calls onCountryChange and keeps the digits",
    about: "prop onCountryChange",
    fixture: phone({
      defaultValue: "+12025551234",
      onlyCountries: few,
      onCountryChange: hears("country"),
    }),
    assert: async (field) => {
      heard.length = 0;
      buttonOf(field).click();
      await shows(field);
      optionAt(field, 2).click();
      await soon(() => expect(textOf(field)).toBe("+81 20 2555 1234"));
      expect(heard).toEqual([["country", expect.objectContaining({ iso2: "jp" })]]);
      expect(document.activeElement, "the focus").toBe(inputOf(field));
      await shows(field, false);
    },
  }),
];

const listEntries: readonly Entry[] = [
  holds({
    id: id("list.preferred"),
    says: "preferredCountries stand first, above a line",
    about: "prop preferredCountries",
    fixture: opened({ preferredCountries: ["jp"] }),
    assert: (field) => {
      expect(optionsIn(field)).toEqual(["Japan+81", "United States+1", "Canada+1"]);
      expect(field.at({ part: "divider" }).previousElementSibling).toBe(optionAt(field, 0));
      field.update({ preferredCountries: [] });
      expect(field.all({ part: "divider" }), "no line").toEqual([]);
    },
  }),
  holds({
    id: id("list.only"),
    says: "onlyCountries gives the countries and their order",
    about: "prop onlyCountries",
    fixture: opened({ onlyCountries: ["jp", "us"] }),
    assert: (field) => {
      expect(optionsIn(field)).toEqual(["Japan+81", "United States+1"]);
    },
  }),
  holds({
    id: id("list.excluded"),
    says: "excludeCountries leaves countries out",
    about: "prop excludeCountries",
    fixture: opened({ excludeCountries: ["us"] }),
    assert: (field) => {
      expect(optionsIn(field)).toEqual(["Canada+1", "Japan+81"]);
    },
  }),
  holds({
    id: id("list.searchable"),
    says: "searchable false shows no search field",
    about: "prop searchable",
    fixture: opened({ searchable: false }),
    assert: (field) => {
      expect(field.all({ of: "ComboboxSearch", part: "input" })).toEqual([]);
      field.update({ searchable: true });
      expect(searchOf(field).placeholder, "searchable").toBe("Search countries");
    },
  }),
  holds({
    id: id("list.search-placeholder"),
    says: "searchPlaceholder is the placeholder and the name of the search field",
    about: "prop searchPlaceholder",
    fixture: opened({ searchPlaceholder: "Find" }),
    assert: (field) => {
      expect([searchOf(field).placeholder, searchOf(field).ariaLabel]).toEqual(["Find", "Find"]);
    },
  }),
  holds({
    id: id("list.nothing-found"),
    says: "nothingFoundMessage is shown while no country has the text",
    about: "prop nothingFoundMessage",
    fixture: opened({ nothingFoundMessage: "None" }),
    assert: async (field) => {
      const messages = () => field.all({ of: "ComboboxEmpty", part: "root" });
      expect(messages()).toEqual([]);
      await search(field, "zz");
      expect(messages().map((message) => message.textContent)).toEqual(["None"]);
    },
  }),
  holds({
    id: id("list.label"),
    says: "getCountryLabel names the button, and the search finds it",
    about: "prop getCountryLabel",
    fixture: opened({
      defaultCountry: "jp",
      getCountryLabel: ({ iso2 }: { readonly iso2: string }) => (iso2 === "jp" ? "日本" : iso2),
    }),
    assert: async (field) => {
      expect(buttonOf(field).ariaLabel).toBe("日本");
      await search(field, "日");
      expect(optionsIn(field)).toEqual(["Japan+81"]);
    },
  }),
  holds({
    id: id("list.render-option"),
    says: "renderCountryOption draws the content of an option",
    about: "prop renderCountryOption",
    fixture: opened({ renderCountryOption: ({ iso2 }: { readonly iso2: string }) => iso2 }),
    assert: (field) => {
      expect(optionsIn(field)).toEqual(few);
    },
  }),
  holds({
    id: id("list.render-nothing"),
    says: "a null that renderCountryOption gives leaves the option empty",
    about: "prop renderCountryOption",
    fixture: opened({ renderCountryOption: () => null }),
    assert: (field) => {
      expect(optionsIn(field)).toEqual(["", "", ""]);
    },
  }),
  holds({
    id: id("list.dial-code-direction"),
    says: "the dial code of an option reads from left to right on a right to left page",
    about: "part optionDialCode",
    fixture: { ...opened({ onlyCountries: ["us"] }), pageDir: "rtl" },
    assert: ({ at }) => {
      const dialCode = at({ part: "optionDialCode" });
      expect([computed(dialCode, "direction"), computed(dialCode, "unicode-bidi")]).toEqual([
        "ltr",
        "isolate",
      ]);
    },
  }),
  holds({
    id: id("list.height"),
    says: "maxDropdownHeight limits the height of the countries",
    about: "prop maxDropdownHeight",
    fixture: opened({ onlyCountries: undefined, maxDropdownHeight: 120 }),
    assert: async (field) => {
      await shows(field);
      const viewport = () =>
        optionAt(field, 0).closest<HTMLElement>("[data-scrollarea-viewport]")?.offsetHeight;
      await soon(() => expect(viewport()).toBe(120));
    },
  }),
  holds({
    id: id("list.scroll"),
    says: "scrollBehavior is how the country the keys select comes into view",
    about: "prop scrollBehavior",
    fixture: opened({ scrollBehavior: "smooth" }),
    assert: async (field) => {
      await shows(field);
      const asked: unknown[] = [];
      for (const option of optionsOf(field)) option.scrollIntoView = (how) => asked.push(how);
      key(searchOf(field), "ArrowDown");
      expect(asked).toEqual([{ block: "nearest", behavior: "smooth" }]);
    },
  }),
];

const dropdownEntries: readonly Entry[] = [
  holds({
    id: id("dropdown.held"),
    says: "dropdownOpened holds the dropdown open",
    about: "prop dropdownOpened",
    fixture: opened(),
    assert: async (field) => {
      await shows(field);
      buttonOf(field).click();
      await inTheNextTask();
      expect(isShown(field), "after a press").toBe(true);
      field.update({ dropdownOpened: false });
      await shows(field, false);
    },
  }),
  holds({
    id: id("dropdown.open"),
    says: "a press on the button opens the dropdown and calls onDropdownOpen",
    about: "prop onDropdownOpen",
    fixture: phone({ onlyCountries: few, onDropdownOpen: () => heard.push("open") }),
    assert: async (field) => {
      heard.length = 0;
      buttonOf(field).click();
      await shows(field);
      expect(heard).toEqual(["open"]);
      await soon(() => expect(document.activeElement, "the focus").toBe(searchOf(field)));
    },
  }),
  holds({
    id: id("dropdown.close"),
    says: "a press on the field closes the dropdown and calls onDropdownClose",
    about: "prop onDropdownClose",
    fixture: phone({ onlyCountries: few, onDropdownClose: () => heard.push("close") }),
    assert: async (field) => {
      heard.length = 0;
      buttonOf(field).click();
      await shows(field);
      inputOf(field).click();
      await shows(field, false);
      expect(heard).toEqual(["close"]);
    },
  }),
  holds({
    id: id("dropdown.combobox-props"),
    says: "comboboxProps reach the Combobox",
    about: "prop comboboxProps",
    fixture: opened({ comboboxProps: { dropdownPadding: 20 } }),
    assert: (field) => {
      const dropdown = field.at({ of: "ComboboxDropdown", part: "root" });
      expect(computed(dropdown, "padding-top")).toBe("20px");
    },
  }),
  holds({
    id: id("dropdown.parts"),
    says: "the dropdown, the search field and what an option holds have their stable classes",
    about: "part dropdown",
    fixture: opened({ preferredCountries: ["us"] }),
    assert: (field) => {
      for (const part of [
        "dropdown",
        "search",
        "countryOption",
        "optionName",
        "optionDialCode",
        "divider",
      ]) {
        expect(field.all({ part }).length, part).toBeGreaterThan(0);
      }
    },
  }),
  holds({
    id: id("dropdown.search-class"),
    says: "classes and styles reach the search field",
    about: "part search",
    fixture: opened({ classes: { search: "mine" }, styles: { search: { "margin-top": "3px" } } }),
    assert: (field) => {
      const search = field.at({ part: "search" });
      expect(search.classList.contains("mine")).toBe(true);
      expect(computed(search, "margin-top")).toBe("3px");
    },
  }),
  ...(["countryOption", "optionName", "optionDialCode", "divider"] as const).map((part) =>
    holds({
      id: id(`dropdown.${part.toLowerCase()}`),
      says: `classes and styles reach ${part}`,
      about: `part ${part}`,
      fixture: opened({
        preferredCountries: ["us"],
        classes: { [part]: "mine" },
        styles: { [part]: { "margin-top": "3px" } },
      }),
      assert: (field) => {
        const element = field.at({ part });
        expect(element.classList.contains("mine")).toBe(true);
        expect(computed(element, "margin-top")).toBe("3px");
      },
    }),
  ),
];

const buttonEntries: readonly Entry[] = [
  holds({
    id: id("button.globe"),
    says: "with no country the button shows a globe and has the name of selectCountryLabel",
    about: "prop selectCountryLabel",
    fixture: phone({ selectCountryLabel: "Pick one" }),
    assert: (field) => {
      expect(buttonOf(field).ariaLabel).toBe("Pick one");
      expect(field.at({ part: "countryButtonFlag" }).querySelector("svg")).not.toBeNull();
      expect(field.all({ part: "countryButtonCode" })).toEqual([]);
    },
  }),
  holds({
    id: id("button.code"),
    says: "the button shows the two letters of the country in its name",
    about: "part countryButtonCode",
    fixture: phone({ defaultCountry: "jp" }),
    assert: (field) => {
      expect(field.at({ part: "countryButtonCode" }).textContent).toBe("JP");
      expect(buttonOf(field).ariaLabel).toBe("Japan");
      expect(field.all({ part: "countryButtonFlag" })).toEqual([]);
    },
  }),
  holds({
    id: id("button.flag"),
    says: "renderFlag draws the flag in the button and in each option, and is given null for no country",
    about: "prop renderFlag",
    fixture: opened({
      onlyCountries: ["jp"],
      renderFlag: (country: { readonly iso2: string } | null) => `[${country?.iso2 ?? "none"}]`,
    }),
    assert: async (field) => {
      expect(field.at({ part: "countryButtonFlag" }).textContent).toBe("[none]");
      expect(optionsIn(field)).toEqual(["[jp]Japan+81"]);
      optionAt(field, 0).click();
      await soon(() => expect(field.at({ part: "countryButtonFlag" }).textContent).toBe("[jp]"));
    },
  }),
  holds({
    id: id("button.no-flag"),
    says: "a null that renderFlag gives leaves the button without a flag and without the globe",
    about: "prop renderFlag",
    fixture: phone({ renderFlag: () => null }),
    assert: (field) => {
      expect(field.at({ part: "countryButtonFlag" }).childElementCount).toBe(0);
      field.update({ defaultCountry: undefined, renderFlag: undefined });
      expect(field.at({ part: "countryButtonFlag" }).childElementCount, "the globe").toBe(1);
    },
  }),
  ...[
    { area: "button.right-to-left", given: {}, pageDir: "rtl" },
    { area: "button.right-to-left-field", given: { dir: "rtl" }, pageDir: undefined },
  ].map(({ area, given, pageDir }) =>
    holds({
      id: id(area as `${string}.${string}`),
      says: `with dir="rtl" on the ${pageDir === undefined ? "field" : "page"} the button is at the right, the number starts beside it and reads from left to right`,
      about: "part countryButton",
      fixture: { ...phone({ value: "+12025551234", ...given }), ...(pageDir ? { pageDir } : {}) },
      assert: (field) => {
        const input = inputOf(field);
        const width = `${field.at({ part: "section" }).offsetWidth}px`;
        const edges = [input, buttonOf(field)].map((each) => each.getBoundingClientRect().right);
        expect(Math.abs((edges[0] ?? 0) - (edges[1] ?? 0)), "the button").toBeLessThan(3);
        expect(
          ["padding-right", "padding-left", "direction", "text-align"].map((name) =>
            computed(input, name),
          ),
        ).toEqual([width, "12px", "ltr", "end"]);
      },
    }),
  ),
  holds({
    id: id("button.chevron"),
    says: "withChevron shows a chevron in the button",
    about: "prop withChevron",
    fixture: phone({ withChevron: true }),
    assert: (field) => {
      const chevrons = () => field.all({ of: "ComboboxChevron", part: "root" }).length;
      expect(chevrons()).toBe(1);
      field.update({ withChevron: false });
      expect(chevrons()).toBe(0);
    },
  }),
  holds({
    id: id("button.aria"),
    says: "the button says that it has a listbox and whether it is open",
    about: "part countryButton",
    fixture: phone({ onlyCountries: few }),
    assert: async (field) => {
      const read = () =>
        ["role", "type", "aria-haspopup", "aria-expanded"].map((name) =>
          buttonOf(field).getAttribute(name),
        );
      expect(read()).toEqual(["combobox", "button", "listbox", "false"]);
      field.update({ dropdownOpened: true });
      await soon(() => expect(read()).toEqual(["combobox", "button", "listbox", "true"]));
    },
  }),
  holds({
    id: id("button.replaced"),
    says: "a leftSection takes the place of the button",
    about: "prop leftSection",
    fixture: phone({ leftSection: "L" }),
    assert: (field) => {
      expect(field.all({ part: "countryButton" })).toEqual([]);
      expect(field.at({ part: "section" }).textContent).toBe("L");
    },
  }),
  holds({
    id: id("button.flag-class"),
    says: "classes and styles reach the flag",
    about: "part countryButtonFlag",
    fixture: phone({
      classes: { countryButtonFlag: "mine" },
      styles: { countryButtonFlag: { "margin-top": "3px" } },
    }),
    assert: (field) => {
      const flag = field.at({ part: "countryButtonFlag" });
      expect(flag.classList.contains("mine")).toBe(true);
      expect(computed(flag, "margin-top")).toBe("3px");
    },
  }),
  holds({
    id: id("input.attributes"),
    says: "the field takes a phone number, and the browser fills in nothing unless autocomplete is given",
    about: "prop autocomplete",
    fixture: phone(),
    assert: (field) => {
      const filledWith = () => inputOf(field).getAttribute("autocomplete");
      expect([inputOf(field).type, filledWith()]).toEqual(["tel", "off"]);
      field.update({ autocomplete: "tel" });
      expect(filledWith()).toBe("tel");
    },
  }),
];

export const phoneInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...valueEntries,
    ...listEntries,
    ...dropdownEntries,
    ...buttonEntries,
    holds({
      id: id("statics.parts"),
      says: "PhoneInput.classes maps each part to its stable class",
      about: "shared attributes",
      fixture: phone(),
      assert: ({ exports, classOf }) => {
        const classes = Reflect.get(Object(exports["PhoneInput"]), "classes") as object;
        expect(Object.keys(classes), "its own parts").toEqual(
          expect.arrayContaining([...reference.parts, "input", "success"]),
        );
        expect(classes, "static classes").toEqual(
          Object.fromEntries(Object.keys(classes).map((part) => [part, classOf({ part })])),
        );
      },
    }),
    ...entriesOverInputBase("PhoneInput", id, { size: "sm" }),
    ...fieldEntries("PhoneInput", id).filter((entry) => entry.id !== id("statics.classes")),
  ],
};
