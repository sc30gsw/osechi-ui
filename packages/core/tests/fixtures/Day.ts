import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const dayFixtures = {
  Day: {
    outOfAnAgentsReach: "a date",
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { date: "2026-01-15" },
    rendersWith: ["date"],
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof dayFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
