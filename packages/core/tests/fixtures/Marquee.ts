import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const marqueeFixtures = {
  Marquee: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Tea" },
    readsInOneRender: { children: 4 },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof marqueeFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
