import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const jsonInputFixtures = {
  JsonInput: {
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
      validationError: true,
    },
    props: {
      value: "{}",
      defaultValue: "{",
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      validationError: "Not JSON",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    hiddenBy: { success: "error", validationError: "value" },
    controlPart: "input",
    wraps: "Textarea",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof jsonInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
