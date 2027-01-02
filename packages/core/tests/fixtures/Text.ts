import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const textFixtures = {
  Text: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { gradient: { from: "red", to: "blue" }, inherit: true },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof textFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
