import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const listboxFixtures = {
  Listbox: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      description: true,
      error: "flag",
      label: true,
      nothingFoundMessage: true,
      success: "flag",
    },
    props: {
      data: [{ group: "Japan", items: ["Tokyo", "Osaka"] }],
      searchable: true,
      nothingFoundMessage: "Nothing",
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
    },
    hiddenBy: { success: "error" },
    shownWith: { nothingFoundMessage: { data: [] } },
    drawings: [{ defaultValue: "Tokyo" }],
    drawnWith: { empty: { data: [] } },
    namesAPart: ["aria-label"],
    partsMissingFromServerMarkup: ["empty"],
    keptOff: {
      allowDeselect: true,
      checkIconPosition: "left",
      data: [],
      defaultSearchValue: "a",
      hiddenInputProps: {},
      nothingFoundMessage: "Nothing",
      searchPlaceholder: "Find",
      searchValue: "a",
      searchable: true,
      withAlignedLabels: true,
      withCheckIcon: true,
    },
    rootTakesNoId: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof listboxFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
