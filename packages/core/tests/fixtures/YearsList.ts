import type { LibraryExports } from "#/spec/library.ts";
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
    partsWrapping: { control: "PickerControl" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof yearsListFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
