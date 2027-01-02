import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const cardFixtures = {
  Card: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { orientation: "horizontal" },
    wraps: "Paper",
  },
  CardSection: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { inheritPadding: true, withBorder: true },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof cardFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
