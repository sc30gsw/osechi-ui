import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const columns = [{ id: "name", accessorKey: "name", header: "Name", enableSorting: true }] as never;

export const dataGridFixtures = {
  DataGrid: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    behaviourWrites: { table: ["min-width"] },
    elementProps: { emptyState: true },
    props: { data: [], columns, emptyState: "Nobody", withScrollArea: false },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof dataGridFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
