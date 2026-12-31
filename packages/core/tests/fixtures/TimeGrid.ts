import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const timeGridFixtures = {
  TimeGrid: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { data: ["10:00", "18:30"] },
    rendersWith: ["data"],
    drawnBy: { simpleGrid: "SimpleGrid" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof timeGridFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
