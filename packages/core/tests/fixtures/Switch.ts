import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const switchFixtures = {
  Switch: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      description: true,
      error: "flag",
      label: true,
      offLabel: true,
      onLabel: true,
      thumbIcon: true,
    },
    props: {
      label: "Label",
      description: "Hint",
      error: "Err",
      offLabel: "Off",
      onLabel: "On",
      thumbIcon: "Icon",
    },
    controlPart: "input",
    takesAPressBeforeItHydrates: true,
    keptOff: {
      autoContrast: true,
      labelPosition: "left",
      withThumbIndicator: true,
      wrapperProps: {},
    },
  },
  SwitchGroup: {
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
      children: "Switches",
    },
    hiddenBy: { success: "error" },
    rootTakesNoId: true,
    standalone: true,
    keptOff: {
      defaultValue: ["a"],
      disabled: true,
      hiddenInputProps: {},
      hiddenInputValuesSeparator: ";",
      maxSelectedValues: 1,
      readOnly: true,
      withAsterisk: true,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof switchFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
