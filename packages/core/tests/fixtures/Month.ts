import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const monthFixtures = {
  Month: {
    outOfAnAgentsReach: "a date",
    tag: "table",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    partsMissingFromServerMarkup: ["weekControl"],
    elementProps: {},
    props: { month: "2027-02-15", withWeekNumbers: true },
    rendersWith: ["month"],
    drawsLeastWith: { month: "no date" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof monthFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
