import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const nativeSelectFixtures = {
  NativeSelect: {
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
      data: ["Tokyo", "Osaka"],
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
      children: "Content",
    },
    hiddenBy: { success: "error" },
    controlPart: "input",
    wraps: "InputBase",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof nativeSelectFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
