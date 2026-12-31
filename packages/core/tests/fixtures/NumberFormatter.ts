import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const numberFormatterFixtures = {
  NumberFormatter: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { value: 1234.5 },
    rendersWith: ["value"],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof numberFormatterFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
