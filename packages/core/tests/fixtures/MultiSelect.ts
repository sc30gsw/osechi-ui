import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const multiSelectFixtures = {
  MultiSelect: {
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
      nothingFoundMessage: true,
      maxDisplayedValuesContent: true,
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      data: ["Tokyo", "Osaka"],
      defaultValue: ["Tokyo"],
      nothingFoundMessage: "Nothing",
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
      nothingFoundMessage: {
        data: [],
        defaultDropdownOpened: true,
        comboboxProps: { withinPortal: false },
      },
    },
    besideTheRoot: ["input"],
    partsMissingFromServerMarkup: ["dropdown", "options", "option", "empty", "group", "groupLabel"],
    drawnBy: { pillsList: "PillGroup", pill: "Pill", inputField: "PillsInputField" },
    controlPart: "inputField",
    wraps: "PillsInput",
    ringDrawnBy: "PillsInput",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof multiSelectFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
