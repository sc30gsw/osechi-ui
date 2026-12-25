import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const yearsListFixtures = {
  YearsList: {
    tag: "table",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { decade: "2026-01-15" },
    rendersWith: ["decade"],
    drawnBy: { control: "PickerControl" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof yearsListFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
