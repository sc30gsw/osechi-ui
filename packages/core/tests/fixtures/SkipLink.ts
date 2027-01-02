import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const skipLinkFixtures = {
  SkipLink: {
    tag: "a",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { target: "content", children: "Skip to the content" },
    keptOff: { target: "content" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof skipLinkFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
