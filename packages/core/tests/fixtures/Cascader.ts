import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const cascaderFixtures = {
  Cascader: {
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
      separator: true,
      success: "flag",
    },
    props: {
      data: [{ value: "asia", label: "Asia", children: [{ value: "tokyo", label: "Tokyo" }] }],
      nothingFoundMessage: "Nothing",
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
      separator: ">",
    },
    hiddenBy: { success: "error" },
    shownWith: {
      nothingFoundMessage: {
        data: [],
        defaultDropdownOpened: true,
        comboboxProps: { withinPortal: false },
      },
      separator: {
        withColumns: false,
        defaultDropdownOpened: true,
        comboboxProps: { withinPortal: false },
      },
    },
    besideTheRoot: ["input"],
    partsMissingFromServerMarkup: [
      "dropdown",
      "options",
      "option",
      "empty",
      "group",
      "groupLabel",
      "columnsList",
      "columnsOverflow",
      "column",
      "columnScroll",
      "columnOption",
      "columnOptionLabel",
      "columnOptionIcon",
      "columnOptionCheck",
      "columnEmpty",
      "flatOption",
    ],
    controlPart: "input",
    wraps: "InputBase",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof cascaderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
