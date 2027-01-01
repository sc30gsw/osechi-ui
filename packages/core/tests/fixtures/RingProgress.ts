import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const ringProgressFixtures = {
  RingProgress: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    behaviourWrites: { curve: ["--rp-curve-color"] },
    elementProps: { label: true },
    rendersWith: ["sections"],
    props: { label: "Tea", sections: [{ "aria-label": "Tea", color: "teal", value: 40 }] },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof ringProgressFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
