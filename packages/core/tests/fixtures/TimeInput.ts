import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const timeInputFixtures = {
  TimeInput: {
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
    hiddenBy: { success: "error" },
    controlPart: "input",
    wraps: "InputBase",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof timeInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
