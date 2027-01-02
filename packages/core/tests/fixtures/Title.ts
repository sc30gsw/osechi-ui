import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const titleFixtures = {
  Title: {
    tag: "h1",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { lineClamp: 2, order: 3 },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof titleFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
