import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const pickerInputBaseFixtures = {
  PickerInputBase: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      children: true,
      description: true,
      error: "flag",
      label: true,
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      type: "default",
      value: "2026-03-14",
      dropdownOpened: false,
      onDropdownChange: () => undefined,
      children: "Content",
      label: "Label",
      placeholder: "Pick",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    shownWith: {
      children: {
        type: "default",
        value: null,
        onDropdownChange: () => undefined,
        dropdownOpened: true,
        popoverProps: { withinPortal: false },
      },
    },
    partsMissingFromServerMarkup: ["dropdownContent", "submitButton"],
    drawnBy: { submitButton: "Button" },
    ownAttributes: ["type"],
    hiddenBy: { success: "error" },
    controlPart: "input",
    wraps: "InputBase",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof pickerInputBaseFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
