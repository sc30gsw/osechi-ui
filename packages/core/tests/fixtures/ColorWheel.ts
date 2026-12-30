import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const colorWheelFixtures = {
  ColorWheel: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    namesAPart: ["aria-label", "aria-labelledby", "aria-describedby"],
    behaviourWrites: { thumb: ["--color-wheel-at", "--color-wheel-tone"] },
    props: {},
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof colorWheelFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
