import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const ratingFixtures = {
  Rating: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    keptStyle: { "--rating-color": "var(--osechic-shade-filled)" },
    behaviourWrites: {
      input: ["--rating-part-start", "--rating-part-width"],
      symbolBody: ["--rating-hidden"],
    },
    props: { defaultValue: 2.5, fractions: 2 },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof ratingFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
