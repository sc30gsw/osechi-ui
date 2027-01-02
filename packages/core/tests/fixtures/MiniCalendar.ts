import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const miniCalendarFixtures = {
  MiniCalendar: {
    outOfAnAgentsReach: "a date",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: {
      date: "2026-01-15",
      previousControlProps: { children: "before" },
      nextControlProps: { children: "after" },
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof miniCalendarFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
