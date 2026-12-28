import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const weekdaysRowFixtures = {
  WeekdaysRow: {
    tag: "tr",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { locale: "en" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof weekdaysRowFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
