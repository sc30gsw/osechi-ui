import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const yearPickerFixtures = {
  YearPicker: {
    outOfAnAgentsReach: "a date",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    partsMissingFromServerMarkup: ["yearPickerRoot", "presetsList", "presetButton"],
    drawnBy: { yearsListControl: "PickerControl" },
    wraps: "Calendar",
    elementProps: { nextIcon: true, previousIcon: true },
    props: {
      defaultDate: "2026-01-15",
      nextIcon: "x",
      nextLabel: "Turn the page",
      previousIcon: undefined,
      previousLabel: "Turn the page",
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof yearPickerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
