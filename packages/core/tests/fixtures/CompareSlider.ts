import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const compareSliderFixtures = {
  CompareSlider: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { after: true, before: true, handle: true },
    props: { "aria-label": "Compare", after: "After", before: "Before" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof compareSliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
