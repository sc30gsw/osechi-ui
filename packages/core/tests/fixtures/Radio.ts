import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const radioFixtures = {
  Radio: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { description: true, error: "flag", label: true },
    props: { label: "Label", description: "Hint", error: "Err" },
    controlPart: "radio",
    takesAPressBeforeItHydrates: true,
    keptOff: { icon: () => "Dot", labelPosition: "left", withErrorStyles: true, wrapperProps: {} },
  },
  RadioCard: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
    keptOff: { checked: true, withBorder: true },
  },
  RadioGroup: {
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
      children: "Radios",
    },
    hiddenBy: { success: "error" },
    rootTakesNoId: true,
    standalone: true,
    keptOff: {
      defaultValue: "a",
      disabled: true,
      name: "choice",
      readOnly: true,
      value: "a",
      withAsterisk: true,
    },
  },
  RadioIndicator: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { checked: true },
    standalone: true,
    keptOff: { checked: true, disabled: true, icon: () => "Dot" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof radioFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
