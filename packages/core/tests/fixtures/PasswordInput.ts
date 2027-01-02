import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const passwordInputFixtures = {
  PasswordInput: {
    outOfAnAgentsReach: "a password",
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
      rightSection: false,
      bottomSection: "B",
    },
    hiddenBy: { success: "error" },
    controlPart: "input",
    wraps: "InputBase",
    drawnBy: { visibilityToggle: "IconButton" },
    drawings: [{ visible: true }],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof passwordInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
