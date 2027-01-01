import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const statusIconFixtures = {
  StatusIcon: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    rendersWith: ["status"],
    props: { status: "done", label: "Upload done" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof statusIconFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
