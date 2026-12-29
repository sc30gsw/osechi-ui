import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const dateInputFixtures = {
  DateInput: {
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
      nextIcon: "opened",
      previousIcon: "opened",
      rightSection: true,
      success: "flag",
    },
    props: {
      defaultDate: "2026-01-15",
      nextIcon: "x",
      previousIcon: undefined,
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    opened: { popoverProps: { opened: true, withinPortal: false } },
    partsMissingFromServerMarkup: ["dropdownContent"],
    hiddenBy: { success: "error" },
    controlPart: "input",
    wraps: "InputBase",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof dateInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
