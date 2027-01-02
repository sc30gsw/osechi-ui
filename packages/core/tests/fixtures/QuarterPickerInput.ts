import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const quarterPickerInputFixtures = {
  QuarterPickerInput: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      description: true,
      error: "flag",
      label: true,
      leftSection: true,
      nextIcon: true,
      previousIcon: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      defaultDate: "2026-01-15",
      nextIcon: "x",
      previousIcon: undefined,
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
      nextIcon: { popoverProps: { opened: true, withinPortal: false } },
      previousIcon: { popoverProps: { opened: true, withinPortal: false } },
    },
    hiddenBy: { success: "error" },
    controlPart: "input",
    wraps: "PickerInputBase",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof quarterPickerInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
