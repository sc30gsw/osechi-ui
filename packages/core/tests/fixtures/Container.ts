import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const containerFixtures = {
  Container: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { fluid: true, strategy: "grid" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof containerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
