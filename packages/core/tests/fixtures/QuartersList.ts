import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const quartersListFixtures = {
  QuartersList: {
    tag: "table",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { year: "2026-01-15" },
    rendersWith: ["year"],
    drawnBy: { control: "PickerControl" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof quartersListFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
