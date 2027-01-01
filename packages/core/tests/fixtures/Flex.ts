import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const flexFixtures = {
  Flex: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { wrap: "wrap" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof flexFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
