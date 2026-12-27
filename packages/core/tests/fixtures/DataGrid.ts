import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const columns = [{ id: "name", accessorKey: "name", header: "Name" }] as never;

const people = [{ name: "Ada" }, { name: "Bo" }];

export const dataGridFixtures = {
  DataGrid: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { emptyState: true },
    props: { data: people, columns, striped: true, withColumnBorders: true },
    drawings: [{ data: [], columns, emptyState: "Nobody" }],
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof dataGridFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
