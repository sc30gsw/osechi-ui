import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const groupFixtures = {
  Group: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { grow: true, preventGrowOverflow: true, wrap: "nowrap" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof groupFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
