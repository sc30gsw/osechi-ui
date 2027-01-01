import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const checkboxFixtures = {
  Checkbox: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { description: true, error: "flag", label: true },
    props: { label: "Label", description: "Hint", error: "Err" },
    keptOff: { icon: () => "x", indeterminate: true, withErrorStyles: true },
    controlPart: "input",
  },
  CheckboxCard: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: {
      checked: true,
      defaultChecked: true,
      indeterminate: true,
      value: "first",
      withBorder: true,
    },
    standalone: true,
  },
  CheckboxGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      children: true,
      description: true,
      error: "flag",
      label: true,
      success: "flag",
    },
    props: {
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      children: "Boxes",
    },
    keptOff: {
      hiddenInputProps: { id: "values" },
      hiddenInputValuesSeparator: ";",
      maxSelectedValues: 2,
    },
    hiddenBy: { success: "error" },
    rootTakesNoId: true,
    standalone: true,
  },
  CheckboxIndicator: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { checked: true },
    keptOff: { disabled: true, icon: () => "x", indeterminate: true },
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof checkboxFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
