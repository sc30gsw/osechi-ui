import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const calendarHeaderFixtures = {
  CalendarHeader: {
    outOfAnAgentsReach: "a date",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true, nextIcon: true, previousIcon: true },
    partsMissingFromServerMarkup: ["calendarHeaderSelect"],
    props: {
      label: "March 2026",
      nextIcon: "x",
      nextLabel: "Turn the page",
      previousIcon: undefined,
      previousLabel: "Turn the page",
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof calendarHeaderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
