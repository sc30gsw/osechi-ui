import { combobox, heldOpen, option, search } from "#/spec/combobox-reference.ts";
import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookEntry, LookFixture, LookProperty, LookSpec, State } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

type Part =
  | "ComboboxChevron"
  | "ComboboxDropdown"
  | "ComboboxEmpty"
  | "ComboboxFooter"
  | "ComboboxGroup"
  | "ComboboxHeader"
  | "ComboboxOption"
  | "ComboboxOptions"
  | "ComboboxSearch";

function at(
  fixture: LookFixture,
  of: Part,
  property: LookProperty,
  value: string,
  {
    part = "root",
    state = "rest",
    scheme = "light" as LookEntry["scheme"],
  }: Partial<{
    part: string;
    state: State;
    scheme: LookEntry["scheme"];
  }> = {},
): LookEntry {
  return looks(fixture, property, value, undefined, {
    at: { of, part },
    state,
    ...(scheme === undefined ? {} : { scheme }),
  });
}

const open = { store: heldOpen };

const oneOption = (props: Parameters<typeof option>[1] = {}, ofCombobox = {}) =>
  combobox({ ...open, ...ofCombobox }, { options: [option("Apple", props)] });

const resting = oneOption();
const selected = oneOption({ selected: true });
const disabled = oneOption({ disabled: true });
const grouped = combobox(open, {
  options: [unbuilt("ComboboxGroup", { label: "Citrus" }, [option("Yuzu"), option("Lemon")])],
});
const nothing = combobox(open, { options: [unbuilt("ComboboxEmpty", {}, "Nothing found")] });
const between = combobox(open, {
  before: [
    unbuilt("ComboboxHeader", {}, "Header"),
    search(),
    unbuilt("ComboboxFooter", {}, "Footer"),
  ],
});
const chevron = unbuilt("ComboboxChevron", {});
const refused = unbuilt("ComboboxChevron", { error: true });

const clear = "rgba(0, 0, 0, 0)";
const separator = {
  light: "oklch(92% 0.004 286.32)",
  dark: "oklch(25% 0.006 286.033)",
} as const;
const danger = {
  light: "oklch(65.32% 0.2328 25.74)",
  dark: "oklch(59.4% 0.1967 24.63)",
} as const;

const colours = schemes.flatMap((scheme) => {
  const { foreground, muted, neutral, overlayShadow, surface } = visualReference[scheme];
  return [
    at(resting, "ComboboxDropdown", "background-color", surface, { scheme }),
    at(resting, "ComboboxDropdown", "box-shadow", overlayShadow, { scheme }),
    at(resting, "ComboboxOption", "background-color", clear, { scheme }),
    at(resting, "ComboboxOption", "color", foreground, { scheme }),
    at(resting, "ComboboxOption", "background-color", neutral, { scheme, state: "hover" }),
    at(selected, "ComboboxOption", "background-color", neutral, { scheme }),
    at(disabled, "ComboboxOption", "background-color", clear, { scheme, state: "hover" }),
    at(grouped, "ComboboxGroup", "color", muted, { scheme, part: "label" }),
    at(nothing, "ComboboxEmpty", "color", muted, { scheme }),
    at(between, "ComboboxHeader", "border-bottom-color", separator[scheme], { scheme }),
    at(between, "ComboboxFooter", "border-top-color", separator[scheme], { scheme }),
    at(chevron, "ComboboxChevron", "stroke", muted, { scheme }),
    at(refused, "ComboboxChevron", "stroke", danger[scheme], { scheme }),
  ];
});

export const comboboxLook: LookSpec = [
  ...colours,
  at(resting, "ComboboxDropdown", "border-top-width", "0px"),
  at(resting, "ComboboxDropdown", "border-top-left-radius", "22px"),
  at(resting, "ComboboxDropdown", "padding-top", "6px"),
  at(resting, "ComboboxOption", "border-top-left-radius", "16px"),
  at(resting, "ComboboxOption", "font-size", "14px"),
  at(resting, "ComboboxOption", "height", "36px"),
  at(resting, "ComboboxOption", "padding-top", "6px"),
  at(resting, "ComboboxOption", "padding-inline-start", "10px"),
  at(resting, "ComboboxOption", "cursor", "pointer"),
  at(resting, "ComboboxOption", "transform", "matrix(0.98, 0, 0, 0.98, 0, 0)", {
    state: "pressed",
  }),
  at(disabled, "ComboboxOption", "transform", "none", { state: "pressed" }),
  at(disabled, "ComboboxOption", "cursor", "not-allowed"),
  at(disabled, "ComboboxOption", "opacity", statuses.disabledOpacity),
  at(grouped, "ComboboxGroup", "font-size", "12px", { part: "label" }),
  at(grouped, "ComboboxGroup", "font-weight", "500", { part: "label" }),
  at(nothing, "ComboboxEmpty", "text-align", "center"),
  at(between, "ComboboxHeader", "border-bottom-width", "1px"),
  at(between, "ComboboxFooter", "border-top-width", "1px"),
  at(chevron, "ComboboxChevron", "width", "18px"),
];
