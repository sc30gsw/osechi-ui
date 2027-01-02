import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const calendarFixtures = {
  Calendar: {
    outOfAnAgentsReach: "a date",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    partsMissingFromServerMarkup: [
      "monthsList",
      "monthsListRow",
      "monthsListCell",
      "monthsListControl",
      "yearsList",
      "yearsListRow",
      "yearsListCell",
      "yearsListControl",
    ],
    drawnBy: { monthsListControl: "PickerControl", yearsListControl: "PickerControl" },
    drawnWith: { monthsListControl: { level: "year" }, yearsListControl: { level: "decade" } },
    drawsLeastWith: { level: "decade" },
    elementProps: { nextIcon: true, previousIcon: true },
    props: {
      defaultDate: "2027-02-15",
      nextIcon: "x",
      nextLabel: "Turn the page",
      previousIcon: undefined,
      previousLabel: "Turn the page",
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof calendarFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
