import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const decadeLevelFixtures = {
  DecadeLevel: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { nextIcon: true, previousIcon: true },
    props: {
      decade: "2026-01-15",
      nextIcon: "x",
      nextLabel: "Turn the page",
      previousIcon: undefined,
      previousLabel: "Turn the page",
    },
    rendersWith: ["decade"],
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof decadeLevelFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
