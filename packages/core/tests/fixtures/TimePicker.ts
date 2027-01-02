import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const timePickerFixtures = {
  TimePicker: {
    tag: "div",
    drawnBy: { dropdown: "PopoverDropdown" },
    handlersHeardOffItsRef: ["onFocus", "onBlur"],
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      description: true,
      error: "flag",
      label: true,
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    partsMissingFromServerMarkup: [
      "control",
      "controlsList",
      "controlsListGroup",
      "dropdown",
      "presetControl",
      "presetsGroup",
      "presetsGroupLabel",
      "presetsRoot",
      "scrollarea",
    ],
    hiddenBy: { success: "error" },
    controlPart: "input",
    wraps: "InputBase",
    ringDrawnBy: "TimePicker",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof timePickerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
