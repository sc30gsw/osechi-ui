import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const tagsInputFixtures = {
  TagsInput: {
    outOfAnAgentsReach: "a list that opens",
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      description: true,
      error: "flag",
      label: true,
      maxDisplayedValuesContent: true,
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      data: ["Tokyo", "Osaka"],
      defaultValue: ["Tokyo"],
      maxDisplayedValuesContent: "and more",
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
    shownWith: {
      maxDisplayedValuesContent: { defaultValue: ["Tokyo", "Osaka"], maxDisplayedValues: 1 },
    },
    besideTheRoot: ["input"],
    partsMissingFromServerMarkup: ["dropdown", "options", "option", "empty", "group", "groupLabel"],
    drawnBy: { pillsList: "PillGroup", pill: "Pill", inputField: "PillsInputField" },
    controlPart: "inputField",
    wraps: "PillsInput",
    ringDrawnBy: "PillsInput",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof tagsInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
