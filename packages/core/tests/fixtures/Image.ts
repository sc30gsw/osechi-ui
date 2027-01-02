import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const imageFixtures = {
  Image: {
    tag: "img",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: {},
    props: {},
    keptOff: { fallbackSrc: "missing.png" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof imageFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
