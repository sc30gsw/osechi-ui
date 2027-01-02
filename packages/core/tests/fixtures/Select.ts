import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const selectFixtures = {
  Select: {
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
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      data: ["Tokyo", "Osaka"],
      nothingFoundMessage: "Nothing",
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
      nothingFoundMessage: {
        data: [],
        defaultDropdownOpened: true,
        comboboxProps: { withinPortal: false },
      },
    },
    besideTheRoot: ["input"],
    partsMissingFromServerMarkup: ["dropdown", "options", "option", "empty", "group", "groupLabel"],
    controlPart: "input",
    wraps: "InputBase",
    keptOff: {
      allowDeselect: true,
      checkIconPosition: "left",
      chevronColor: "red",
      data: [],
      defaultSearchValue: "a",
      hiddenInputProps: {},
      nothingFoundMessage: "Nothing",
      searchValue: "a",
      searchable: true,
      withAlignedLabels: true,
      withCheckIcon: true,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof selectFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
