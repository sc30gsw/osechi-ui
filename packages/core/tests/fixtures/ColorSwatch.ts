import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const colorSwatchFixtures = {
  ColorSwatch: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { color: "#ff00ff", children: "Content" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof colorSwatchFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
