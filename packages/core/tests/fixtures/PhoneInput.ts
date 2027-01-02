import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const phoneInputFixtures = {
  PhoneInput: {
    tag: "div",
    outOfAnAgentsReach: "a list that opens",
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
      nothingFoundMessage: "Nothing",
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: false,
      rightSection: "R",
      bottomSection: "B",
    },
    hiddenBy: { success: "error" },
    shownWith: {
      nothingFoundMessage: {
        dropdownOpened: true,
        onlyCountries: ["none"],
        comboboxProps: { withinPortal: false },
      },
    },
    partsMissingFromServerMarkup: [
      "countryButtonCode",
      "dropdown",
      "search",
      "countryOption",
      "optionName",
      "optionDialCode",
      "divider",
    ],
    drawnWith: { countryButtonCode: { defaultCountry: "us" } },
    drawings: [{ withChevron: true }],
    controlPart: "input",
    wraps: "InputBase",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof phoneInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
