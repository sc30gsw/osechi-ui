import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const mentionsFixtures = {
  Mentions: {
    outOfAnAgentsReach: "a list that opens",
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      children: "membersOnly",
      description: true,
      error: "flag",
      errorMessage: true,
      label: true,
      loadingMessage: true,
      nothingFoundMessage: true,
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    elementPropsMissingFromServerMarkup: ["errorMessage", "loadingMessage", "nothingFoundMessage"],
    props: {
      children: "Not a source",
      errorMessage: "Failed",
      loadingMessage: "Wait",
      nothingFoundMessage: "Nothing",
      defaultValue: "Hey @[Walter White](walter)",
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
    drawings: [{}],
    partsMissingFromServerMarkup: [
      "highlight",
      "inlineSuggestion",
      "inlineSuggestionPrefix",
      "inlineSuggestionText",
      "dropdown",
      "options",
      "option",
      "nothingFound",
    ],
    controlPart: "field",
    wraps: "InputBase",
    ringDrawnBy: "Mentions",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof mentionsFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
