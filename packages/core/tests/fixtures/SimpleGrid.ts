import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const simpleGridFixtures = {
  SimpleGrid: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: {
      type: "container",
      cols: { base: 1, "30em": 2 },
      spacing: { "20em": "xl" },
      children: "Content",
    },
    keptOff: { autoFlow: "auto-fit", cols: 2, type: "media" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof simpleGridFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
