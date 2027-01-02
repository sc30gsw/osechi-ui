import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const pillsInputFixtures = {
  PillsInput: {
    tag: "div",
    booleanAttribute: "hidden",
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
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
      children: "Pills",
    },
    hiddenBy: { success: "error" },
    controlPart: "input",
    wraps: "InputBase",
    rootTakesNoId: true,
  },
  PillsInputField: {
    outOfAnAgentsReach: "told by its parent",
    tag: "input",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { pointer: true },
    standalone: true,
    within: "PillGroup",
    ringDrawnBy: "PillsInput",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof pillsInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
