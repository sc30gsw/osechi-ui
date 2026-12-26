import { heldOpen } from "#/spec/combobox-reference.ts";
import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";
import { popoverFixtures } from "#/tests/fixtures/Popover.ts";

export const comboboxFixtures = {
  ComboboxChevron: {
    tag: "svg",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { error: "state" },
    props: { error: true },
    standalone: true,
  },
  ComboboxClearButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Clear", onClear: () => {} },
    standalone: true,
    wraps: "InputClearButton",
    keptStyle: { "pointer-events": "all" },
  },
  ComboboxDropdown: {
    tag: "div",
    booleanAttribute: "inert",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Combobox",
    carrierProps: { store: heldOpen, withinPortal: false, withArrow: true },
    wraps: "PopoverDropdown",
    keptStyle: {
      ...popoverFixtures.PopoverDropdown.keptStyle,
      "--layer-enter-duration": "0ms",
      "--layer-exit-duration": "0ms",
      width: "var(--anchor-width)",
    },
    keptPartStyles: popoverFixtures.PopoverDropdown.keptPartStyles,
  },
  ComboboxEmpty: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Combobox",
    carrierProps: {},
  },
  ComboboxFooter: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Combobox",
    carrierProps: {},
  },
  ComboboxGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, label: true },
    props: { label: "Label", children: "Content" },
    carrier: "Combobox",
    carrierProps: {},
  },
  ComboboxHeader: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Combobox",
    carrierProps: {},
  },
  ComboboxOption: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { value: "osechi", children: "Content" },
    carrier: "Combobox",
    carrierProps: {},
  },
  ComboboxOptions: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Combobox",
    carrierProps: {},
  },
  ComboboxSearch: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { bottomSection: true, leftSection: true, rightSection: true },
    props: { leftSection: "L", rightSection: "R", bottomSection: "B" },
    controlPart: "input",
    carrier: "Combobox",
    carrierProps: {},
    wraps: "Input",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof comboboxFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
